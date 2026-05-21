import type { RedeemInvestmentInput } from '@/types/investments';
import { settleInvestment } from '@/services/investment-services/settlement';

/** Resgate total manual — credita conta e encerra posição. */
export function redeemInvestment(input: RedeemInvestmentInput) {
  return settleInvestment(input.investmentId, input.destinationAccountId);
}
