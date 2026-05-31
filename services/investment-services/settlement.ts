import db from '@/database';
import type { InvestmentStatus } from '@/constants/investment';
import type { Investment } from '@/types/investments';
import { getCdiAnnualRate } from '@/services/investment-settings';
import { getInvestment } from '@/services/investments';
import {
  addRealizedYield,
  recordInvestmentMovement,
} from '@/services/investment-transactions';
import { enrichPatrimony, type ValuationInput } from '@/utils/investment-helpers';
import { notifyWealthDataChanged } from '@/services/wealth/invalidate';

type InvestmentRow = ValuationInput & {
  id: number;
  name: string;
  defaultDestinationAccountId: number | null;
};

function resolveDestinationAccountId(
  defaultAccountId: number | null,
  overrideAccountId?: number
): number {
  const accountId = overrideAccountId ?? defaultAccountId;
  if (accountId == null) {
    throw new Error('Selecione a conta destino para o crédito.');
  }
  return accountId;
}

/**
 * Encerra posição ativa: credita valor total na conta,
 * registra rendimento realizado e marca status final.
 */
export function settleInvestment(
  investmentId: number,
  destinationAccountId?: number,
  closeStatus: Extract<InvestmentStatus, 'matured' | 'redeemed'> = 'redeemed'
): Investment {
  const row = db.getFirstSync<InvestmentRow>(
    'SELECT * FROM investments WHERE id = ?',
    [investmentId]
  );
  if (!row) throw new Error('Investimento não encontrado.');
  if (row.status !== 'active') {
    throw new Error('Este investimento já foi encerrado.');
  }

  const patrimony = enrichPatrimony(row, getCdiAnnualRate());
  const totalValue = patrimony.currentValue;
  if (totalValue <= 0) {
    throw new Error('Valor do investimento inválido para resgate.');
  }

  const accountId = resolveDestinationAccountId(
    row.defaultDestinationAccountId,
    destinationAccountId
  );

  const yieldPortion = Math.max(0, totalValue - patrimony.investedAmount);
  const createdAt = new Date().toISOString();

  db.withTransactionSync(() => {
    if (yieldPortion > 0) {
      recordInvestmentMovement({
        investmentId,
        accountId,
        movementType: 'investment_yield',
        amount: yieldPortion,
        description: `Rendimento · ${row.name}`,
        createdAt,
      });
      addRealizedYield(investmentId, yieldPortion);
    }

    const principalPortion = totalValue - yieldPortion;
    recordInvestmentMovement({
      investmentId,
      accountId,
      movementType: 'investment_withdrawal',
      amount: principalPortion,
      description: `Resgate · ${row.name}`,
      createdAt,
    });

    db.runSync(
      `UPDATE investments SET status = ?, manualCurrentValue = NULL WHERE id = ?`,
      [closeStatus, investmentId]
    );
  });

  notifyWealthDataChanged(createdAt);
  return getInvestment(investmentId)!;
}
