/**
 * npx tsx services/purchase-simulator/hybrid.test.ts
 */
import assert from 'node:assert/strict';

import {
  financedTotalWithStoreRate,
  storeCardTotalRatePercent,
} from './card-fee';
import { optimizeDownPayment } from './optimize-entrada';
import {
  motoExampleHybridInput,
  simulateHybridPurchase,
  validateHybridStructure,
} from './simulate-hybrid';

function approx(a: number, b: number, tol = 1e-2, msg?: string) {
  assert.ok(Math.abs(a - b) <= tol, `${msg ?? ''}: ${a} vs ${b}`);
}

function testCardRates() {
  approx(storeCardTotalRatePercent(2, 3.5, 1.5), 5, 1e-9);
  approx(storeCardTotalRatePercent(3, 3.5, 1.5), 6.5, 1e-9);
  const total = financedTotalWithStoreRate(6990, 12, 3.5, 1.5);
  assert.ok(total > 6990);
  approx(total, 6990 * (1 + storeCardTotalRatePercent(12, 3.5, 1.5) / 100), 0.01);
}

function testMotoStructure() {
  const input = motoExampleHybridInput(15000, { kind: 'cdb', cdiPercent: 100 }, 0.1365);
  const v = validateHybridStructure(input);
  assert.equal(v.valid, true);
  const r = simulateHybridPurchase(input);
  assert.equal(r.structureValid, true);
  assert.equal(r.scenario.totalPaid, 10000 + 3000 + r.scenario.hybridBreakdown!.financed.totalPaid);
  assert.ok(r.scenario.realCost < r.scenario.totalPaid);
}

function testInvalidStructure() {
  const input = motoExampleHybridInput(5000, { kind: 'poupanca' }, 0.13);
  input.downPayment = 15000;
  const v = validateHybridStructure(input);
  assert.equal(v.valid, false);
}

function testOptimize() {
  const input = motoExampleHybridInput(12000, { kind: 'cdb', cdiPercent: 100 }, 0.1365);
  const insight = optimizeDownPayment(input);
  assert.ok(insight);
  assert.ok(insight.optimalDownPayment >= 0);
  assert.ok(insight.optimalDownPayment <= 12000);
  assert.ok(insight.curve.length >= 2);
}

const tests = [testCardRates, testMotoStructure, testInvalidStructure, testOptimize];
let failed = 0;
for (const t of tests) {
  try {
    t();
    console.log(`ok   - ${t.name}`);
  } catch (e) {
    failed++;
    console.error(`FAIL - ${t.name}`, e);
  }
}
if (failed) process.exit(1);
console.log('\nHíbrido: todos os testes passaram.');
