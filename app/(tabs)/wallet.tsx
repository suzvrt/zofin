import React, { useCallback, useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { MaterialIcons } from '@expo/vector-icons';

import { AccountFormSheet } from '@/components/accounts/AccountFormSheet';
import { CreditCardFormSheet } from '@/components/cards/CreditCardFormSheet';
import { DiscreetPercentBar } from '@/components/DiscreetPercentBar';
import { TabScreenHeader } from '@/components/navigation/TabScreenHeader';
import { PressableCard } from '@/components/PressableCard';
import { SurfaceCard } from '@/components/SurfaceCard';
import { useGlassScreen } from '@/hooks/useGlassScreen';
import { EmptyState } from '@/components/EmptyState';
import { useMainTabScreenLayout } from '@/hooks/useMainTabScreenLayout';
import { TAB_FOCUS_REFRESH_DELAY_MS } from '@/constants/tab-transition';
import { useTabScreenFocus } from '@/hooks/useTabScreenFocus';
import { getTabCache, setTabCache } from '@/services/tab-data-cache';
import { loadWalletTabCache } from '@/services/tab-prefetch';

type WalletTabCache = ReturnType<typeof loadWalletTabCache>;
import type { ThemeColors } from '@/constants/theme';
import { font, radius, spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/useTheme';
import { useThemedStyles } from '@/utils/themed-styles';
import type { Account, CreditCard } from '@/types';
import { formatCurrency } from '@/utils/format';

type Segment = 'accounts' | 'cards';

export default function WalletScreen() {
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);

  const router = useRouter();
  const { scrollStyle, ScreenBackdrop } = useGlassScreen();
  const tabLayout = useMainTabScreenLayout({ listGap: true, contentGap: spacing.sm });
  const initial = getTabCache<WalletTabCache>('wallet');

  const [segment, setSegment] = useState<Segment>('accounts');
  const [accounts, setAccounts] = useState<Account[]>(
    initial?.accounts?.accounts ?? []
  );
  const [totalBalance, setTotalBalance] = useState(
    initial?.accounts?.totalBalance ?? 0
  );
  const [cards, setCards] = useState<CreditCard[]>(initial?.cards?.cards ?? []);
  const [accountSheetVisible, setAccountSheetVisible] = useState(false);
  const [cardSheetVisible, setCardSheetVisible] = useState(false);

  const applyWalletCache = useCallback((data: WalletTabCache) => {
    setAccounts(data.accounts.accounts);
    setTotalBalance(data.accounts.totalBalance);
    setCards(data.cards.cards);
  }, []);

  const refresh = useCallback(() => {
    const next = loadWalletTabCache();
    setTabCache('wallet', next);
    applyWalletCache(next);
  }, [applyWalletCache]);

  const rehydrateWalletFromCache = useCallback(() => {
    const cached = getTabCache<WalletTabCache>('wallet');
    if (cached) applyWalletCache(cached);
  }, [applyWalletCache]);

  useTabScreenFocus('wallet', refresh, {
    deferRefreshMs: TAB_FOCUS_REFRESH_DELAY_MS,
    onFocusSync: rehydrateWalletFromCache,
    prefetchSiblings: true,
  });

  const creditUsed = cards.reduce((s, c) => s + (c.usedLimit ?? 0), 0);
  const creditLimit = cards.reduce((s, c) => s + c.creditLimit, 0);
  const creditUsagePct =
    creditLimit > 0 ? Math.min(creditUsed / creditLimit, 1) : 0;
  const listEmpty =
    segment === 'accounts' ? accounts.length === 0 : cards.length === 0;

  return (
    <SafeAreaView style={styles.safe} edges={tabLayout.safeEdges}>
      {ScreenBackdrop ? <ScreenBackdrop /> : null}
      <ScrollView
        style={[tabLayout.scrollStyle, scrollStyle]}
        contentContainerStyle={tabLayout.contentContainerStyle}
        showsVerticalScrollIndicator={false}
        scrollIndicatorInsets={tabLayout.flatListProps.scrollIndicatorInsets}
      >
        <TabScreenHeader
          title="Carteira"
          subtitle="Contas e cartões — saldo real, não o disponível do Plano"
        />
        <SurfaceCard variant="elevated" style={styles.summaryCard}>
          <View style={styles.summaryRow}>
            <View style={styles.summaryCol}>
              <Text style={styles.summaryLabel}>Em contas</Text>
              <Text
                style={[
                  styles.summaryValue,
                  {
                    color:
                      totalBalance >= 0 ? colors.income : colors.expense,
                  },
                ]}
              >
                {formatCurrency(totalBalance)}
              </Text>
            </View>
            {cards.length > 0 ? (
              <View style={styles.summaryCol}>
                <Text style={styles.summaryLabel}>Crédito usado</Text>
                <Text style={[styles.summaryValue, { color: colors.expense }]}>
                  {formatCurrency(creditUsed)}
                </Text>
                <Text style={styles.summaryHint}>
                  de {formatCurrency(creditLimit)}
                </Text>
                <DiscreetPercentBar
                  progress={creditUsagePct}
                  color={colors.expense}
                />
              </View>
            ) : null}
          </View>
          <Text style={styles.eduHint}>
            Saldo em contas não é o mesmo que disponível para gastar no Plano.
          </Text>
        </SurfaceCard>

        <View style={styles.segmentRow}>
          <Pressable
            style={[styles.segment, segment === 'accounts' && styles.segmentActive]}
            onPress={() => setSegment('accounts')}
          >
            <Text
              style={[
                styles.segmentText,
                segment === 'accounts' && styles.segmentTextActive,
              ]}
            >
              Contas
            </Text>
          </Pressable>
          <Pressable
            style={[styles.segment, segment === 'cards' && styles.segmentActive]}
            onPress={() => setSegment('cards')}
          >
            <Text
              style={[
                styles.segmentText,
                segment === 'cards' && styles.segmentTextActive,
              ]}
            >
              Cartões
            </Text>
          </Pressable>
        </View>

        <View style={styles.actionsRow}>
          <Pressable
            style={styles.actionBtn}
            onPress={() =>
              segment === 'accounts'
                ? setAccountSheetVisible(true)
                : setCardSheetVisible(true)
            }
          >
            <MaterialIcons name="add-circle-outline" size={18} color={colors.primary} />
            <Text style={styles.actionText}>
              {segment === 'accounts' ? 'Nova conta' : 'Novo cartão'}
            </Text>
          </Pressable>
        </View>

        {listEmpty ? (
          <EmptyState
            icon={segment === 'accounts' ? 'account-balance-wallet' : 'credit-card'}
            message={segment === 'accounts' ? 'Nenhuma conta' : 'Nenhum cartão'}
            subtitle='Use os botões acima para adicionar.'
          />
        ) : segment === 'accounts' ? (
          accounts.map((account) => (
            <PressableCard
              key={account.id}
              onPress={() => router.push(`/account/${account.id}`)}
              style={styles.listItem}
            >
              <View style={styles.row}>
                <View style={styles.rowBody}>
                  <Text style={styles.rowTitle}>{account.name}</Text>
                  <Text style={styles.rowMeta}>
                    {account.accountType === 'yield_account'
                      ? 'Remunerada'
                      : 'Comum'}
                  </Text>
                </View>
                <View style={styles.rowTrailing}>
                  <Text
                    style={[
                      styles.rowAmount,
                      {
                        color:
                          account.currentBalance >= 0
                            ? colors.income
                            : colors.expense,
                      },
                    ]}
                  >
                    {formatCurrency(account.currentBalance)}
                  </Text>
                  <MaterialIcons
                    name="chevron-right"
                    size={22}
                    color={colors.textSubtle}
                  />
                </View>
              </View>
            </PressableCard>
          ))
        ) : (
          cards.map((card) => {
            const used = card.usedLimit ?? 0;
            const usagePct =
              card.creditLimit > 0
                ? Math.min(used / card.creditLimit, 1)
                : 0;

            return (
              <PressableCard
                key={card.id}
                onPress={() => router.push(`/card/${card.id}`)}
                style={styles.listItem}
              >
                <View style={styles.cardItem}>
                  <View style={styles.row}>
                    <View style={styles.rowBody}>
                      <Text style={styles.rowTitle}>{card.name}</Text>
                      <Text style={styles.rowMeta}>
                        Usado {formatCurrency(used)} /{' '}
                        {formatCurrency(card.creditLimit)}
                      </Text>
                    </View>
                    <MaterialIcons
                      name="chevron-right"
                      size={22}
                      color={colors.textSubtle}
                    />
                  </View>
                  <DiscreetPercentBar progress={usagePct} />
                </View>
              </PressableCard>
            );
          })
        )}
      </ScrollView>

      <AccountFormSheet
        visible={accountSheetVisible}
        onClose={() => setAccountSheetVisible(false)}
        onSaved={refresh}
      />
      <CreditCardFormSheet
        visible={cardSheetVisible}
        onClose={() => setCardSheetVisible(false)}
        onSaved={refresh}
      />
    </SafeAreaView>
  );
}

function createStyles(c: ThemeColors) {
  return StyleSheet.create({
  safe: { flex: 1, backgroundColor: c.background },
  summaryCard: { padding: spacing.lg, gap: spacing.md, marginBottom: spacing.md },
  summaryRow: { flexDirection: 'row', gap: spacing.lg },
  summaryCol: { flex: 1, gap: spacing.xs },
  summaryLabel: {
    color: c.textMuted,
    fontSize: font.sm,
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: 0.4,
  },
  summaryValue: { fontSize: font.xl, fontWeight: '700' },
  summaryHint: { color: c.textSubtle, fontSize: font.sm },
  eduHint: { color: c.textSubtle, fontSize: font.sm, lineHeight: 18 },
  segmentRow: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginBottom: spacing.md,
  },
  segment: {
    flex: 1,
    paddingVertical: spacing.sm,
    borderRadius: radius.md,
    alignItems: 'center',
    backgroundColor: c.surface,
    borderWidth: 1,
    borderColor: c.border,
  },
  segmentActive: {
    backgroundColor: c.primaryMuted,
    borderColor: c.primary,
  },
  segmentText: { color: c.textMuted, fontSize: font.md, fontWeight: '600' },
  segmentTextActive: { color: c.primary },
  actionsRow: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginBottom: spacing.md,
  },
  actionBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
    paddingVertical: spacing.sm + 2,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: c.border,
    backgroundColor: c.surface,
  },
  actionText: { color: c.primary, fontSize: font.sm, fontWeight: '600' },
  listItem: { marginBottom: spacing.sm },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
  },
  rowBody: { flex: 1, gap: 2 },
  rowTitle: { color: c.text, fontSize: font.md, fontWeight: '600' },
  rowMeta: { color: c.textSubtle, fontSize: font.sm },
  rowTrailing: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  rowAmount: { fontSize: font.md, fontWeight: '700' },
  cardItem: { gap: spacing.sm },
});
}


