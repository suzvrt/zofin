import db from '@/database';
import { CreditCard } from '@/types';

type CreditCardRow = Omit<CreditCard, 'active'> & {
  active: number;
  usedLimit?: number;
};

function mapCard(row: CreditCardRow): CreditCard {
  return {
    ...row,
    active: row.active === 1,
  };
}

const CARD_SELECT = `
  SELECT
    c.*,
    a.name AS accountName,
    COALESCE(used.usedLimit, 0) AS usedLimit
  FROM credit_cards c
  LEFT JOIN accounts a ON c.accountId = a.id
  LEFT JOIN (
    SELECT i.creditCardId, SUM(ct.amount) AS usedLimit
    FROM invoices i
    JOIN credit_transactions ct ON ct.invoiceId = i.id
    WHERE i.status != 'paid'
    GROUP BY i.creditCardId
  ) used ON used.creditCardId = c.id
`;

export function getCreditCards(activeOnly = false): CreditCard[] {
  const rows = db.getAllSync<CreditCardRow>(
    `${CARD_SELECT}
     ${activeOnly ? 'WHERE c.active = 1' : ''}
     ORDER BY c.createdAt DESC`
  );
  return rows.map(mapCard);
}

export function getCreditCard(id: number): CreditCard | null {
  const row = db.getFirstSync<CreditCardRow>(
    `${CARD_SELECT} WHERE c.id = ?`,
    [id]
  );
  return row ? mapCard(row) : null;
}

export function createCreditCard(input: {
  name: string;
  brand?: string | null;
  creditLimit: number;
  accountId: number;
  closingDay: number;
  dueDay: number;
  color?: string | null;
}): CreditCard {
  const account = db.getFirstSync('SELECT id FROM accounts WHERE id = ?', [
    input.accountId,
  ]);
  if (!account) throw new Error('Conta vinculada não encontrada.');

  const createdAt = new Date().toISOString();
  const result = db.runSync(
    `INSERT INTO credit_cards
      (name, brand, creditLimit, accountId, closingDay, dueDay, color, active, createdAt)
     VALUES (?, ?, ?, ?, ?, ?, ?, 1, ?)`,
    [
      input.name.trim(),
      input.brand?.trim() || null,
      input.creditLimit,
      input.accountId,
      input.closingDay,
      input.dueDay,
      input.color || null,
      createdAt,
    ]
  );

  return getCreditCard(result.lastInsertRowId)!;
}

export function updateCreditCard(
  id: number,
  input: {
    name: string;
    brand?: string | null;
    creditLimit: number;
    accountId: number;
    closingDay: number;
    dueDay: number;
    color?: string | null;
    active: boolean;
  }
): void {
  const account = db.getFirstSync('SELECT id FROM accounts WHERE id = ?', [
    input.accountId,
  ]);
  if (!account) throw new Error('Conta vinculada não encontrada.');

  db.runSync(
    `UPDATE credit_cards SET
      name = ?, brand = ?, creditLimit = ?, accountId = ?,
      closingDay = ?, dueDay = ?, color = ?, active = ?
     WHERE id = ?`,
    [
      input.name.trim(),
      input.brand?.trim() || null,
      input.creditLimit,
      input.accountId,
      input.closingDay,
      input.dueDay,
      input.color || null,
      input.active ? 1 : 0,
      id,
    ]
  );
}

export function deleteCreditCard(id: number): void {
  const unpaid = db.getFirstSync<{ count: number }>(
    `SELECT COUNT(*) AS count FROM invoices i
     JOIN credit_transactions ct ON ct.invoiceId = i.id
     WHERE i.creditCardId = ? AND i.status != 'paid'`,
    [id]
  );
  if (unpaid && unpaid.count > 0) {
    throw new Error(
      'Não é possível excluir: existem faturas em aberto com lançamentos.'
    );
  }

  db.withTransactionSync(() => {
    db.runSync(
      `DELETE FROM credit_transactions WHERE creditCardId = ?`,
      [id]
    );
    db.runSync(`DELETE FROM invoices WHERE creditCardId = ?`, [id]);
    db.runSync(`DELETE FROM credit_cards WHERE id = ?`, [id]);
  });
}

export function countCardsByAccount(accountId: number): number {
  const row = db.getFirstSync<{ count: number }>(
    'SELECT COUNT(*) AS count FROM credit_cards WHERE accountId = ?',
    [accountId]
  );
  return row?.count ?? 0;
}
