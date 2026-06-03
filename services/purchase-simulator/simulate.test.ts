/**
 * Testes da camada de cálculo do simulador de compras.
 * Executar: npx tsx services/purchase-simulator/simulate.test.ts
 */
import assert from 'node:assert/strict';

import { buildCashDiscountInsight } from './insights';
import { priceInstallment, priceTotalPaid } from './price';
import { simulatePurchase } from './simulate';
import { netYield, regressiveTaxRate } from './tax';
import type { PurchaseSimulationInput } from './types';
import { annualToMonthlyRate, projectBalance, referenceMonthlyRate } from './yield';

function approx(actual: number, expected: number, tol = 1e-6, msg?: string) {
  assert.ok(
    Math.abs(actual - expected) <= tol,
    `${msg ?? 'approx'}: esperado ${expected}, obtido ${actual}`
  );
}

function testRegressiveTax() {
  assert.equal(regressiveTaxRate(1), 0.225);
  assert.equal(regressiveTaxRate(180), 0.225);
  assert.equal(regressiveTaxRate(181), 0.2);
  assert.equal(regressiveTaxRate(360), 0.2);
  assert.equal(regressiveTaxRate(361), 0.175);
  assert.equal(regressiveTaxRate(720), 0.175);
  assert.equal(regressiveTaxRate(721), 0.15);
}

function testNetYield() {
  approx(netYield(100, 100, false), 77.5, 1e-9, 'IR 22,5%');
  approx(netYield(100, 100, true), 100, 1e-9, 'poupança isenta');
  assert.equal(netYield(0, 100, false), 0);
  assert.equal(netYield(-5, 100, false), 0, 'rendimento negativo zera');
}

function testPrice() {
  approx(priceInstallment(1200, 0, 12), 100, 1e-9, 'sem juros = P/n');
  // 1000 a 2% a.m. em 10x: parcela conhecida ≈ 111,3265
  approx(priceInstallment(1000, 0.02, 10), 111.3265, 1e-3, 'PRICE 2% 10x');
  // Total pago com juros > principal
  assert.ok(priceTotalPaid(1000, 0.02, 10) > 1000);
}

function testRates() {
  // 100% do CDI a 13,65% a.a. → mensal equivalente
  const monthly = referenceMonthlyRate({ kind: 'cdb', cdiPercent: 100 }, 0.1365);
  approx(monthly, annualToMonthlyRate(0.1365), 1e-12, 'CDB 100% CDI');
  approx(
    referenceMonthlyRate({ kind: 'poupanca' }, 0.1365),
    0.005,
    1e-12,
    'poupança fixa 0,5%'
  );
  // 110% do CDI rende mais que 100%
  assert.ok(
    referenceMonthlyRate({ kind: 'cdb', cdiPercent: 110 }, 0.1365) >
      referenceMonthlyRate({ kind: 'cdb', cdiPercent: 100 }, 0.1365)
  );
}

function testProjectBalanceDrains() {
  // Capital insuficiente: 100 investido, débito 50/mês, sem juros → zera no 2º mês.
  const { balances, grossYield } = projectBalance(100, 50, 0, 4);
  assert.equal(balances.length, 5);
  assert.equal(balances[0], 100);
  assert.equal(balances[2], 0);
  assert.equal(balances[4], 0);
  assert.equal(grossYield, 0, 'sem juros não rende');
}

function testSemJurosBeatsAVista() {
  const input: PurchaseSimulationInput = {
    productValue: 1000,
    installments: 10,
    monthlyInterest: 0,
    reference: { kind: 'cdb', cdiPercent: 100 },
    cdiAnnual: 0.1365,
    availableCash: 5000,
  };
  const r = simulatePurchase(input);
  const aVista = r.scenarios.find((s) => s.id === 'a_vista')!;
  const sem = r.scenarios.find((s) => s.id === 'parcelado_sem_juros')!;
  assert.ok(aVista.applicable, 'à vista viável com caixa suficiente');
  assert.ok(sem.netYield > 0, 'capital rende quando há caixa');
  assert.ok(sem.realCost < aVista.realCost, 'parcelado sem juros < à vista');
  assert.equal(r.winnerId, 'parcelado_sem_juros');
  assert.ok(r.savingsVsWorst > 0);
}

