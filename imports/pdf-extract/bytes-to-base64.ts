const BASE64 =
  'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';

/** Base64 sem depender de `btoa` (Hermes). */
export function bytesToBase64(bytes: Uint8Array): string {
  let result = '';
  const len = bytes.length;

  for (let i = 0; i < len; i += 3) {
    const a = bytes[i]!;
    const b = i + 1 < len ? bytes[i + 1]! : 0;
    const c = i + 2 < len ? bytes[i + 2]! : 0;
    const triplet = (a << 16) | (b << 8) | c;

    result += BASE64[(triplet >> 18) & 63];
    result += BASE64[(triplet >> 12) & 63];
    result += i + 1 < len ? BASE64[(triplet >> 6) & 63] : '=';
    result += i + 2 < len ? BASE64[triplet & 63] : '=';
  }

  return result;
}
