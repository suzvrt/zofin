/**
 * Teste manual do parser RJ contra o HTML salvo em example/.
 * Executar: npx tsx qr-capture/nfce-parser/parsers/rj-parser.test.ts
 */
import * as fs from 'fs';
import * as path from 'path';

import { parseRjNfceHtml } from './rj';

const fixturePath = path.join(
  process.cwd(),
  'example',
  'DOCUMENTO AUXILIAR DA NOTA FISCAL DE CONSUMIDOR ELETRÔNICA_files',
  'DOCUMENTO AUXILIAR DA NOTA FISCAL DE CONSUMIDOR ELETRÔNICA.htm'
);

const html = fs.readFileSync(fixturePath, 'utf8');
const result = parseRjNfceHtml(html);

const ok =
  result.merchantName?.includes('GUANABARA') &&
  result.totalAmount === 99.61 &&
  result.purchaseDateIso != null;

console.log(JSON.stringify(result, null, 2));
console.log(ok ? 'PASS' : 'FAIL');
process.exit(ok ? 0 : 1);