function testAVistaUnavailableWithoutCash() {
  const input: PurchaseSimulationInput = {
    productValue: 1000,
    installments: 10,
    monthlyInterest: 0.03,
    reference: { kind: 'poupanca' },
    cdiAnnual: 0.1365,
    availableCash: 0,
  };
  const r = simulatePurchase(input);
  const aVista = r.scenarios.find((s) => s.id === 'a_vista')!;
  const sem = r.scenarios.find((s) => s.id === 'parcelado_sem_juros')!;
  const com = r.scenarios.find((s) => s.id === 'parcelado_com_juros')!;
  assert.equal(aVista.applicable, false, 'sem caixa não dá pra pagar à vista');
  assert.equal(sem.grossYield, 0, 'sem capital não rende');
  assert.ok(com.totalPaid > 1000, 'parcelado com juros paga mais que o produto');
  assert.equal(r.winnerId, 'parcelado_sem_juros', 'sem juros vence quando não há rendimento');
}

function testComJurosTotalAboveProduct() {
  const input: PurchaseSimulationInput = {
    productValue: 2000,
    installments: 12,
    monthlyInterest: 0.025,
    reference: { kind: 'cdb', cdiPercent: 110 },
    cdiAnnual: 0.1365,
    availableCash: 2000,
  };
  const r = simulatePurchase(input);
  const com = r.scenarios.find((s) => s.id === 'parcelado_com_juros')!;
  approx(com.totalPaid, priceTotalPaid(2000, 0.025, 12), 1e-6, 'total com juros');
  assert.ok(com.realCost > 0);
  assert.equal(r.investedCapital, 2000);
}

function testCashDiscountInsight() {
  const input: PurchaseSimulationInput = {
    productValue: 1000,
    installments: 10,
    monthlyInterest: 0,
    reference: { kind: 'cdb', cdiPercent: 100 },
    cdiAnnual: 0.1365,
    availableCash: 5000,
  };
  const r = simulatePurchase(input);
  assert.ok(r.cashDiscount);
  assert.ok(r.cashDiscount!.minDiscountPercentToTie > 0);
  assert.equal(r.cashDiscount!.benchmarkScenarioId, 'parcelado_sem_juros');
  const sem = r.scenarios.find((s) => s.id === 'parcelado_sem_juros')!;
  approx(
    r.cashDiscount!.maxCashPriceToTie,
    1000 - sem.netYield,
    1e-4,
    'max cash price'
  );
  const withRule = simulatePurchase({
    ...input,
    userMinDiscountPercent: 15,
  });
  assert.equal(withRule.cashDiscount!.meetsUserRule, false);
  const looseRule = simulatePurchase({
    ...input,
    userMinDiscountPercent: 5,
  });
  assert.equal(looseRule.cashDiscount!.meetsUserRule, true);
}

const tests = [
  testRegressiveTax,
  testNetYield,
  testPrice,
  testRates,
  testProjectBalanceDrains,
  testSemJurosBeatsAVista,
  testAVistaUnavailableWithoutCash,
  testComJurosTotalAboveProduct,
  testCashDiscountInsight,
];

let failed = 0;
for (const t of tests) {
  try {
    t();
    console.log(`ok   - ${t.name}`);
  } catch (err) {
    failed++;
    console.error(`FAIL - ${t.name}`);
    console.error(err instanceof Error ? err.message : err);
  }
}

if (failed > 0) {
  console.error(`\n${failed} teste(s) falharam.`);
  process.exit(1);
}
console.log('\nTodos os testes passaram.');
