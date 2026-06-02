/**
 * Testes do parser Itaú (texto extraído do PDF).
 * Executar: npx tsx imports/statement-parsers/itau/itau-text-parser.test.ts
 */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { COVERAGE_THRESHOLD } from '@/imports/statement-parsers/itau/itau-metadata';
import { parseItauStatementText } from '@/imports/statement-parsers/itau/itau-text-parser';

const FIXTURES_DIR = join(process.cwd(), 'docs/pdf-examples');

function loadFixture(name: string): string {
  return readFileSync(join(FIXTURES_DIR, name), 'utf8');
}

function sumPositive(entries: { amount: number; entryKind?: string }[]): number {
  return entries
    .filter((e) => e.entryKind !== 'payment' && e.amount > 0)
    .reduce((s, e) => s + e.amount, 0);
}

function testPdf1Golden() {
  const text = loadFixture('pdf 1.txt');
  const result = parseItauStatementText(text, { dueDay: 5 });

  assert.equal(result.bankId, 'itau');
  assert.equal(result.metadata?.totalLancamentosAtuais, 122.29);
  assert.equal(result.metadata?.suggestedCompetence, '2026-06');

  const payments = result.entries.filter((e) => e.entryKind === 'payment');
  assert.equal(payments.length, 1);
  assert.ok(payments[0].amount < 0);

  const purchases = result.entries.filter((e) => e.entryKind === 'purchase');
  assert.equal(purchases.length, 3);

  const international = result.entries.filter((e) => e.entryKind === 'international');
  assert.equal(international.length, 1);
  assert.equal(international[0].amount, 37.72);

  const iof = result.entries.filter((e) => e.entryKind === 'iof');
  assert.equal(iof.length, 1);
  assert.equal(iof[0].amount, 1.32);

  const futureParcel = result.entries.find(
    (e) => e.description.includes('MERCADOLIVR') && e.currentInstallment === 8
  );
  assert.equal(futureParcel, undefined);

  const soma = sumPositive(result.entries);
  assert.ok(Math.abs(soma - 122.29) < 0.02, `soma ${soma} vs 122.29`);

  assert.ok(
    (result.metadata?.coverageRatio ?? 0) >= COVERAGE_THRESHOLD,
    `coverage ${result.metadata?.coverageRatio}`
  );
}

function testPdf2Coverage() {
  const text = loadFixture('pdf2.txt');
  const result = parseItauStatementText(text, { dueDay: 5 });

  assert.equal(result.metadata?.totalLancamentosAtuais, 575.38);
  assert.equal(result.metadata?.suggestedCompetence, '2026-04');

  const soma = sumPositive(result.entries);
  const ratio = soma / (result.metadata?.totalLancamentosAtuais ?? 1);

  const futureOnly = result.entries.filter(
    (e) =>
      e.description.includes('MERCADOLIVRE') && e.currentInstallment === 6
  );
  assert.equal(futureOnly.length, 0);

  if (ratio < COVERAGE_THRESHOLD) {
    console.warn(
      `[pdf2] cobertura ${(ratio * 100).toFixed(1)}% — meta >= ${COVERAGE_THRESHOLD * 100}%`
    );
    console.warn('warnings:', result.warnings);
  }

  assert.ok(ratio >= COVERAGE_THRESHOLD, `pdf2 coverage ${ratio}`);
}

function testGluedPdfStyleText() {
  const glued =
    'Resumo Total desta fatura 122,29 Pagamentos efetuados 04/05 PAGAMENTO -121,58 ' +
    'Lançamentos: compras e saques 11/11 MP*MERCADOLIVR 07/12 53,36 01/05 URENTCAR 9,99 ' +
    '07/05 AmazonPrimeBR 19,90 Lançamentos internacionais 14/05 WWW.MUBI.COM 37,72 ' +
    'Repasse de IOF em R$ 1,32 Total dos lançamentos atuais 122,29';

  const result = parseItauStatementText(glued, { dueDay: 5 });
  const soma = sumPositive(result.entries);

  assert.ok(result.entries.length >= 4, `entries ${result.entries.length}`);
  assert.ok(Math.abs(soma - 122.29) < 0.05, `soma ${soma}`);
}

/** PDF colado: compras na seção “pagamentos” não podem virar entryKind payment. */
function testGluedLineStuckPaymentsSection() {
  const glued =
    'Pagamentos efetuados 04/05 PAGAMENTO -121,58 Lançamentos: compras e saques ' +
    '11/11 MP*MERCADOLIVR 07/12 53,36 01/05 URENTCAR 9,99 ' +
    'Lançamentos internacionais 14/05 WWW.MUBI.COM 37,72 Repasse de IOF em R$ 1,32';

  const result = parseItauStatementText(glued, { dueDay: 5 });
  const mercado = result.entries.find((e) => e.description.includes('MERCADOLIVR'));
  assert.ok(mercado, 'mercado');
  assert.notEqual(mercado.entryKind, 'payment');

  const soma = sumPositive(result.entries);
  assert.ok(soma > 60, `soma ${soma} — esperado compras + IOF, não só IOF`);
}

function testInstallmentParsing() {
  const text = loadFixture('pdf 1.txt');
  const mercado = parseItauStatementText(text).entries.find((e) =>
    e.description.includes('MERCADOLIVR')
  );
  assert.ok(mercado);
  assert.equal(mercado.currentInstallment, 7);
  assert.equal(mercado.totalInstallments, 12);
}

function run() {
  testPdf1Golden();
  testPdf2Coverage();
  testGluedPdfStyleText();
  testGluedLineStuckPaymentsSection();
  testInstallmentParsing();
  console.log('itau-text-parser.test.ts: ok');
}

run();
