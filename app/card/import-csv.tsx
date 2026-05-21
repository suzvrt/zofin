import React, { useCallback, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Stack } from 'expo-router';
import * as DocumentPicker from 'expo-document-picker';
import { File } from 'expo-file-system';
import { MaterialIcons } from '@expo/vector-icons';

import { ScreenContainer } from '@/components/navigation/ScreenContainer';
import { Button } from '@/components/Button';
import { buildImportSession } from '@/imports/statement-import/pipeline';
import type { StatementBankId } from '@/imports/statement-import/types';
import { colors, font, spacing } from '@/constants/theme';
import { getCreditCard } from '@/services/creditCards';
import { useConfirmDialog } from '@/providers/ConfirmDialogProvider';

type Phase = 'idle' | 'picking' | 'processing' | 'error';

export default function CardImportCsvScreen() {
  const router = useRouter();
  const { confirm } = useConfirmDialog();
  const { cardId: cardIdParam, bank: bankParam } = useLocalSearchParams<{
    cardId: string;
    bank?: string;
  }>();

  const cardId = Number(cardIdParam);
  const bankId = (bankParam === 'xp' ? 'xp' : 'xp') as StatementBankId;
  const card = cardId && !isNaN(cardId) ? getCreditCard(cardId) : null;

  const [phase, setPhase] = useState<Phase>('idle');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const startedRef = useRef(false);

  const processFile = useCallback(
    async (uri: string, name: string) => {
      setPhase('processing');
      setErrorMessage(null);

      try {
        const file = new File(uri);
        const rawCsv = await file.text();

        if (!rawCsv.trim()) {
          throw new Error('O arquivo está vazio.');
        }

        const { session, parse } = buildImportSession({
          creditCardId: cardId,
          bankId,
          fileName: name,
          rawCsv,
        });

        if (session.items.length === 0) {
          const detail = parse.warnings[0] ?? 'Nenhuma linha válida no CSV.';
          throw new Error(detail);
        }

        router.replace({
          pathname: '/card/import-review',
          params: { cardId: String(cardId) },
        });
      } catch (e) {
        const msg =
          e instanceof Error ? e.message : 'Não foi possível ler o arquivo.';
        setErrorMessage(msg);
        setPhase('error');
      }
    },
    [bankId, cardId, router]
  );

  const pickAndProcess = useCallback(async () => {
    if (!card) return;

    setPhase('picking');
    setErrorMessage(null);

    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: ['text/csv', 'text/comma-separated-values', 'text/plain', '*/*'],
        copyToCacheDirectory: true,
      });

      if (result.canceled) {
        setPhase('idle');
        return;
      }

      const asset = result.assets[0];
      if (!asset?.uri) {
        throw new Error('Arquivo não selecionado.');
      }

      const name = asset.name ?? 'fatura.csv';
      if (
        name &&
        !name.toLowerCase().endsWith('.csv') &&
        !name.toLowerCase().endsWith('.txt')
      ) {
        setPhase('idle');
        confirm({
          title: 'Formato do arquivo',
          message:
            'Recomendamos um arquivo .csv exportado da XP. Deseja continuar mesmo assim?',
          confirmLabel: 'Continuar',
          onConfirm: () => void processFile(asset.uri, name),
        });
        return;
      }

      await processFile(asset.uri, name);
    } catch (e) {
      const msg =
        e instanceof Error ? e.message : 'Não foi possível abrir o seletor de arquivos.';
      setErrorMessage(msg);
      setPhase('error');
    }
  }, [card, processFile]);

  React.useEffect(() => {
    if (!card || startedRef.current) return;
    startedRef.current = true;
    void pickAndProcess();
  }, [card, pickAndProcess]);

  if (!card) {
    return (
      <>
        <Stack.Screen options={{ title: 'Importar CSV' }} />
        <ScreenContainer>
          <View style={styles.center}>
            <Text style={styles.errorText}>Cartão não encontrado.</Text>
            <Button label="Voltar" onPress={() => router.back()} variant="ghost" />
          </View>
        </ScreenContainer>
      </>
    );
  }

  const isBusy = phase === 'picking' || phase === 'processing';

  return (
    <>
      <Stack.Screen options={{ title: 'Importar fatura CSV' }} />
      <ScreenContainer>
      <View style={styles.center}>
        {isBusy && (
          <>
            <ActivityIndicator size="large" color={colors.primary} />
            <Text style={styles.statusTitle}>
              {phase === 'picking' ? 'Aguardando arquivo…' : 'Processando arquivo…'}
            </Text>
            <Text style={styles.statusSub}>
              {card.name} · XP (CSV com separador ;)
            </Text>
          </>
        )}

        {phase === 'error' && errorMessage && (
          <>
            <MaterialIcons name="error-outline" size={48} color={colors.expense} />
            <Text style={styles.errorTitle}>Não foi possível importar</Text>
            <Text style={styles.errorText}>{errorMessage}</Text>
            <View style={styles.actions}>
              <Button label="Tentar novamente" onPress={() => void pickAndProcess()} />
              <Button
                label="Voltar ao cartão"
                onPress={() => router.back()}
                variant="ghost"
              />
            </View>
          </>
        )}

        {phase === 'idle' && !isBusy && (
          <>
            <Text style={styles.statusTitle}>Selecione o CSV da fatura</Text>
            <Text style={styles.statusSub}>
              Colunas: Data; Estabelecimento; Portador; Valor; Parcela
            </Text>
            <Button label="Escolher arquivo" onPress={() => void pickAndProcess()} />
          </>
        )}
      </View>
      </ScreenContainer>
    </>
  );
}

const styles = StyleSheet.create({
  center: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: spacing.lg,
    gap: spacing.md,
  },
  statusTitle: {
    color: colors.text,
    fontSize: font.lg,
    fontWeight: '600',
    textAlign: 'center',
  },
  statusSub: {
    color: colors.textMuted,
    fontSize: font.sm,
    textAlign: 'center',
  },
  errorTitle: {
    color: colors.text,
    fontSize: font.lg,
    fontWeight: '600',
  },
  errorText: {
    color: colors.textMuted,
    fontSize: font.sm,
    textAlign: 'center',
  },
  actions: { width: '100%', gap: spacing.sm, marginTop: spacing.md },
});
