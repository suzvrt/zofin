import db from '@/database';
import { cancelInvoiceDueReminder } from '@/notification-services/notification-service';
import { getInvoice } from '@/services/invoices';
import { deleteEmptyStatement } from '@/services/statements/create-statement';

export type StatementDeletePreview = {
  invoiceId: number;
  competence: string;
  /** Compras nesta fatura. */
  purchaseCount: number;
  /** Total de linhas removidas (inclui parcelas futuras em outras faturas). */
  relatedPurchaseCount: number;
  futureInstallmentCount: number;
  canDelete: boolean;
  blockReason?: string;
};

type TxRow = {
  id: number;
  invoiceId: number;
  installmentGroupId: string;
  installmentNumber: number;
  createdByStatementImport: number;
};

function getTransactionsOnInvoice(invoiceId: number): TxRow[] {
  return db.getAllSync<TxRow>(
    `SELECT id, invoiceId, installmentGroupId, installmentNumber,
            COALESCE(createdByStatementImport, 0) AS createdByStatementImport
     FROM credit_transactions
     WHERE invoiceId = ?`,
    [invoiceId]
  );
}

function collectRelatedTransactions(groupIds: string[]): TxRow[] {
  if (groupIds.length === 0) return [];
  const placeholders = groupIds.map(() => '?').join(',');
  return db.getAllSync<TxRow>(
    `SELECT id, invoiceId, installmentGroupId, installmentNumber,
            COALESCE(createdByStatementImport, 0) AS createdByStatementImport
     FROM credit_transactions
     WHERE installmentGroupId IN (${placeholders})`,
    groupIds
  );
}

/** Grupo com compra manual e importada misturadas — exclusão bloqueada. */
function findMixedInstallmentGroup(groupIds: string[]): boolean {
  if (groupIds.length === 0) return false;
  const placeholders = groupIds.map(() => '?').join(',');
  const row = db.getFirstSync<{ n: number }>(
    `SELECT COUNT(DISTINCT createdByStatementImport) AS n
     FROM (
       SELECT COALESCE(createdByStatementImport, 0) AS createdByStatementImport
       FROM credit_transactions
       WHERE installmentGroupId IN (${placeholders})
     )`,
    groupIds
  );
  return (row?.n ?? 0) > 1;
}

function findPaidInvoiceBlock(invoiceIds: number[]): string | null {
  if (invoiceIds.length === 0) return null;
  const placeholders = invoiceIds.map(() => '?').join(',');
  const paid = db.getFirstSync<{ competence: string }>(
    `SELECT competence FROM invoices
     WHERE id IN (${placeholders})
       AND status = 'paid'
       AND paymentTransactionId IS NOT NULL
     LIMIT 1`,
    invoiceIds
  );
  if (paid) {
    return 'Não é possível excluir: há parcelas em faturas pagas pela conta.';
  }
  return null;
}

