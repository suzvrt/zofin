import React, { useCallback, useRef, useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Stack, useRouter } from 'expo-router';
import { MaterialIcons } from '@expo/vector-icons';

import { QrScannerView } from '@/components/qr-scanner/QrScannerView';
import { SefazWebViewFetcher } from '@/components/qr-scanner/SefazWebViewFetcher';
import { ScreenContainer } from '@/components/navigation/ScreenContainer';
import { StackHeaderButton } from '@/components/navigation/StackHeaderButton';
import { Button } from '@/components/Button';
import { isJsRenderedSefazUrl } from '@/qr-capture/nfce-parser';
import { parseNfceUrl } from '@/qr-capture/nfce-parser/url-parser';
import type { SefazDomExtractPayload } from '@/qr-capture/nfce-parser/sefaz-dom-script';
import { identifyQrPayload, processQrPayload } from '@/qr-capture/qr-parsers';
import { setQrCaptureDraft, clearQrCaptureDraft } from '@/qr-capture/session';
import { QrCaptureError } from '@/qr-capture/types';
import type { ThemeColors } from '@/constants/theme';
import { font, radius, spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/useTheme';
import { useThemedStyles } from '@/utils/themed-styles';

type Phase = 'scanning' | 'processing' | 'sefaz_webview' | 'paste' | 'error';

function errorMessageForCode(error: QrCaptureError): string {
  return error.message;
}

export default function QrScanScreen() {
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);

  const router = useRouter();
  const [phase, setPhase] = useState<Phase>('scanning');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [pasteValue, setPasteValue] = useState('');
  const [sefazConsultUrl, setSefazConsultUrl] = useState<string | null>(null);
  const [pendingRaw, setPendingRaw] = useState<string | null>(null);
  const processingRef = useRef(false);

  const finishWithDraft = useCallback(
    async (raw: string, sefazDom?: SefazDomExtractPayload | null) => {
      try {
        const draft = await processQrPayload(raw, {
          nfce: sefazDom ? { sefazDomExtract: sefazDom } : undefined,
        });
        clearQrCaptureDraft();
        setQrCaptureDraft(draft);
        router.replace('/qr-scan-review');
      } catch (e) {
        const message =
          e instanceof QrCaptureError
            ? errorMessageForCode(e)
            : e instanceof Error
              ? e.message
              : 'Falha ao ler o QR Code. Tente novamente.';
        setErrorMessage(message);
        setPhase('error');
      } finally {
        processingRef.current = false;
        setSefazConsultUrl(null);
        setPendingRaw(null);
      }
    },
    [router]
  );

  const handlePayload = useCallback(
    async (raw: string) => {
      if (processingRef.current) return;
      processingRef.current = true;
      setErrorMessage(null);

      const kind = identifyQrPayload(raw);
      if (kind === 'nfce') {
        const parsed = parseNfceUrl(raw);
        if (parsed?.consultUrl && isJsRenderedSefazUrl(parsed.consultUrl)) {
          setPendingRaw(raw);
          setSefazConsultUrl(parsed.consultUrl);
          setPhase('sefaz_webview');
          return;
        }
      }

      setPhase('processing');
      await finishWithDraft(raw);
    },
    [finishWithDraft]
  );

  const handleScan = useCallback(
    (data: string) => {
      void handlePayload(data);
    },
    [handlePayload]
  );

  function handlePasteSubmit() {
    const trimmed = pasteValue.trim();
    if (!trimmed) {
      setErrorMessage('Cole o código PIX copia e cola.');
      setPhase('error');
      return;
    }
    void handlePayload(trimmed);
  }

  function handleRetry() {
    setErrorMessage(null);
    setPhase('scanning');
    processingRef.current = false;
    setSefazConsultUrl(null);
    setPendingRaw(null);
  }

  const isBusy = phase === 'processing' || phase === 'sefaz_webview';

  return (
    <>
      <Stack.Screen
        options={{
          title: 'Escanear QR Code',
          headerLeft: () => (
            <StackHeaderButton
              icon="arrow-back"
              edge="leading"
              onPress={() => router.back()}
            />
          ),
        }}
      />
      <ScreenContainer>
        <View style={styles.root}>
          {phase === 'sefaz_webview' && sefazConsultUrl && pendingRaw && (
            <SefazWebViewFetcher
              consultUrl={sefazConsultUrl}
              onComplete={(payload) => void finishWithDraft(pendingRaw, payload)}
              onError={(message) => {
                setErrorMessage(message);
                setPhase('error');
                processingRef.current = false;
              }}
            />
          )}

          {phase !== 'paste' && (
            <View style={styles.scannerWrap}>
              <QrScannerView
                key={phase === 'error' ? `scan-err-${errorMessage}` : 'scan'}
                onScan={handleScan}
                disabled={isBusy}
              />
              {isBusy && (
                <View style={styles.processingOverlay}>
                  <ActivityIndicator size="large" color={colors.primary} />
                  <Text style={styles.processingText}>
                    {phase === 'sefaz_webview'
                      ? 'Lendo nota fiscal…'
                      : 'Processando…'}
                  </Text>
                </View>
              )}
            </View>
          )}

          {phase === 'paste' && (
            <KeyboardAvoidingView
              style={styles.pastePanel}
              behavior={Platform.OS === 'ios' ? 'padding' : undefined}
            >
              <Text style={styles.pasteTitle}>Colar código PIX</Text>
              <Text style={styles.pasteHint}>
                Use o código copia e cola do comprovante ou do app do banco.
              </Text>
              <TextInput
                style={styles.pasteInput}
                value={pasteValue}
                onChangeText={setPasteValue}
                placeholder="000201010212…"
                placeholderTextColor={colors.textMuted}
                multiline
                autoFocus
              />
              <Button label="Processar código" onPress={handlePasteSubmit} />
              <Button
                label="Voltar ao scanner"
                variant="ghost"
                onPress={() => {
                  setPhase('scanning');
                  setErrorMessage(null);
                }}
              />
            </KeyboardAvoidingView>
          )}

          {phase === 'error' && errorMessage && (
            <View style={styles.errorBar}>
              <MaterialIcons name="error-outline" size={20} color={colors.expense} />
              <Text style={styles.errorText}>{errorMessage}</Text>
              <Pressable onPress={handleRetry} hitSlop={8}>
                <Text style={styles.retryLink}>Tentar de novo</Text>
              </Pressable>
            </View>
          )}

          {phase !== 'paste' && (
            <View style={styles.footer}>
              <Pressable
                style={styles.footerAction}
                onPress={() => {
                  setPhase('paste');
                  setErrorMessage(null);
                }}
              >
                <MaterialIcons name="content-paste" size={20} color={colors.primary} />
                <Text style={styles.footerActionText}>Colar código PIX</Text>
              </Pressable>
            </View>
          )}
        </View>
      </ScreenContainer>
    </>
  );
}

