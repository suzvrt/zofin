import React, { useEffect, useMemo, useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Stack, useRouter } from 'expo-router';
import { MaterialIcons } from '@expo/vector-icons';

import { Button } from '@/components/Button';
import { CategoryPicker } from '@/components/CategoryPicker';
import { CurrencyInput } from '@/components/CurrencyInput';
import { DateField } from '@/components/form/DateField';
import { FormField } from '@/components/form/FormField';
import { FormInput } from '@/components/form/FormInput';
import { useFormStyles } from '@/hooks/useFormStyles';
import { ScreenContainer } from '@/components/navigation/ScreenContainer';
import { StackHeaderButton } from '@/components/navigation/StackHeaderButton';
import { SefazRefetchCta } from '@/components/qr-scanner/SefazRefetchCta';
import {
  PAYMENT_METHOD_ICONS,
  PAYMENT_METHOD_LABELS,
  PAYMENT_METHODS,
  type PaymentMethod,
  requiresAccount,
} from '@/constants/payment-method';
import type { ThemeColors } from '@/constants/theme';
import { font, radius, spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/useTheme';
import { useThemedStyles } from '@/utils/themed-styles';
import { useFormValidation } from '@/hooks/useFormValidation';
import { useConfirmDialog } from '@/providers/ConfirmDialogProvider';
import { getAccounts } from '@/services/accounts';
import {
  createFinancialEntry,
  validateCreateFinancialEntry,
} from '@/services/financial/create-entry';
import type { Account } from '@/types';
import {
  isJsRenderedSefazUrl,
  refreshSefazEnrichment,
  type NfceMergedEnrichment,
} from '@/qr-capture/nfce-parser';
import type { SefazDomExtractPayload } from '@/qr-capture/nfce-parser/sefaz-dom-script';
import { SefazWebViewFetcher } from '@/components/qr-scanner/SefazWebViewFetcher';
import { clearQrCaptureDraft, getQrCaptureDraft, setQrCaptureDraft } from '@/qr-capture/session';
import type { ScannedExpenseDraft } from '@/qr-capture/types';
import { reaisToCents, centsToReaisOrNull } from '@/utils/currency';
import { todayIso } from '@/utils/date-input';

function sourceLabel(source: ScannedExpenseDraft['sourceType']): string {
  return source === 'pix' ? 'PIX' : 'NFC-e';
}

export default function QrScanReviewScreen() {
  const formStyles = useFormStyles();

  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);

  const router = useRouter();
  const { alert } = useConfirmDialog();
  const initialDraft = getQrCaptureDraft();

  const [accounts, setAccounts] = useState<Account[]>([]);
  const [loading, setLoading] = useState(false);

  const [description, setDescription] = useState(initialDraft?.description ?? '');
  const [amountCents, setAmountCents] = useState(
    initialDraft?.amount != null ? reaisToCents(initialDraft.amount) : 0
  );
  const [categoryId, setCategoryId] = useState<number | null>(
    initialDraft?.categoryId ?? null
  );
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>(
    initialDraft?.paymentMethod ?? 'debit_account'
  );
  const [selectedAccountId, setSelectedAccountId] = useState<number | null>(null);
  const [purchaseDate, setPurchaseDate] = useState(
    initialDraft?.purchaseDate ?? todayIso()
  );
  const [notes, setNotes] = useState(initialDraft?.notes ?? '');
  const [dismissedSuggestion, setDismissedSuggestion] = useState(false);
  const [fieldHints, setFieldHints] = useState(
    () => initialDraft?.metadata.fieldHints ?? {}
  );
  const [refreshingSefaz, setRefreshingSefaz] = useState(false);
  const [sefazWebViewRefresh, setSefazWebViewRefresh] = useState(false);

  const { attempted, markAttempted, fieldError } = useFormValidation();

  useEffect(() => {
    if (!initialDraft) return;
    const accs = getAccounts();
    setAccounts(accs);
    if (accs.length > 0) {
      setSelectedAccountId((prev) => prev ?? accs[0].id);
    }
  }, [initialDraft]);

  const parsedAmount = centsToReaisOrNull(amountCents);
  const showAccount = requiresAccount(paymentMethod);

  const formErrors = useMemo(() => {
    const errors: { amount?: string; description?: string; account?: string } = {};
    if (parsedAmount === null) errors.amount = 'Informe o valor';
    if (!description.trim()) errors.description = 'Informe a descrição';
    if (showAccount && !selectedAccountId) errors.account = 'Selecione uma conta';
    return errors;
  }, [parsedAmount, description, showAccount, selectedAccountId]);

  const hasFormErrors = Object.keys(formErrors).length > 0;

  const suggestedCategory =
    initialDraft?.suggestedCategoryId && !dismissedSuggestion && categoryId == null
      ? {
          id: initialDraft.suggestedCategoryId,
          name: initialDraft.suggestedCategoryName ?? 'Categoria',
        }
      : null;

  const consultUrl = initialDraft?.metadata.consultUrl;
  const showSefazRefetch =
    initialDraft?.sourceType === 'nfce' &&
    Boolean(consultUrl) &&
    (fieldHints.amount != null || amountCents <= 0);

  const amountValidationError = fieldError(formErrors.amount);
  const descriptionValidationError = fieldError(formErrors.description);
  const amountHint = amountValidationError ? undefined : fieldHints.amount;
  const descriptionHint = descriptionValidationError ? undefined : fieldHints.description;

  function handleAmountChange(cents: number) {
    setAmountCents(cents);
    if (cents > 0 && fieldHints.amount) {
      setFieldHints((prev) => ({ ...prev, amount: undefined }));
    }
  }

  function handleDescriptionChange(text: string) {
    setDescription(text);
    if (text.trim() && fieldHints.description) {
      setFieldHints((prev) => ({ ...prev, description: undefined }));
    }
  }

  function applyMergedEnrichment(merged: NfceMergedEnrichment) {
    if (!initialDraft) return;

    setDescription(merged.description);
    if (merged.amount != null) setAmountCents(reaisToCents(merged.amount));
    if (merged.purchaseDate) setPurchaseDate(merged.purchaseDate);
    setFieldHints(merged.fieldHints);

    setQrCaptureDraft({
      ...initialDraft,
      description: merged.description,
      amount: merged.amount,
      purchaseDate: merged.purchaseDate,
      metadata: {
        ...initialDraft.metadata,
        descriptionSource: merged.descriptionSource,
        amountSource: merged.amountSource ?? undefined,
        fieldHints: merged.fieldHints,
      },
    });
  }

  function currentEnrichmentSnapshot(): NfceMergedEnrichment {
    return {
      description,
      descriptionSource: initialDraft?.metadata.descriptionSource ?? 'fallback',
      amount: parsedAmount,
      amountSource: initialDraft?.metadata.amountSource ?? null,
      purchaseDate,
      fieldHints,
      cnpjDisplayName: null,
    };
  }

  async function runRefreshSefaz(sefazDom?: SefazDomExtractPayload) {
    if (!consultUrl || !initialDraft) return;
    setRefreshingSefaz(true);
    try {
      const merged = await refreshSefazEnrichment(
        consultUrl,
        currentEnrichmentSnapshot(),
        sefazDom ? { sefazDomExtract: sefazDom } : undefined
      );
      applyMergedEnrichment(merged);
    } catch (e) {
      alert({
        title: 'Não deu para consultar a nota',
        message:
          e instanceof Error
            ? e.message
            : 'Tente de novo em outra rede ou preencha o valor manualmente.',
        variant: 'error',
      });
    } finally {
      setRefreshingSefaz(false);
      setSefazWebViewRefresh(false);
    }
  }

  function handleRefreshSefaz() {
    if (!consultUrl || !initialDraft) return;
    if (isJsRenderedSefazUrl(consultUrl)) {
      setSefazWebViewRefresh(true);
      return;
    }
    void runRefreshSefaz();
  }

  function handleCancel() {
    clearQrCaptureDraft();
    router.back();
  }

  function applySuggestion() {
    if (!suggestedCategory) return;
    setCategoryId(suggestedCategory.id);
    setDismissedSuggestion(true);
  }

  function buildFinalDescription(): string {
    const base = description.trim();
    const extra = notes.trim();
    if (!extra) return base;
    if (!base) return extra;
    return `${base}\n\n${extra}`;
  }

  function handleConfirm() {
    markAttempted();
    if (hasFormErrors || parsedAmount === null) return;

    const input = {
      mode: 'expense' as const,
      amount: parsedAmount,
      description: buildFinalDescription(),
      categoryId,
      paymentMethod,
      accountId: selectedAccountId ?? undefined,
      transactionDate: purchaseDate || undefined,
    };

    const validationError = validateCreateFinancialEntry(input);
    if (validationError) {
      alert({ title: 'Revisar dados', message: validationError, variant: 'error' });
      return;
    }

    setLoading(true);
    try {
      createFinancialEntry(input);
      clearQrCaptureDraft();
      router.replace('/history');
    } catch (e) {
      alert({
        title: 'Erro',
        message:
          e instanceof Error ? e.message : 'Não foi possível salvar a transação.',
        variant: 'error',
      });
    } finally {
      setLoading(false);
    }
  }

  if (!initialDraft) {
    return (
      <>
        <Stack.Screen options={{ title: 'Revisar lançamento' }} />
        <ScreenContainer>
          <View style={styles.empty}>
            <Text style={styles.emptyText}>Nenhum dado para revisar.</Text>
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
          title: 'Revisar lançamento',
          headerLeft: () => (
            <StackHeaderButton icon="close" edge="leading" onPress={handleCancel} />
          ),
        }}
      />
      <ScreenContainer>
        {sefazWebViewRefresh && consultUrl && (
          <SefazWebViewFetcher
            consultUrl={consultUrl}
            onComplete={(payload) => void runRefreshSefaz(payload)}
            onError={(message) => {
              setSefazWebViewRefresh(false);
              alert({
                title: 'Não deu para consultar a nota',
                message,
                variant: 'error',
              });
            }}
          />
        )}
        <KeyboardAvoidingView
          style={styles.flex}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
          <ScrollView
            contentContainerStyle={styles.scroll}
            keyboardShouldPersistTaps="handled"
          >
            <View style={styles.badgeRow}>
              <View style={styles.badge}>
                <MaterialIcons name="qr-code-2" size={16} color={colors.primary} />
                <Text style={styles.badgeText}>{sourceLabel(initialDraft.sourceType)}</Text>
              </View>
            </View>

            {suggestedCategory && (
              <Pressable style={styles.suggestion} onPress={applySuggestion}>
                <MaterialIcons name="lightbulb-outline" size={18} color={colors.primary} />
                <Text style={styles.suggestionText}>
                  Sugestão: {suggestedCategory.name} — toque para aplicar
                </Text>
              </Pressable>
            )}

            <FormField label="Valor" error={amountValidationError} hint={amountHint}>
              <CurrencyInput valueCents={amountCents} onChangeCents={handleAmountChange} />
            </FormField>

            {showSefazRefetch && (
              <SefazRefetchCta
                onPress={handleRefreshSefaz}
                loading={refreshingSefaz || sefazWebViewRefresh}
              />
            )}

            <FormField
              label="Descrição"
              error={descriptionValidationError}
              hint={descriptionHint}
            >
              <FormInput value={description} onChangeText={handleDescriptionChange} />
            </FormField>

            <CategoryPicker value={categoryId} onChange={setCategoryId} />

            <View style={styles.fieldGroup}>
              <Text style={formStyles.label}>Forma de pagamento</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                <View style={styles.chipRow}>
                  {PAYMENT_METHODS.filter((m) => m !== 'credit').map((method) => (
                    <Pressable
                      key={method}
                      onPress={() => setPaymentMethod(method)}
                      style={[
                        styles.chip,
                        paymentMethod === method && styles.chipActive,
                      ]}
                    >
                      <MaterialIcons
                        name={PAYMENT_METHOD_ICONS[method]}
                        size={16}
                        color={
                          paymentMethod === method ? colors.primary : colors.textMuted
                        }
                      />
                      <Text
                        style={[
                          styles.chipLabel,
                          paymentMethod === method && styles.chipLabelActive,
                        ]}
                      >
                        {PAYMENT_METHOD_LABELS[method]}
                      </Text>
                    </Pressable>
                  ))}
                </View>
              </ScrollView>
            </View>

            {showAccount && (
              <View style={styles.fieldGroup}>
                <Text style={formStyles.label}>Conta</Text>
                {accounts.length === 0 ? (
                  <Text style={styles.hint}>Cadastre uma conta primeiro.</Text>
                ) : (
                  <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                    <View style={styles.chipRow}>
                      {accounts.map((acc) => (
                        <Pressable
                          key={acc.id}
                          onPress={() => setSelectedAccountId(acc.id)}
                          style={[
                            styles.chip,
                            selectedAccountId === acc.id && styles.chipActive,
                          ]}
                        >
                          <Text
                            style={[
                              styles.chipLabel,
                              selectedAccountId === acc.id && styles.chipLabelActive,
                            ]}
                          >
                            {acc.name}
                          </Text>
                        </Pressable>
                      ))}
                    </View>
                  </ScrollView>
                )}
                {fieldError(formErrors.account) ? (
                  <Text style={formStyles.errorText}>{fieldError(formErrors.account)}</Text>
                ) : null}
              </View>
            )}

            <DateField label="Data" value={purchaseDate} onChange={setPurchaseDate} />

            <FormField label="Observações">
              <TextInput
                style={styles.notesInput}
                value={notes}
                onChangeText={setNotes}
                placeholder="Detalhes do QR (editáveis)"
                placeholderTextColor={colors.textMuted}
                multiline
              />
            </FormField>

            {initialDraft.metadata.invoiceNumber && (
              <Text style={styles.metaLine}>
                Nota nº {initialDraft.metadata.invoiceNumber}
                {initialDraft.metadata.merchantDocument
                  ? ` · ${initialDraft.metadata.merchantDocument}`
                  : ''}
              </Text>
            )}
            {initialDraft.metadata.pixKeyMasked && (
              <Text style={styles.metaLine}>Chave PIX: {initialDraft.metadata.pixKeyMasked}</Text>
            )}
          </ScrollView>

          <View style={styles.footer}>
            <Button
              label="Confirmar lançamento"
              onPress={handleConfirm}
              loading={loading}
            />
            <Button label="Cancelar" onPress={handleCancel} variant="ghost" />
          </View>
        </KeyboardAvoidingView>
      </ScreenContainer>
    </>
  );
}

