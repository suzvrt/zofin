import React, { useCallback, useEffect, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { WebView, type WebViewMessageEvent } from 'react-native-webview';

import {
  SEFAZ_DOM_EXTRACT_JS,
  parseSefazDomMessage,
  type SefazDomExtractPayload,
} from '@/qr-capture/nfce-parser/sefaz-dom-script';

const LOAD_TIMEOUT_MS = 18000;
const POLL_INTERVAL_MS = 800;
const MAX_POLLS = 20;

type Props = {
  consultUrl: string;
  onComplete: (payload: SefazDomExtractPayload) => void;
  onError: (message: string) => void;
};

/**
 * Carrega a consulta pública da SEFAZ em WebView (conteúdo exige JS no RJ).
 * Não persiste HTML bruto — só extrai nome, valor e data via postMessage.
 */
export function SefazWebViewFetcher({ consultUrl, onComplete, onError }: Props) {
  const webRef = useRef<WebView>(null);
  const [pollCount, setPollCount] = useState(0);
  const finishedRef = useRef(false);
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const finish = useCallback(
    (payload: SefazDomExtractPayload) => {
      if (finishedRef.current) return;
      finishedRef.current = true;
      if (timeoutRef.current) clearTimeout(timeoutRef.current);
      onComplete(payload);
    },
    [onComplete]
  );

  const fail = useCallback(
    (message: string) => {
      if (finishedRef.current) return;
      finishedRef.current = true;
      if (timeoutRef.current) clearTimeout(timeoutRef.current);
      onError(message);
    },
    [onError]
  );

  useEffect(() => {
    finishedRef.current = false;
    setPollCount(0);
    timeoutRef.current = setTimeout(() => {
      fail('A leitura da nota demorou demais. Tente novamente ou informe o valor manualmente.');
    }, LOAD_TIMEOUT_MS);
    return () => {
      if (timeoutRef.current) clearTimeout(timeoutRef.current);
    };
  }, [consultUrl, fail]);

  useEffect(() => {
    if (finishedRef.current || pollCount === 0) return;
    if (pollCount > MAX_POLLS) {
      fail('Não foi possível ler os dados da nota. Informe o valor manualmente.');
      return;
    }
    const timer = setTimeout(() => {
      webRef.current?.injectJavaScript(SEFAZ_DOM_EXTRACT_JS);
    }, POLL_INTERVAL_MS);
    return () => clearTimeout(timer);
  }, [pollCount, fail]);

  function handleMessage(event: WebViewMessageEvent) {
    const payload = parseSefazDomMessage(event.nativeEvent.data);
    if (!payload) return;

    if (payload.merchantName || payload.totalAmount != null) {
      finish(payload);
      return;
    }

    setPollCount((c) => c + 1);
  }

  function handleLoadEnd() {
    setPollCount(1);
  }

  return (
    <View style={styles.hidden} pointerEvents="none">
      <WebView
        ref={webRef}
        source={{ uri: consultUrl }}
        onMessage={handleMessage}
        onLoadEnd={handleLoadEnd}
        onError={() => fail('Não foi possível abrir a consulta da nota fiscal.')}
        onHttpError={() => fail('A consulta da nota fiscal retornou erro.')}
        javaScriptEnabled
        domStorageEnabled
        originWhitelist={['*']}
        setSupportMultipleWindows={false}
        sharedCookiesEnabled
        thirdPartyCookiesEnabled
        userAgent="Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Mobile Safari/537.36"
      />
    </View>
  );
}

const styles = StyleSheet.create({
  hidden: {
    position: 'absolute',
    width: 1,
    height: 1,
    opacity: 0,
    overflow: 'hidden',
  },
});
