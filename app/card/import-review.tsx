import React, { useCallback, useMemo, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Stack } from 'expo-router';
import { MaterialIcons } from '@expo/vector-icons';

import { ScreenContainer } from '@/components/navigation/ScreenContainer';
import { StackHeaderButton } from '@/components/navigation/StackHeaderButton';
import { Button } from '@/components/Button';
import { GroupedListCard } from '@/components/list/GroupedListCard';
import { GroupedListSection } from '@/components/list/GroupedListSection';
import { ListSectionHeader } from '@/components/list/ListSectionHeader';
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
import type { ThemeColors } from '@/constants/theme';
import { font, spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/useTheme';
import { useThemedStyles } from '@/utils/themed-styles';
import { getCreditCard } from '@/services/creditCards';
import { useConfirmDialog } from '@/providers/ConfirmDialogProvider';
import { formatCompetence } from '@/utils/billing';

function defaultCompetenceIso(): string {
  const now = new Date();
  return new Date(now.getFullYear(), now.getMonth(), 1, 12, 0, 0).toISOString();
}

function suggestedCompetenceToIso(competence: string): string {
  const [y, m] = competence.split('-').map(Number);
  return new Date(y, m - 1, 1, 12, 0, 0).toISOString();
}

function initialCompetenceIso(): string {
  const session = getStatementImportSession();
  if (session?.suggestedCompetence) {
    return suggestedCompetenceToIso(session.suggestedCompetence);
  }
  return defaultCompetenceIso();
}

function isoToCompetence(iso: string): string | null {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return null;
  return formatCompetence(date.getFullYear(), date.getMonth() + 1);
}

export default function CardImportReviewScreen() {
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);

  const router = useRouter();
  const { confirm, alert } = useConfirmDialog();
  const { cardId: cardIdParam } = useLocalSearchParams<{ cardId: string }>();
  const cardId = Number(cardIdParam);

  const initialSession = getStatementImportSession();
  const [items, setItems] = useState<ReviewImportItem[]>(
    () => initialSession?.items ?? []
  );
  const [invoiceCompetenceIso, setInvoiceCompetenceIso] = useState(initialCompetenceIso);
  const [invoiceAlreadyPaid, setInvoiceAlreadyPaid] = useState(false);
  const [competenceError, setCompetenceError] = useState<string | undefined>();
  const [confirming, setConfirming] = useState(false);

  const card =
    cardId && !isNaN(cardId) ? getCreditCard(cardId) : null;
  const fileName = initialSession?.fileName ?? 'fatura';
  const coverageWarning = initialSession?.coverageWarning;
  const bankLabel = initialSession?.bankId === 'itau' ? 'PDF Itaú' : 'CSV';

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

    const hasPaymentLines = items.some(
      (i) => !i.excluded && !i.isDuplicate && i.entryKind === 'payment'
    );
    const paidNote = invoiceAlreadyPaid
      ? '\n\nA fatura desta competência será marcada como paga, sem débito em conta.'
      : '';
    const paymentNote =
      hasPaymentLines && invoiceAlreadyPaid
        ? '\n\nHá pagamentos na lista e a opção “fatura quitada” está ativa — verifique duplicidade.'
        : '';

    confirm({
      title: 'Confirmar importação',
      message: `Importar ${counts.importable} lançamento(s) na fatura ${competence} do cartão ${card.name}?${paidNote}${paymentNote}\n\nEsta ação não pode ser desfeita em lote.`,
      confirmLabel: 'Importar',
      icon: 'import',
      destructive: false,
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
              router.dismissTo({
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

  const scrollBody = useMemo(
    () => (
      <>
        <View style={styles.summary}>
          <Text style={styles.summaryFile} numberOfLines={1}>
            {fileName}
          </Text>
          <Text style={styles.summaryMeta}>
            {counts.importable} para importar
            {counts.duplicates > 0 ? ` · ${counts.duplicates} duplicata(s)` : ''}
            {' · '}
            {bankLabel}
          </Text>
          <Text style={styles.summaryHint}>
            Toque em um item para editar. Nada é salvo até você confirmar.
          </Text>
        </View>

        {coverageWarning ? (
          <View style={styles.coverageBanner}>
            <MaterialIcons name="warning-amber" size={20} color={colors.warning} />
            <Text style={styles.coverageText}>{coverageWarning}</Text>
          </View>
        ) : null}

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
          dueDay={card?.dueDay ?? 1}
        />

        <GroupedListSection loose style={styles.transactionsSection}>
          <ListSectionHeader
            title="Transações da fatura"
            count={items.length}
            nested
          />
          <GroupedListCard>
            {items.map((item, index) => (
              <ImportReviewRow
                key={item.id}
                item={item}
                isFirst={index === 0}
                invoiceCompetence={invoiceCompetence}
                onChange={(patch) => updateItem(item.id, patch)}
                onRemove={() => removeItem(item.id)}
              />
            ))}
          </GroupedListCard>
        </GroupedListSection>
      </>
    ),
    [
      competenceError,
      counts.duplicates,
      counts.importable,
      coverageWarning,
      fileName,
      bankLabel,
      card?.dueDay,
      invoiceAlreadyPaid,
      invoiceCompetenceIso,
      invoiceCompetence,
      items,
      removeItem,
      updateItem,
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
      <ScrollView
        contentContainerStyle={styles.scroll}
        keyboardShouldPersistTaps="handled"
      >
        {scrollBody}
      </ScrollView>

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

function createStyles(c: ThemeColors) {
  return StyleSheet.create({
  scroll: {
    paddingHorizontal: spacing.md,
    paddingBottom: 152,
    gap: spacing.sm,
  },
  summary: {
    paddingBottom: spacing.xs,
    gap: 4,
  },
  summaryFile: {
    color: c.text,
    fontSize: font.md,
    fontWeight: '600',
  },
  summaryMeta: { color: c.textMuted, fontSize: font.sm },
  summaryHint: { color: c.textSubtle, fontSize: font.sm },
  coverageBanner: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.sm,
    marginBottom: spacing.sm,
    padding: spacing.sm,
    borderRadius: 8,
    backgroundColor: `${c.warning}18`,
    borderWidth: 1,
    borderColor: `${c.warning}44`,
  },
  coverageText: {
    flex: 1,
    color: c.text,
    fontSize: font.sm,
  },
  transactionsSection: {
    marginBottom: 0,
  },
  footer: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    padding: spacing.md,
    paddingBottom: spacing.lg,
    gap: spacing.sm,
    backgroundColor: c.background,
    borderTopWidth: 1,
    borderTopColor: c.border,
  },
  empty: {
    flex: 1,
    justifyContent: 'center',
    padding: spacing.lg,
    gap: spacing.md,
  },
  emptyText: { color: c.textMuted, fontSize: font.md, textAlign: 'center' },
});
}