function createStyles(c: ThemeColors) {
  return StyleSheet.create({
  flex: { flex: 1 },
  scroll: {
    padding: spacing.lg,
    gap: spacing.md,
    paddingBottom: spacing.xl,
  },
  empty: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.lg,
    gap: spacing.md,
  },
  emptyText: { color: c.textMuted, fontSize: font.md },
  badgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderRadius: radius.xl,
    backgroundColor: c.card,
  },
  badgeText: {
    color: c.primary,
    fontSize: font.sm,
    fontWeight: '600',
  },
  suggestion: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    padding: spacing.md,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: c.primary,
    backgroundColor: c.primaryMuted,
  },
  suggestionText: { flex: 1, color: c.text, fontSize: font.sm },
  fieldGroup: { gap: spacing.xs },
  chipRow: { flexDirection: 'row', gap: spacing.sm, paddingVertical: spacing.xs },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radius.xl,
    borderWidth: 1,
    borderColor: c.border,
    backgroundColor: c.surface,
  },
  chipActive: {
    borderColor: c.primary,
    backgroundColor: c.primaryMuted,
  },
  chipLabel: { color: c.textMuted, fontSize: font.sm },
  chipLabelActive: { color: c.primary, fontWeight: '600' },
  notesInput: {
    minHeight: 88,
    borderWidth: 1,
    borderColor: c.border,
    borderRadius: radius.md,
    padding: spacing.md,
    color: c.text,
    fontSize: font.md,
    textAlignVertical: 'top',
    backgroundColor: c.surface,
  },
  metaLine: { color: c.textMuted, fontSize: font.sm },
  hint: { color: c.textMuted, fontSize: font.sm },
  footer: {
    padding: spacing.lg,
    gap: spacing.sm,
    borderTopWidth: 1,
    borderTopColor: c.border,
  },
});
}


