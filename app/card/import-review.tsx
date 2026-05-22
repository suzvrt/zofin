import React, { useCallback, useMemo, useState } from 'react';
import {
  FlatList,
  ListRenderItem,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Stack } from 'expo-router';
import { MaterialIcons } from '@expo/vector-icons';

import { ScreenContainer } from '@/components/navigation/ScreenContainer';
import { StackHeaderButton } from '@/components/navigation/StackHeaderButton';
import { Button } from '@/components/Button';
import { ImportReviewRow } from '@/components/statement-import/ImportReviewRow';
import { ImportReviewSettings } from '@/components/statement-import/ImportReviewSettings';
import { refreshDuplicateFlags } from '@/imports/statement-import/deduplication';
import { importReviewItems } from '@/imports/statement-import/import-batch';
import { countImportableItems, finishImportSession } from '@/imports/statement-import/pipeline';
import {
  getStatementImportSession,
  clearStatementImportSession,
} from '@/imports/statement-import/session';
import type { ReviewImportItem } from '@/imports/statement-import/types';
import { colors, font, spacing } from '@/constants/theme';
import { getCreditCard } from '@/services/creditCards';
import { useConfirmDialog } from '@/providers/ConfirmDialogProvider';
import { formatCompetence } from '@/utils/billing';

function defaultCompetenceIso(): string {
  const now = new Date();
  return new Date(now.getFullYear(), now.getMonth(), 1, 12, 0, 0).toISOString();
}

function isoToCompetence(iso: string): string | null {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return null;
  return formatCompetence(date.getFullYear(), date.getMonth() + 1);
}

