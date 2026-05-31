/** Resultado da extração via DOM (WebView). */
export type SefazDomExtractPayload = {
  merchantName: string | null;
  totalAmount: number | null;
  purchaseDateBr: string | null;
};

/** Script injetado na WebView para ler a página renderizada da SEFAZ-RJ. */
export const SEFAZ_DOM_EXTRACT_JS = `
(function() {
  function parseMoney(text) {
    if (!text) return null;
    var s = String(text).replace(/[^0-9,.-]/g, '').replace(/\\./g, '').replace(',', '.');
    var n = parseFloat(s);
    return isFinite(n) && n > 0 ? n : null;
  }

  var topo = document.querySelector('.txtTopo');
  var amount = null;
  var totalNota = document.getElementById('totalNota');

  if (totalNota) {
    var maxEl = totalNota.querySelector('.txtMax');
    if (maxEl) amount = parseMoney(maxEl.textContent);

    if (amount == null) {
      var labels = totalNota.getElementsByTagName('label');
      for (var i = 0; i < labels.length; i++) {
        var labelText = labels[i].textContent || '';
        if (labelText.indexOf('Valor a pagar') >= 0) {
          var sibling = labels[i].nextElementSibling;
          if (sibling) amount = parseMoney(sibling.textContent);
          break;
        }
      }
    }
  }

  var bodyText = document.body ? document.body.innerText : '';
  var dateMatch = bodyText.match(/Emiss[aã]o:\\s*(\\d{2}\\/\\d{2}\\/\\d{4})/i);

  var payload = {
    merchantName: topo && topo.textContent ? topo.textContent.trim() : null,
    totalAmount: amount,
    purchaseDateBr: dateMatch ? dateMatch[1] : null
  };

  window.ReactNativeWebView.postMessage(JSON.stringify(payload));
})();
true;
`;

export function parseSefazDomMessage(raw: string): SefazDomExtractPayload | null {
  try {
    const data = JSON.parse(raw) as SefazDomExtractPayload;
    if (typeof data !== 'object' || data === null) return null;
    return {
      merchantName:
        typeof data.merchantName === 'string' ? data.merchantName.trim() || null : null,
      totalAmount:
        typeof data.totalAmount === 'number' && Number.isFinite(data.totalAmount)
          ? data.totalAmount
          : null,
      purchaseDateBr:
        typeof data.purchaseDateBr === 'string' ? data.purchaseDateBr : null,
    };
  } catch {
    return null;
  }
}

export function domExtractToParseResult(
  payload: SefazDomExtractPayload
): import('@/qr-capture/nfce-parser/types').NfceSefazParseResult {
  let purchaseDateIso: string | null = null;
  if (payload.purchaseDateBr) {
    const [dd, mm, yyyy] = payload.purchaseDateBr.split('/');
    const day = Number.parseInt(dd, 10);
    const month = Number.parseInt(mm, 10) - 1;
    const year = Number.parseInt(yyyy, 10);
    const date = new Date(year, month, day, 12, 0, 0, 0);
    if (!Number.isNaN(date.getTime())) purchaseDateIso = date.toISOString();
  }

  return {
    merchantName: payload.merchantName,
    totalAmount: payload.totalAmount,
    purchaseDateIso,
  };
}
