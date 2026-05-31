import { getTotalBalance } from '@/services/accounts';
import { getDashboard } from '@/services/investments';

export type CurrentWealth = {
  liquidAssets: number;
  investmentsValue: number;
  totalAssets: number;
};

/** Patrimônio efetivo no momento — sem projeções futuras. */
export function computeCurrentWealth(): CurrentWealth {
  const liquidAssets = getTotalBalance();
  const investmentsValue = getDashboard().totalInvested;
  return {
    liquidAssets,
    investmentsValue,
    totalAssets: liquidAssets + investmentsValue,
  };
}
