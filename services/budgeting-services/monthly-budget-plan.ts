import db from '@/database';
import type { MonthlyBudgetPlan, MonthlyBudgetPlanInput } from '@/types/budgeting';

type PlanRow = {
  id: number;
  mode: 'savings_goal' | 'variable_cap';
  monthlyIncome: number;
  fixedExpenses: number;
  targetAmount: number;
  useActualIncome: number;
  active: number;
  updatedAt: string;
};

function mapRow(row: PlanRow): MonthlyBudgetPlan {
  return {
    mode: row.mode,
    monthlyIncome: row.monthlyIncome,
    fixedExpenses: row.fixedExpenses,
    targetAmount: row.targetAmount,
    useActualIncome: row.useActualIncome === 1,
    active: row.active === 1,
    updatedAt: row.updatedAt,
  };
}

export function getMonthlyBudgetPlan(): MonthlyBudgetPlan | null {
  const row = db.getFirstSync<PlanRow>(
    'SELECT * FROM monthly_budget_plan WHERE id = 1'
  );
  return row ? mapRow(row) : null;
}

export function getActiveMonthlyBudgetPlan(): MonthlyBudgetPlan | null {
  const plan = getMonthlyBudgetPlan();
  return plan?.active ? plan : null;
}

export function saveMonthlyBudgetPlan(input: MonthlyBudgetPlanInput): void {
  if (input.monthlyIncome < 0) throw new Error('Receita mensal inválida.');
  if (input.fixedExpenses < 0) throw new Error('Despesas fixas inválidas.');
  if (input.targetAmount < 0) throw new Error('Valor da meta inválido.');

  if (input.mode === 'savings_goal') {
    const available = input.monthlyIncome - input.fixedExpenses - input.targetAmount;
    if (available < 0 && !input.useActualIncome) {
      throw new Error(
        'A meta de economia não pode ser maior que receita menos despesas fixas.'
      );
    }
  } else if (input.targetAmount <= 0) {
    throw new Error('Informe o teto de consumo variável.');
  }

  const updatedAt = new Date().toISOString();
  const active = input.active !== false ? 1 : 0;
  const useActualIncome = input.useActualIncome ? 1 : 0;

  db.runSync(
    `INSERT INTO monthly_budget_plan
       (id, mode, monthlyIncome, fixedExpenses, targetAmount, useActualIncome, active, updatedAt)
     VALUES (1, ?, ?, ?, ?, ?, ?, ?)
     ON CONFLICT(id) DO UPDATE SET
       mode = excluded.mode,
       monthlyIncome = excluded.monthlyIncome,
       fixedExpenses = excluded.fixedExpenses,
       targetAmount = excluded.targetAmount,
       useActualIncome = excluded.useActualIncome,
       active = excluded.active,
       updatedAt = excluded.updatedAt`,
    [
      input.mode,
      input.monthlyIncome,
      input.fixedExpenses,
      input.targetAmount,
      useActualIncome,
      active,
      updatedAt,
    ]
  );
}

export function deactivateMonthlyBudgetPlan(): void {
  const existing = getMonthlyBudgetPlan();
  if (!existing) return;

  db.runSync(
    'UPDATE monthly_budget_plan SET active = 0, updatedAt = ? WHERE id = 1',
    [new Date().toISOString()]
  );
}
