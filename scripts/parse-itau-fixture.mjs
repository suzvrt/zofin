/**
 * Debug do parser Itaú a partir dos fixtures .txt
 * Uso: node scripts/parse-itau-fixture.mjs [nome-arquivo]
 */
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const root = join(import.meta.dirname, '..');

// tsx register para importar TS em dev
const { register } = await import('tsx/esm/api');
register();

const { parseItauStatementText } = await import(
  '../imports/statement-parsers/itau/itau-text-parser.ts'
);

const fixturesDir = join(root, 'docs/pdf-examples');
const arg = process.argv[2];
const files = arg
  ? [arg]
  : readdirSync(fixturesDir).filter((f) => f.endsWith('.txt'));

for (const file of files) {
  const text = readFileSync(join(fixturesDir, file), 'utf8');
  const result = parseItauStatementText(text, { dueDay: 5 });
  const soma = result.entries
    .filter((e) => e.entryKind !== 'payment' && e.amount > 0)
    .reduce((s, e) => s + e.amount, 0);

  console.log('\n===', file, '===');
  console.log('entries:', result.entries.length);
  console.log('soma (+):', soma.toFixed(2));
  console.log('total ref:', result.metadata?.totalLancamentosAtuais);
  console.log('coverage:', result.metadata?.coverageRatio);
  console.log('competência:', result.metadata?.suggestedCompetence);
  if (result.warnings.length) {
    console.log('warnings:', result.warnings);
  }
}