export default function CardImportReviewScreen() {
  const router = useRouter();
  const { confirm, alert } = useConfirmDialog();
  const { cardId: cardIdParam } = useLocalSearchParams<{ cardId: string }>();
  const cardId = Number(cardIdParam);

  const initialSession = getStatementImportSession();
  const [items, setItems] = useState<ReviewImportItem[]>(
    () => initialSession?.items ?? []
  );
  const [invoiceCompetenceIso, setInvoiceCompetenceIso] = useState(defaultCompetenceIso);
  const [invoiceAlreadyPaid, setInvoiceAlreadyPaid] = useState(false);
  const [competenceError, setCompetenceError] = useState<string | undefined>();
  const [confirming, setConfirming] = useState(false);

  const card =
    cardId && !isNaN(cardId) ? getCreditCard(cardId) : null;
  const fileName = initialSession?.fileName ?? 'fatura.csv';

  const invoiceCompetence = useMemo(
    () => isoToCompetence(invoiceCompetenceIso),
    [invoiceCompetenceIso]
  );

  const counts = useMemo(() => countImportableItems(items), [items]);

  const updateItem = useCallback(
    (id: string, patch: Partial<ReviewImportItem>) => {
      setItems((prev) => {
        const next = prev.map((item) =>
          item.id === id ? { ...item, ...patch } : item
        );
        if (cardId && !isNaN(cardId)) {
          refreshDuplicateFlags(cardId, next);
        }
        return [...next];
      });
    },
    [cardId]
  );

  const removeItem = useCallback((id: string) => {
    setItems((prev) => prev.filter((item) => item.id !== id));
  }, []);

  function handleCancel() {
    clearStatementImportSession();
    router.back();
  }

  function validateCompetence(): string | null {
    if (!invoiceCompetence) {
      setCompetenceError('Informe a competência da fatura (MM/AAAA).');
      return null;
    }
    setCompetenceError(undefined);
    return invoiceCompetence;
  }

  function handleConfirm() {
    if (!card) return;

    const competence = validateCompetence();
    if (!competence) return;

    if (counts.importable === 0) {
      alert({
        title: 'Nada para importar',
        message:
          counts.duplicates > 0
            ? 'Todas as linhas parecem duplicatas ou foram removidas. Ajuste a lista ou volte.'
            : 'Adicione ao menos uma transação válida.',
        variant: 'info',
      });
      return;
    }

    const paidNote = invoiceAlreadyPaid
      ? '\n\nA fatura desta competência será marcada como paga, sem débito em conta.'
      : '';

    confirm({
      title: 'Confirmar importação',
      message: `Importar ${counts.importable} compra(s) na fatura ${competence} do cartão ${card.name}?${paidNote}\n\nEsta ação não pode ser desfeita em lote.`,
      confirmLabel: 'Importar',
      onConfirm: () => {
        setConfirming(true);
        try {
          const result = importReviewItems(cardId, items, {
            invoiceCompetence: competence,
            invoiceAlreadyPaid,
          });
          finishImportSession();

          const parts: string[] = [];
          if (result.imported > 0) {
            parts.push(`${result.imported} importada(s)`);
          }
          if (result.skippedDuplicates > 0) {
            parts.push(`${result.skippedDuplicates} duplicata(s) ignorada(s)`);
          }
          if (result.skippedExcluded > 0) {
            parts.push(`${result.skippedExcluded} removida(s) da lista`);
          }
          if (result.errors.length > 0) {
            parts.push(`${result.errors.length} com erro`);
          }

          alert({
            title:
              result.imported > 0 ? 'Importação concluída' : 'Importação parcial',
            message: parts.join(' · ') || 'Nenhuma transação importada.',
            variant: result.imported > 0 ? 'success' : 'info',
            onDismiss: () =>
              router.replace({
                pathname: '/card/[id]',
                params: { id: String(cardId) },
              }),
          });
        } catch (e) {
          alert({
            title: 'Erro',
            message: e instanceof Error ? e.message : 'Falha na importação.',
            variant: 'error',
          });
        } finally {
          setConfirming(false);
        }
      },
    });
  }

  const renderItem: ListRenderItem<ReviewImportItem> = useCallback(
    ({ item }) => (
      <ImportReviewRow
        item={item}
        invoiceCompetence={invoiceCompetence}
        onChange={(patch) => updateItem(item.id, patch)}
        onRemove={() => removeItem(item.id)}
      />
    ),
    [invoiceCompetence, removeItem, updateItem]
  );

  const listHeader = useMemo(
    () => (
      <>
        <View style={styles.summary}>
          <Text style={styles.summaryFile} numberOfLines={1}>
            {fileName}
          </Text>
          <Text style={styles.summaryMeta}>
            {counts.importable} para importar
            {counts.duplicates > 0 ? ` · ${counts.duplicates} duplicata(s)` : ''}
          </Text>
          <Text style={styles.summaryHint}>
            Toque em um item para editar. Nada é salvo até você confirmar.
          </Text>
        </View>

        <ImportReviewSettings
          invoiceCompetenceIso={invoiceCompetenceIso}
          onCompetenceChange={(iso) => {
            setInvoiceCompetenceIso(iso);
            if (competenceError) validateCompetence();
          }}
          competenceError={competenceError}
          invoiceAlreadyPaid={invoiceAlreadyPaid}
          onInvoiceAlreadyPaidChange={setInvoiceAlreadyPaid}
          items={items}
        />

        <Text style={styles.listSection}>Transações do CSV</Text>
      </>
    ),
    [
      competenceError,
      counts.duplicates,
      counts.importable,
      fileName,
      invoiceAlreadyPaid,
      invoiceCompetenceIso,
      items,
    ]
  );

  if (!card || items.length === 0) {
    return (
      <>
        <Stack.Screen options={{ title: 'Revisar importação' }} />
        <ScreenContainer>
          <View style={styles.empty}>
            <Text style={styles.emptyText}>
              Sessão de importação expirada. Volte ao cartão e tente novamente.
            </Text>
            <Button label="Voltar" onPress={() => router.back()} variant="ghost" />
          </View>
        </ScreenContainer>
      </>
    );
  }

  return (
    <>
      <Stack.Screen
        options={{
          title: 'Revisar importação',
          headerLeft: () => (
            <StackHeaderButton
              edge="leading"
              icon="arrow-back"
              iconColor={colors.text}
              onPress={handleCancel}
            />
          ),
        }}
      />
      <ScreenContainer>
      <FlatList
        data={items}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.list}
        ListHeaderComponent={listHeader}
        renderItem={renderItem}
      />

      <View style={styles.footer}>
        <Button
          label={`Confirmar importação (${counts.importable})`}
          onPress={handleConfirm}
          loading={confirming}
          disabled={counts.importable === 0}
        />
        <Button label="Cancelar" onPress={handleCancel} variant="ghost" />
      </View>
      </ScreenContainer>
    </>
  );
}

const styles = StyleSheet.create({
  summary: {
    paddingHorizontal: spacing.md,
    paddingBottom: spacing.sm,
    gap: 4,
  },
  summaryFile: {
    color: colors.text,
    fontSize: font.md,
    fontWeight: '600',
  },
  summaryMeta: { color: colors.textMuted, fontSize: font.sm },
  summaryHint: { color: colors.textSubtle, fontSize: font.sm },
  listSection: {
    color: colors.textMuted,
    fontSize: font.sm,
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: 0.8,
    marginHorizontal: spacing.md,
    marginBottom: spacing.sm,
  },
  list: { paddingBottom: 120 },
  footer: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    padding: spacing.md,
    paddingBottom: spacing.lg,
    gap: spacing.sm,
    backgroundColor: colors.background,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  empty: {
    flex: 1,
    justifyContent: 'center',
    padding: spacing.lg,
    gap: spacing.md,
  },
  emptyText: { color: colors.textMuted, fontSize: font.md, textAlign: 'center' },
});