function createStyles(c: ThemeColors) {
  return StyleSheet.create({
  root: { flex: 1 },
  scannerWrap: { flex: 1, position: 'relative' },
  processingOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: c.overlayStrong,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.md,
  },
  processingText: {
    color: c.text,
    fontSize: font.md,
    fontWeight: '600',
  },
  pastePanel: {
    flex: 1,
    padding: spacing.lg,
    gap: spacing.md,
  },
  pasteTitle: {
    color: c.text,
    fontSize: font.lg,
    fontWeight: '600',
  },
  pasteHint: {
    color: c.textMuted,
    fontSize: font.sm,
  },
  pasteInput: {
    flex: 1,
    minHeight: 120,
    maxHeight: 200,
    borderWidth: 1,
    borderColor: c.border,
    borderRadius: radius.md,
    padding: spacing.md,
    color: c.text,
    fontSize: font.sm,
    textAlignVertical: 'top',
    backgroundColor: c.surface,
  },
  errorBar: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.sm,
    padding: spacing.md,
    backgroundColor: c.card,
    borderTopWidth: 1,
    borderTopColor: c.border,
  },
  errorText: {
    flex: 1,
    color: c.textMuted,
    fontSize: font.sm,
  },
  retryLink: {
    color: c.primary,
    fontSize: font.sm,
    fontWeight: '600',
  },
  footer: {
    padding: spacing.md,
    borderTopWidth: 1,
    borderTopColor: c.border,
    backgroundColor: c.background,
  },
  footerAction: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    paddingVertical: spacing.sm,
  },
  footerActionText: {
    color: c.primary,
    fontSize: font.md,
    fontWeight: '600',
  },
});
}


