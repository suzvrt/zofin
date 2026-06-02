import React, { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  View,
} from 'react-native';
import { Stack, useRouter } from 'expo-router';
import * as DocumentPicker from 'expo-document-picker';
import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';

import { Button } from '@/components/Button';
import { AppearanceSettingsCard } from '@/components/settings/AppearanceSettingsCard';
import { SurfaceCard } from '@/components/SurfaceCard';
import { useGlassScreen } from '@/hooks/useGlassScreen';
import { ScreenContainer } from '@/components/navigation/ScreenContainer';
import type { ThemeColors } from '@/constants/theme';
import { font, spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/useTheme';
import { useThemedStyles } from '@/utils/themed-styles';
import { AppLockDisableModal } from '@/components/app-lock/AppLockDisableModal';
import { AppLockSetupModal } from '@/components/app-lock/AppLockSetupModal';
import { useAppLock } from '@/hooks/useAppLock';
import { useGlassUi } from '@/providers/InterfaceSettingsProvider';
import { useConfirmDialog } from '@/providers/ConfirmDialogProvider';
import {
  backupFileName,
  buildBackupPayload,
  formatBackupSummaryMessage,
  parseBackupJson,
  restoreBackupPayload,
  serializeBackup,
  validateBackupPayload,
} from '@/services/backup';
import { clearTabCache } from '@/services/tab-data-cache';
import { syncPayables } from '@/services/payable-sync';

type BackupPhase = 'idle' | 'exporting' | 'importing';

export default function SettingsScreen() {
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);

  const router = useRouter();
  const { glassEnabled, setGlassEnabled, reloadFromDatabase } = useGlassUi();
  const {
    lockEnabled,
    isPlatformSupported,
    enableLock,
    disableLock,
    runSuspended,
    reconcileAfterBackup,
  } = useAppLock();
  const { confirm, alert } = useConfirmDialog();
  const { scrollStyle, ScreenBackdrop } = useGlassScreen();
  const [backupPhase, setBackupPhase] = useState<BackupPhase>('idle');
  const [setupVisible, setSetupVisible] = useState(false);
  const [disableVisible, setDisableVisible] = useState(false);

  const busy = backupPhase !== 'idle';

  const finishBackupSuccess = useCallback(
    (message: string) => {
      clearTabCache();
      void syncPayables();
      reloadFromDatabase();
      void reconcileAfterBackup().then((lockReset) => {
        const extra = lockReset
          ? ' O bloqueio por biometria foi desativado — configure-o de novo neste aparelho.'
          : '';
        alert({
          title: 'Restauração concluída',
          message: message + extra,
          variant: 'success',
          onDismiss: () => router.replace('/(tabs)'),
        });
      });
    },
    [alert, reconcileAfterBackup, reloadFromDatabase, router]
  );

  const handleExport = useCallback(async () => {
    if (busy) return;

    setBackupPhase('exporting');
    try {
      const canShare = await Sharing.isAvailableAsync();
      if (!canShare) {
        throw new Error('Compartilhamento não disponível neste dispositivo.');
      }

      const payload = buildBackupPayload();
      const json = serializeBackup(payload);
      const name = backupFileName();

      const file = new File(Paths.cache, name);
      if (file.exists) {
        file.delete();
      }
      file.create();
      file.write(json);

      await runSuspended(() =>
        Sharing.shareAsync(file.uri, {
          mimeType: 'application/json',
          dialogTitle: 'Exportar backup',
          UTI: 'public.json',
        })
      );
    } catch (e) {
      const message =
        e instanceof Error ? e.message : 'Não foi possível exportar o backup.';
      alert({ title: 'Exportação falhou', message, variant: 'error' });
    } finally {
      setBackupPhase('idle');
    }
  }, [alert, busy, runSuspended]);

  const handleImport = useCallback(async () => {
    if (busy) return;

    setBackupPhase('importing');
    try {
      const result = await runSuspended(() =>
        DocumentPicker.getDocumentAsync({
          type: ['application/json', 'text/json', 'text/plain', '*/*'],
          copyToCacheDirectory: true,
        })
      );

      if (result.canceled) return;

      const asset = result.assets[0];
      if (!asset?.uri) {
        throw new Error('Arquivo não selecionado.');
      }

      const file = new File(asset.uri);
      const raw = await file.text();

      let parsed: unknown;
      try {
        parsed = parseBackupJson(raw);
      } catch {
        throw new Error('O arquivo não contém JSON válido.');
      }

      const validation = validateBackupPayload(parsed);
      if (!validation.ok) {
        alert({
          title: 'Backup inválido',
          message: validation.error,
          variant: 'error',
        });
        return;
      }

      const { payload, summary } = validation;
      const summaryMessage = formatBackupSummaryMessage(
        summary,
        payload.exportedAt
      );

      confirm({
        title: 'Restaurar backup?',
        message: summaryMessage,
        confirmLabel: 'Restaurar',
        destructive: true,
        onConfirm: () => {
          try {
            restoreBackupPayload(payload);
            finishBackupSuccess(
              'Seus dados foram substituídos pelo conteúdo do arquivo. As abas serão recarregadas.'
            );
          } catch (e) {
            const message =
              e instanceof Error
                ? e.message
                : 'Não foi possível restaurar o backup.';
            alert({ title: 'Restauração falhou', message, variant: 'error' });
          }
        },
      });
    } catch (e) {
      const message =
        e instanceof Error ? e.message : 'Não foi possível abrir o arquivo.';
      alert({ title: 'Importação falhou', message, variant: 'error' });
    } finally {
      setBackupPhase('idle');
    }
  }, [alert, busy, confirm, finishBackupSuccess, runSuspended]);

  const handleLockSwitch = useCallback(
    (next: boolean) => {
      if (busy) return;
      if (next) {
        setSetupVisible(true);
        return;
      }
      setDisableVisible(true);
    },
    [busy]
  );

  const handleEnableLock = useCallback(
    async (pin: string) => {
      const result = await enableLock(pin);
      if (result.ok) {
        alert({
          title: 'Bloqueio ativado',
          message: 'O app será protegido ao sair ou minimizar.',
          variant: 'success',
        });
      }
      return result;
    },
    [alert, enableLock]
  );

  const handleDisableLock = useCallback(
    async (pin: string) => {
      const ok = await disableLock(pin);
      if (ok) {
        alert({
          title: 'Bloqueio desativado',
          message: 'O app abrirá sem pedir biometria ou PIN.',
          variant: 'info',
        });
      }
      return ok;
    },
    [alert, disableLock]
  );

  return (
    <>
      <Stack.Screen options={{ title: 'Configurações' }} />
      <ScreenContainer>
        {ScreenBackdrop ? <ScreenBackdrop /> : null}
        <ScrollView style={scrollStyle} contentContainerStyle={styles.content}>
          <Text style={styles.sectionLabel}>Aparência</Text>
          <AppearanceSettingsCard disabled={busy} />

          <Text style={[styles.sectionLabel, styles.sectionSpacing]}>Interface</Text>
          <SurfaceCard style={styles.optionCard}>
            <View style={styles.switchRow}>
              <View style={styles.switchCopy}>
                <Text style={styles.optionTitle}>Glassmorphism</Text>
                <Text style={styles.optionHint}>
                  Cartões semitransparentes nas telas principais do app
                </Text>
              </View>
              <Switch
                value={glassEnabled}
                onValueChange={setGlassEnabled}
                trackColor={{ false: colors.border, true: colors.primaryMuted }}
                thumbColor={glassEnabled ? colors.primary : colors.textSubtle}
                disabled={busy}
              />
            </View>
          </SurfaceCard>

          {isPlatformSupported ? (
            <>
              <Text style={[styles.sectionLabel, styles.sectionSpacing]}>
                Segurança
              </Text>
              <SurfaceCard style={styles.optionCard}>
                <View style={styles.switchRow}>
                  <View style={styles.switchCopy}>
                    <Text style={styles.optionTitle}>Bloquear app</Text>
                    <Text style={styles.optionHint}>
                      Exige biometria ou PIN ao abrir ou voltar ao app. O arquivo de
                      backup exportado não é protegido.
                    </Text>
                  </View>
                  <Switch
                    value={lockEnabled}
                    onValueChange={handleLockSwitch}
                    trackColor={{
                      false: colors.border,
                      true: colors.primaryMuted,
                    }}
                    thumbColor={lockEnabled ? colors.primary : colors.textSubtle}
                    disabled={busy}
                  />
                </View>
              </SurfaceCard>
            </>
          ) : null}

          <Text style={[styles.sectionLabel, styles.sectionSpacing]}>
            Backup e restauração
          </Text>
          <SurfaceCard style={styles.optionCard}>
            <Text style={styles.optionTitle}>Seus dados</Text>
            <Text style={styles.backupHint}>
              Exporte um arquivo JSON com todas as tabelas do app. Importar
              substitui completamente os dados atuais — não há mesclagem na
              versão atual.
            </Text>

            <View style={styles.backupActions}>
              <Button
                label="Exportar dados"
                onPress={() => void handleExport()}
                loading={backupPhase === 'exporting'}
                disabled={busy}
                style={styles.backupButton}
              />
              <Button
                label="Importar backup"
                variant="danger"
                onPress={() => void handleImport()}
                loading={backupPhase === 'importing'}
                disabled={busy}
                style={styles.backupButton}
              />
            </View>

            {busy ? (
              <View style={styles.busyRow}>
                <ActivityIndicator color={colors.primary} size="small" />
                <Text style={styles.busyText}>
                  {backupPhase === 'exporting'
                    ? 'Gerando arquivo…'
                    : 'Processando backup…'}
                </Text>
              </View>
            ) : null}
          </SurfaceCard>
        </ScrollView>
      </ScreenContainer>

      <AppLockSetupModal
        visible={setupVisible}
        onClose={() => setSetupVisible(false)}
        onComplete={handleEnableLock}
      />
      <AppLockDisableModal
        visible={disableVisible}
        onClose={() => setDisableVisible(false)}
        onConfirm={handleDisableLock}
      />
    </>
  );
}

function createStyles(c: ThemeColors) {
  return StyleSheet.create({
  content: {
    padding: spacing.md,
    paddingBottom: spacing.xl,
    gap: spacing.sm,
  },
  sectionLabel: {
    color: c.textMuted,
    fontSize: font.sm,
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: 0.6,
    marginBottom: spacing.xs,
  },
  sectionSpacing: {
    marginTop: spacing.md,
  },
  optionCard: {
    padding: spacing.md,
    gap: spacing.sm,
  },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
  },
  switchCopy: {
    flex: 1,
    gap: spacing.xs,
  },
  optionTitle: {
    color: c.text,
    fontSize: font.md,
    fontWeight: '600',
  },
  optionHint: {
    color: c.textSubtle,
    fontSize: font.sm,
    lineHeight: 18,
  },
  backupHint: {
    color: c.textSubtle,
    fontSize: font.sm,
    lineHeight: 20,
  },
  backupActions: {
    gap: spacing.sm,
    marginTop: spacing.xs,
  },
  backupButton: {
    alignSelf: 'stretch',
  },
  busyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginTop: spacing.xs,
  },
  busyText: {
    color: c.textMuted,
    fontSize: font.sm,
  },
});
}


