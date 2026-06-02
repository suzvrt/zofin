import React, { useCallback, useRef } from 'react';
import { StyleSheet, View } from 'react-native';
import { WebView, type WebViewMessageEvent } from 'react-native-webview';

import type { ExtractPdfTextErrorCode } from '@/imports/pdf-extract/types';

const PDF_JS_VERSION = '3.11.174';
const PDF_CDN = `https://cdnjs.cloudflare.com/ajax/libs/pdf.js/${PDF_JS_VERSION}`;

/** HTML isolado: pdf.js roda no motor JS da WebView (compatível com PDF protegido). */
const EXTRACTOR_HTML = `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <script src="${PDF_CDN}/pdf.min.js"></script>
</head>
<body>
<script>
  pdfjsLib.GlobalWorkerOptions.workerSrc = '${PDF_CDN}/pdf.worker.min.js';

  function mapError(err) {
    var msg = (err && err.message) ? err.message : String(err);
    var code = 'unreadable';
    if (/password/i.test(msg) || (err && err.name === 'PasswordException')) {
      code = 'wrong_password';
    }
    return { ok: false, code: code, message: msg };
  }

  async function extractFromPayload(payload) {
    var raw = atob(payload.base64);
    var bytes = new Uint8Array(raw.length);
    for (var i = 0; i < raw.length; i++) bytes[i] = raw.charCodeAt(i);
    var loadingTask = pdfjsLib.getDocument({
      data: bytes,
      password: payload.password || undefined,
    });
    var doc = await loadingTask.promise;
    var parts = [];
    function pageToLines(content) {
      var items = content.items || [];
      if (!items.length) return '';
      var rows = [];
      var row = [];
      var lastY = null;
      var yTol = 4;

      for (var i = 0; i < items.length; i++) {
        var it = items[i];
        if (!it.str) continue;
        var y = it.transform ? it.transform[5] : 0;

        if (lastY !== null && Math.abs(y - lastY) > yTol && row.length) {
          rows.push(row.join(' ').replace(/\\s+/g, ' ').trim());
          row = [];
        }

        row.push(it.str);
        lastY = y;

        if (it.hasEOL && row.length) {
          rows.push(row.join(' ').replace(/\\s+/g, ' ').trim());
          row = [];
          lastY = null;
        }
      }

      if (row.length) {
        rows.push(row.join(' ').replace(/\\s+/g, ' ').trim());
      }

      return rows.filter(Boolean).join('\\n');
    }

    for (var p = 1; p <= doc.numPages; p++) {
      var page = await doc.getPage(p);
      var content = await page.getTextContent();
      var pageText = pageToLines(content);
      if (pageText) parts.push(pageText);
    }
    await doc.destroy();
    return parts.join('\\n\\n');
  }

  function handleMessage(event) {
    try {
      var payload = JSON.parse(event.data);
      if (!payload || payload.type !== 'extract') return;
      extractFromPayload(payload)
        .then(function (text) {
          window.ReactNativeWebView.postMessage(JSON.stringify({ ok: true, text: text }));
        })
        .catch(function (err) {
          window.ReactNativeWebView.postMessage(JSON.stringify(mapError(err)));
        });
    } catch (e) {
      window.ReactNativeWebView.postMessage(JSON.stringify(mapError(e)));
    }
  }

  document.addEventListener('message', handleMessage);
  window.addEventListener('message', handleMessage);
</script>
</body>
</html>`;

export type PdfTextExtractWebViewProps = {
  base64: string;
  password: string;
  onSuccess: (text: string) => void;
  onError: (code: ExtractPdfTextErrorCode, message: string) => void;
};

export function PdfTextExtractWebView({
  base64,
  password,
  onSuccess,
  onError,
}: PdfTextExtractWebViewProps) {
  const webRef = useRef<WebView>(null);
  const startedRef = useRef(false);

  const startExtract = useCallback(() => {
    if (startedRef.current) return;
    startedRef.current = true;
    const payload = JSON.stringify({
      type: 'extract',
      base64,
      password,
    });
    // Android costuma usar document; iOS window — HTML escuta ambos.
    webRef.current?.injectJavaScript(`
      (function () {
        try {
          var payload = ${JSON.stringify(payload)};
          var event = { data: payload };
          document.dispatchEvent(new MessageEvent('message', { data: payload }));
        } catch (e) {
          window.ReactNativeWebView.postMessage(JSON.stringify({
            ok: false,
            code: 'unreadable',
            message: String(e)
          }));
        }
      })();
      true;
    `);
  }, [base64, password]);

  const onMessage = useCallback(
    (event: WebViewMessageEvent) => {
      try {
        const data = JSON.parse(event.nativeEvent.data) as {
          ok: boolean;
          text?: string;
          code?: ExtractPdfTextErrorCode;
          message?: string;
        };
        if (data.ok && typeof data.text === 'string') {
          onSuccess(data.text);
          return;
        }
        onError(
          data.code ?? 'unreadable',
          data.message ?? 'Não foi possível ler o PDF.'
        );
      } catch {
        onError('unreadable', 'Resposta inválida ao ler o PDF.');
      }
    },
    [onError, onSuccess]
  );

  return (
    <View style={styles.host} pointerEvents="none">
      <WebView
        ref={webRef}
        source={{ html: EXTRACTOR_HTML }}
        onLoadEnd={startExtract}
        onMessage={onMessage}
        originWhitelist={['*']}
        javaScriptEnabled
        domStorageEnabled
        mixedContentMode="always"
        style={styles.webview}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  host: {
    position: 'absolute',
    width: 1,
    height: 1,
    opacity: 0,
    overflow: 'hidden',
  },
  webview: {
    width: 1,
    height: 1,
  },
});
