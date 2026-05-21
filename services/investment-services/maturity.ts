import db from '@/database';
import { settleInvestment } from '@/services/investment-services/settlement';

function todayIsoDate(): string {
  return new Date().toISOString().slice(0, 10);
}

/** Processa vencimentos com crédito automático cuja data já passou. */
export function processDueMaturities(): number {
  const today = todayIsoDate();
  const rows = db.getAllSync<{ id: number }>(
    `SELECT id FROM investments
     WHERE status = 'active'
       AND maturityBehavior = 'auto_credit'
       AND maturityDate IS NOT NULL
       AND maturityDate <= ?`,
    [today]
  );

  let processed = 0;
  for (const row of rows) {
    try {
      settleInvestment(row.id, undefined, 'matured');
      processed += 1;
    } catch {
      // conta destino ausente — usuário configura e reprocessa ao abrir a tela
    }
  }
  return processed;
}