export function getStatementDeletePreview(invoiceId: number): StatementDeletePreview {
  const invoice = getInvoice(invoiceId);
  if (!invoice) {
    return {
      invoiceId,
      competence: '',
      purchaseCount: 0,
      relatedPurchaseCount: 0,
      futureInstallmentCount: 0,
      canDelete: false,
      blockReason: 'Fatura não encontrada.',
    };
  }

  const onInvoice = getTransactionsOnInvoice(invoiceId);
  const groupIds = [...new Set(onInvoice.map((r) => r.installmentGroupId))];
  const related = collectRelatedTransactions(groupIds);

  const anchorNumbers = new Map(
    onInvoice.map((r) => [r.installmentGroupId, r.installmentNumber])
  );
  const futureInstallmentCount = related.filter((r) => {
    const anchor = anchorNumbers.get(r.installmentGroupId);
    return anchor != null && r.installmentNumber > anchor;
  }).length;

  const invoiceIds = [...new Set(related.map((r) => r.invoiceId))];
  if (invoiceIds.length === 0) {
    invoiceIds.push(invoiceId);
  }

  if (findMixedInstallmentGroup(groupIds)) {
    return {
      invoiceId,
      competence: invoice.competence,
      purchaseCount: onInvoice.length,
      relatedPurchaseCount: related.length,
      futureInstallmentCount,
      canDelete: false,
      blockReason:
        'Esta fatura mistura compras importadas e manuais. Exclua cada compra separadamente.',
    };
  }

  const paidBlock = findPaidInvoiceBlock(invoiceIds);
  if (paidBlock) {
    return {
      invoiceId,
      competence: invoice.competence,
      purchaseCount: onInvoice.length,
      relatedPurchaseCount: related.length,
      futureInstallmentCount,
      canDelete: false,
      blockReason: paidBlock,
    };
  }

  if (invoice.paymentTransactionId != null) {
    return {
      invoiceId,
      competence: invoice.competence,
      purchaseCount: onInvoice.length,
      relatedPurchaseCount: related.length,
      futureInstallmentCount,
      canDelete: false,
      blockReason:
        'Esta fatura foi paga pela conta. Desfaça o pagamento antes de excluir.',
    };
  }

  if (onInvoice.length === 0) {
    return {
      invoiceId,
      competence: invoice.competence,
      purchaseCount: 0,
      relatedPurchaseCount: 0,
      futureInstallmentCount: 0,
      canDelete: true,
    };
  }

  return {
    invoiceId,
    competence: invoice.competence,
    purchaseCount: onInvoice.length,
    relatedPurchaseCount: related.length || onInvoice.length,
    futureInstallmentCount,
    canDelete: true,
  };
}

export function getStatementDeleteMessage(preview: StatementDeletePreview): string {
  const count = preview.relatedPurchaseCount || preview.purchaseCount;
  const purchaseWord = count === 1 ? 'compra' : 'compras';
  let msg = `Excluir esta fatura e todas as transações associadas?\n\n`;
  msg += `${count} ${purchaseWord} serão removidas`;
  if (preview.futureInstallmentCount > 0) {
    const parcelWord =
      preview.futureInstallmentCount === 1 ? 'parcela futura' : 'parcelas futuras';
    msg += ` (incluindo ${preview.futureInstallmentCount} ${parcelWord} em outras faturas)`;
  }
  msg += '.\n\nEsta ação não pode ser desfeita.';
  return msg;
}

/**
 * Remove fatura, compras vinculadas e parcelas futuras do mesmo grupo.
 * Operação atômica: tudo é removido ou nada é alterado.
 */
export function deleteStatement(invoiceId: number): void {
  const preview = getStatementDeletePreview(invoiceId);
  if (!preview.canDelete) {
    throw new Error(preview.blockReason ?? 'Não é possível excluir esta fatura.');
  }

  const onInvoice = getTransactionsOnInvoice(invoiceId);
  const groupIds = [...new Set(onInvoice.map((r) => r.installmentGroupId))];
  const related = collectRelatedTransactions(groupIds);
  const transactionIds = related.map((r) => r.id);
  const affectedInvoiceIds = [...new Set(related.map((r) => r.invoiceId))];

  if (transactionIds.length === 0) {
    db.withTransactionSync(() => {
      void cancelInvoiceDueReminder(invoiceId);
      db.runSync('DELETE FROM invoices WHERE id = ?', [invoiceId]);
    });
    return;
  }

  const placeholders = transactionIds.map(() => '?').join(',');

  db.withTransactionSync(() => {
    if (findMixedInstallmentGroup(groupIds)) {
      throw new Error(
        'Esta fatura mistura compras importadas e manuais. Exclua cada compra separadamente.'
      );
    }

    const paidBlock = findPaidInvoiceBlock(affectedInvoiceIds);
    if (paidBlock) throw new Error(paidBlock);

    db.runSync(
      `DELETE FROM credit_transactions WHERE id IN (${placeholders})`,
      transactionIds
    );

    for (const invId of affectedInvoiceIds) {
      deleteEmptyStatement(invId);
    }

    if (!affectedInvoiceIds.includes(invoiceId)) {
      deleteEmptyStatement(invoiceId);
    }
  });
}

/** Alias semântico para rollback de importação. */
export const rollbackStatementImport = deleteStatement;
