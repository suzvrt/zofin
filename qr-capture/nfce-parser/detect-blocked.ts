/** Detecta página de bloqueio por IP da SEFAZ-RJ e similares. */
export function detectSefazIpBlockPage(html: string): boolean {
  const lower = html.toLowerCase();
  return (
    lower.includes('acesso bloqueado') ||
    lower.includes('bloqueia acessos provenientes') ||
    lower.includes('operadoras de telecomunicação') ||
    lower.includes('endereços ip usados por serviços residenciais')
  );
}
