/** URLs da SEFAZ que exigem JavaScript (anti-bot) para exibir a nota. */
const JS_RENDERED_SEFAZ_HOSTS = ['fazenda.rj.gov.br'];

export function isJsRenderedSefazUrl(consultUrl: string | null): boolean {
  if (!consultUrl) return false;
  try {
    const host = new URL(consultUrl).hostname.toLowerCase();
    return JS_RENDERED_SEFAZ_HOSTS.some((h) => host.includes(h));
  } catch {
    return false;
  }
}

/** HTML inicial do fetch sem conteúdo da nota (proteção TSPD / shell). */
export function isSefazShellHtml(html: string): boolean {
  const hasNote =
    html.includes('totalNota') ||
    html.includes('txtTopo') ||
    html.includes('Valor a pagar');
  if (hasNote) return false;
  return html.includes('TSPD') || html.includes('loaderConfig');
}

export function shouldLoadSefazViaWebView(
  consultUrl: string | null,
  fetchedHtml: string | null,
  parsedAmount: number | null
): boolean {
  if (!consultUrl) return false;
  if (parsedAmount != null) return false;
  if (isJsRenderedSefazUrl(consultUrl)) return true;
  if (fetchedHtml && isSefazShellHtml(fetchedHtml)) return true;
  return false;
}
