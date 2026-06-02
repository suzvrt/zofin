import React, { useCallback, useRef, useState } from 'react';
import {
  ActivityIndicator,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import * as DocumentPicker from 'expo-document-picker';
import { File } from 'expo-file-system';
import { MaterialIcons } from '@expo/vector-icons';

import { PdfTextExtractWebView } from '@/components/pdf-extract/PdfTextExtractWebView';
import { ScreenContainer } from '@/components/navigation/ScreenContainer';
import { Button } from '@/components/Button';
import { PdfPasswordSheet } from '@/components/statement-import/PdfPasswordSheet';
import {
  buildImportSession,
  buildImportSessionFromParse,
} from '@/imports/statement-import/pipeline';
import type { StatementBankId } from '@/imports/statement-import/types';
import { parseItauStatementText } from '@/imports/statement-parsers/itau/itau-text-parser';
import { readPdfUriAsBase64 } from '@/imports/pdf-extract/read-pdf-as-base64';
import type { ExtractPdfTextErrorCode } from '@/imports/pdf-extract/types';
import type { ThemeColors } from '@/constants/theme';
import { font, spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/useTheme';
import { useThemedStyles } from '@/utils/themed-styles';
import { getCreditCard } from '@/services/creditCards';
import { useConfirmDialog } from '@/providers/ConfirmDialogProvider';
import { useAppLock } from '@/hooks/useAppLock';

type Phase =
  | 'idle'
  | 'picking'
  | 'password'
  | 'processing'
  | 'extracting'
  | 'error';

type Format = 'csv' | 'pdf';

type PdfExtractJob = {
  base64: string;
  fileName: string;
  password: string;
};

function parseBankParam(value: string | undefined): StatementBankId {
  return value === 'itau' ? 'itau' : 'xp';
}

function parseFormatParam(value: string | undefined, bank: StatementBankId): Format {
  if (value === 'pdf' || value === 'csv') return value;
  return bank === 'itau' ? 'pdf' : 'csv';
}

function pdfExtractErrorMessage(code: ExtractPdfTextErrorCode, fallback: string): string {
  if (code === 'wrong_password') {
    return 'Senha do PDF incorreta. Tente novamente.';
  }
  if (code === 'unsupported') {
    return 'Importação de PDF não disponível nesta plataforma.';
  }
  return fallback;
}

export default function CardImportStatementScreen() {
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);

  const router = useRouter();
  const { confirm } = useConfirmDialog();
  const { pushLockSuspend } = useAppLock();
  const releaseLockSuspendRef = useRef<(() => void) | null>(null);
  const { cardId: cardIdParam, bank: bankParam, format: formatParam } =
    useLocalSearchParams<{
      cardId: string;
      bank?: string;
      format?: string;
    }>();

  const cardId = Number(cardIdParam);
  const bankId = parseBankParam(bankParam);
  const format = parseFormatParam(formatParam, bankId);
  const card = cardId && !isNaN(cardId) ? getCreditCard(cardId) : null;

  const [phase, setPhase] = useState<Phase>('idle');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [password, setPassword] = useState('');
  const [pendingPdf, setPendingPdf] = useState<{ uri: string; name: string } | null>(
    null
  );
  const [pdfExtractJob, setPdfExtractJob] = useState<PdfExtractJob | null>(null);
  const startedRef = useRef(false);

  const releaseLockSuspend = useCallback(() => {
    releaseLockSuspendRef.current?.();
    releaseLockSuspendRef.current = null;
  }, []);

  const acquireLockSuspend = useCallback(() => {
    releaseLockSuspend();
    releaseLockSuspendRef.current = pushLockSuspend();
  }, [pushLockSuspend, releaseLockSuspend]);

  const finishWithError = useCallback(
    (message: string) => {
      releaseLockSuspend();
      setErrorMessage(message);
      setPhase('error');
      setPendingPdf(null);
      setPdfExtractJob(null);
    },
    [releaseLockSuspend]
  );

  const processCsv = useCallback(
    async (uri: string, name: string) => {
      setPhase('processing');
      setErrorMessage(null);

      const file = new File(uri);
      const rawCsv = await file.text();

      if (!rawCsv.trim()) {
        throw new Error('O arquivo está vazio.');
      }

      const { session, parse } = buildImportSession({
        creditCardId: cardId,
        bankId: 'xp',
        fileName: name,
        rawCsv,
      });

      if (session.items.length === 0) {
        const detail = parse.warnings[0] ?? 'Nenhuma linha válida no CSV.';
        throw new Error(detail);
      }

      releaseLockSuspend();
      router.replace({
        pathname: '/card/import-review',
        params: { cardId: String(cardId) },
      });
    },
    [cardId, releaseLockSuspend, router]
  );

  const finishPdfParse = useCallback(
    (text: string, fileName: string) => {
      const parse = parseItauStatementText(text, { dueDay: card?.dueDay });
      const { session } = buildImportSessionFromParse({
        creditCardId: cardId,
        bankId: 'itau',
        fileName,
        parse,
      });

      if (session.items.length === 0) {
        const detail = parse.warnings[0] ?? 'Nenhum lançamento válido no PDF.';
        throw new Error(detail);
      }

      setPdfExtractJob(null);
      releaseLockSuspend();
      router.replace({
        pathname: '/card/import-review',
        params: { cardId: String(cardId) },
      });
    },
    [card?.dueDay, cardId, releaseLockSuspend, router]
  );

  const handlePdfExtractSuccess = useCallback(
    (text: string) => {
      if (!pdfExtractJob) return;
      try {
        if (!text.trim()) {
          throw new Error('O PDF não contém texto selecionável suficiente.');
        }
        finishPdfParse(text, pdfExtractJob.fileName);
      } catch (e) {
        finishWithError(
          e instanceof Error ? e.message : 'Não foi possível processar o PDF.'
        );
      }
    },
    [finishPdfParse, finishWithError, pdfExtractJob]
  );

  const handlePdfExtractError = useCallback(
    (code: ExtractPdfTextErrorCode, message: string) => {
      finishWithError(pdfExtractErrorMessage(code, message));
    },
    [finishWithError]
  );

  const processFile = useCallback(
    async (uri: string, name: string, pdfPassword?: string) => {
      try {
        if (format === 'pdf') {
          if (!pdfPassword?.trim()) {
            throw new Error('Informe a senha do PDF.');
          }
          setPhase('extracting');
          setErrorMessage(null);
          const base64 = await readPdfUriAsBase64(uri);
          setPdfExtractJob({
            base64,
            fileName: name,
            password: pdfPassword,
          });
          setPassword('');
          setPendingPdf(null);
        } else {
          await processCsv(uri, name);
        }
      } catch (e) {
        finishWithError(
          e instanceof Error ? e.message : 'Não foi possível ler o arquivo.'
        );
      }
    },
    [format, finishWithError, processCsv]
  );

  const pickAndProcess = useCallback(async () => {
    if (!card) return;

    setPhase('picking');
    setErrorMessage(null);
    acquireLockSuspend();

    try {
      const mimeTypes =
        format === 'pdf'
          ? ['application/pdf']
          : ['text/csv', 'text/comma-separated-values', 'text/plain', '*/*'];

      const result = await DocumentPicker.getDocumentAsync({
        type: mimeTypes,
        copyToCacheDirectory: true,
      });

      if (result.canceled) {
        releaseLockSuspend();
        setPhase('idle');
        return;
      }

      const asset = result.assets[0];
      if (!asset?.uri) {
        throw new Error('Arquivo não selecionado.');
      }

      const name = asset.name ?? (format === 'pdf' ? 'fatura.pdf' : 'fatura.csv');

      if (format === 'pdf') {
        setPendingPdf({ uri: asset.uri, name });
        setPassword('');
        setPhase('password');
        return;
      }

      if (
        name &&
        !name.toLowerCase().endsWith('.csv') &&
        !name.toLowerCase().endsWith('.txt')
      ) {
        releaseLockSuspend();
        setPhase('idle');
        confirm({
          title: 'Formato do arquivo',
          message:
            'Recomendamos um arquivo .csv exportado da XP. Deseja continuar mesmo assim?',
          confirmLabel: 'Continuar',
          onConfirm: () => {
            acquireLockSuspend();
            void processFile(asset.uri, name);
          },
        });
        return;
      }

      await processFile(asset.uri, name);
    } catch (e) {
      finishWithError(
        e instanceof Error ? e.message : 'Não foi possível abrir o seletor de arquivos.'
      );
    }
  }, [
    acquireLockSuspend,
    card,
    confirm,
    finishWithError,
    format,
    processFile,
    releaseLockSuspend,
  ]);

  const handlePasswordSubmit = useCallback(() => {
    if (!pendingPdf || !password.trim()) return;
    void processFile(pendingPdf.uri, pendingPdf.name, password);
  }, [password, pendingPdf, processFile]);

  const handlePasswordClose = useCallback(() => {
    releaseLockSuspend();
    setPassword('');
    setPendingPdf(null);
    setPhase('idle');
  }, [releaseLockSuspend]);

  React.useEffect(() => () => releaseLockSuspend(), [releaseLockSuspend]);

  React.useEffect(() => {
    if (!card || startedRef.current) return;
    startedRef.current = true;
    void pickAndProcess();
  }, [card, pickAndProcess]);

  const title =
    format === 'pdf' ? 'Importar fatura PDF' : 'Importar fatura CSV';
  const formatHint =
    format === 'pdf'
      ? 'PDF da fatura Itaú (senha a cada importação; requer internet na leitura)'
      : 'CSV da XP (separador ;)';

  if (!card) {
    return (
      <>
        <Stack.Screen options={{ title }} />
        <ScreenContainer>
          <View style={styles.center}>
            <Text style={styles.errorText}>Cartão não encontrado.</Text>
            <Button label="Voltar" onPress={() => router.back()} variant="ghost" />
          </View>
        </ScreenContainer>
      </>
    );
  }

  const isBusy =
    phase === 'picking' ||
    phase === 'processing' ||
    phase === 'extracting';

  return (
    <>
      <Stack.Screen options={{ title }} />
      <ScreenContainer>
        <View style={styles.center}>
          {isBusy && (
            <>
              <ActivityIndicator size="large" color={colors.primary} />
              <Text style={styles.statusTitle}>
                {phase === 'picking'
                  ? 'Aguardando arquivo…'
                  : phase === 'extracting'
                    ? 'Lendo PDF…'
                    : 'Processando arquivo…'}
              </Text>
              <Text style={styles.statusSub}>
                {card.name} · {formatHint}
              </Text>
              {format === 'pdf' && phase !== 'extracting' ? (
                <Text style={styles.lockHint}>
                  Ao escolher o arquivo o sistema pode pedir biometria — é o bloqueio
                  do app ao sair momentaneamente para o seletor de arquivos.
                </Text>
              ) : null}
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
              <Text style={styles.statusTitle}>Selecione o arquivo da fatura</Text>
              <Text style={styles.statusSub}>{formatHint}</Text>
              {format === 'pdf' ? (
                <Text style={styles.lockHint}>
                  Com bloqueio ativo, o Android pode pedir biometria ao voltar do
                  seletor de arquivos.
                </Text>
              ) : null}
              <Button label="Escolher arquivo" onPress={() => void pickAndProcess()} />
            </>
          )}
        </View>

        <PdfPasswordSheet
          visible={phase === 'password'}
          password={password}
          onPasswordChange={setPassword}
          onSubmit={handlePasswordSubmit}
          onClose={handlePasswordClose}
        />

        {pdfExtractJob ? (
          <PdfTextExtractWebView
            key={`${pdfExtractJob.fileName}-${pdfExtractJob.password.length}`}
            base64={pdfExtractJob.base64}
            password={pdfExtractJob.password}
            onSuccess={handlePdfExtractSuccess}
            onError={handlePdfExtractError}
          />
        ) : null}
      </ScreenContainer>
    </>
  );
}

function createStyles(c: ThemeColors) {
  return StyleSheet.create({
  center: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: spacing.lg,
    gap: spacing.md,
  },
  statusTitle: {
    color: c.text,
    fontSize: font.lg,
    fontWeight: '600',
    textAlign: 'center',
  },
  statusSub: {
    color: c.textMuted,
    fontSize: font.sm,
    textAlign: 'center',
  },
  lockHint: {
    color: c.textSubtle,
    fontSize: font.sm,
    textAlign: 'center',
    lineHeight: 20,
    maxWidth: 320,
  },
  errorTitle: {
    color: c.text,
    fontSize: font.lg,
    fontWeight: '600',
  },
  errorText: {
    color: c.textMuted,
    fontSize: font.sm,
    textAlign: 'center',
  },
  actions: { width: '100%', gap: spacing.sm, marginTop: spacing.md },
});
}

