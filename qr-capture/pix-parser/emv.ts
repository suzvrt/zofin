export type EmvTagMap = Record<string, string>;

/** Lê tags TLV do payload EMV (PIX copia e cola / QR). */
export function parseEmvTlv(payload: string): EmvTagMap {
  const tags: EmvTagMap = {};
  let index = 0;

  while (index + 4 <= payload.length) {
    const id = payload.slice(index, index + 2);
    const length = Number.parseInt(payload.slice(index + 2, index + 4), 10);
    if (!Number.isFinite(length) || length < 0) break;

    const start = index + 4;
    const end = start + length;
    if (end > payload.length) break;

    tags[id] = payload.slice(start, end);
    index = end;
  }

  return tags;
}

/** Extrai sub-tags dentro de um campo composto (ex.: tag 26 do PIX). */
export function parseEmvSubTags(value: string): EmvTagMap {
  return parseEmvTlv(value);
}

/** Valida CRC16-CCITT (tag 63) quando presente. */
export function validatePixCrc(payload: string): boolean {
  const crcIndex = payload.lastIndexOf('6304');
  if (crcIndex < 0) return true;

  const data = payload.slice(0, crcIndex + 4);
  const declared = payload.slice(crcIndex + 4, crcIndex + 8).toUpperCase();
  const computed = crc16Ccitt(data).toUpperCase();

  return declared === computed;
}

function crc16Ccitt(payload: string): string {
  let crc = 0xffff;
  const polynomial = 0x1021;

  for (let i = 0; i < payload.length; i++) {
    crc ^= payload.charCodeAt(i) << 8;
    for (let bit = 0; bit < 8; bit++) {
      if ((crc & 0x8000) !== 0) {
        crc = ((crc << 1) ^ polynomial) & 0xffff;
      } else {
        crc = (crc << 1) & 0xffff;
      }
    }
  }

  return crc.toString(16).toUpperCase().padStart(4, '0');
}
