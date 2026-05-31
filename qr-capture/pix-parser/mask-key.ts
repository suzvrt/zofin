/** Mascara chave PIX para exibição (não armazena valor completo em metadados). */
export function maskPixKey(key: string): string {
  const trimmed = key.trim();
  if (!trimmed) return '';

  if (trimmed.includes('@')) {
    const [user, domain] = trimmed.split('@');
    const visible = user.slice(0, 2);
    return `${visible}***@${domain}`;
  }

  const digits = trimmed.replace(/\D/g, '');
  if (digits.length >= 8) {
    return `***${digits.slice(-4)}`;
  }

  if (trimmed.length <= 4) return '****';
  return `${trimmed.slice(0, 2)}***${trimmed.slice(-2)}`;
}
