import React from 'react';
import { ScrollView, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import type { MaterialIcons as MaterialIconsType } from '@expo/vector-icons';

import { GroupedListCard } from '@/components/list/GroupedListCard';
import { GroupedListItem } from '@/components/list/GroupedListItem';
import { GroupedListSection } from '@/components/list/GroupedListSection';
import { ListSectionHeader } from '@/components/list/ListSectionHeader';
import { MenuListRow } from '@/components/list/MenuListRow';
import { TabScreenHeader } from '@/components/navigation/TabScreenHeader';
import { useGlassScreen } from '@/hooks/useGlassScreen';
import { useMainTabScreenLayout } from '@/hooks/useMainTabScreenLayout';
import type { ThemeColors } from '@/constants/theme';
import { spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/useTheme';
import { useThemedStyles } from '@/utils/themed-styles';

type MenuItem = {
  icon: keyof typeof MaterialIconsType.glyphMap;
  title: string;
  subtitle: string;
  route: string;
};

const PRIMARY: MenuItem[] = [
  {
    icon: 'swap-vert',
    title: 'Histórico',
    subtitle: 'Extrato completo de movimentações',
    route: '/history',
  },
  {
    icon: 'pie-chart',
    title: 'Análise por categoria',
    subtitle: 'Gastos no período do ciclo ativo',
    route: '/analytics',
  },
  {
    icon: 'trending-up',
    title: 'Patrimônio',
    subtitle: 'Investimentos fora do disponível para gastar',
    route: '/(tabs)/investments',
  },
];

const TOOLS: MenuItem[] = [
  {
    icon: 'timeline',
    title: 'Fluxo projetado',
    subtitle: 'Horizonte de saldo e obrigações',
    route: '/cashflow',
  },
  {
    icon: 'show-chart',
    title: 'Histórico patrimonial',
    subtitle: 'Evolução do patrimônio ao longo do tempo',
    route: '/wealth-evolution',
  },
  {
    icon: 'science',
    title: 'Simular cenário',
    subtitle: 'Impacto de uma despesa extra no ciclo',
    route: '/cycle-scenario',
  },
  {
    icon: 'shopping-cart-checkout',
    title: 'Simular compra',
    subtitle: 'À vista vs parcelado, com rendimento',
    route: '/purchase-simulator',
  },
  {
    icon: 'settings',
    title: 'Configurações',
    subtitle: 'Preferências do aplicativo',
    route: '/settings',
  },
];

const ABOUT: MenuItem[] = [
  {
    icon: 'info-outline',
    title: 'Sobre o app',
    subtitle: 'Versão, autor e apoio por Pix',
    route: '/about',
  },
];

export default function MoreScreen() {
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);

  const router = useRouter();
  const { scrollStyle, ScreenBackdrop } = useGlassScreen();
  const tabLayout = useMainTabScreenLayout({
    contentPaddingBottom: spacing.xl * 2,
    contentGap: spacing.md,
  });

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
          title="Mais"
          subtitle="Histórico, análise, patrimônio e ferramentas"
        />

        <GroupedListSection>
          <ListSectionHeader title="Principal" omitTopMargin />
          <GroupedListCard>
            {PRIMARY.map((item, index) => (
              <GroupedListItem
                key={item.route}
                variant="menu"
                isFirst={index === 0}
                onPress={() => router.push(item.route as never)}
              >
                <MenuListRow
                  icon={item.icon}
                  title={item.title}
                  subtitle={item.subtitle}
                />
              </GroupedListItem>
            ))}
          </GroupedListCard>
        </GroupedListSection>

        <GroupedListSection>
          <ListSectionHeader title="Ferramentas" />
          <GroupedListCard>
            {TOOLS.map((item, index) => (
              <GroupedListItem
                key={item.route}
                variant="menu"
                isFirst={index === 0}
                onPress={() => router.push(item.route as never)}
              >
                <MenuListRow
                  icon={item.icon}
                  title={item.title}
                  subtitle={item.subtitle}
                />
              </GroupedListItem>
            ))}
          </GroupedListCard>
        </GroupedListSection>

        <GroupedListSection>
          <ListSectionHeader title="Sobre" />
          <GroupedListCard>
            {ABOUT.map((item, index) => (
              <GroupedListItem
                key={item.route}
                variant="menu"
                isFirst={index === 0}
                onPress={() => router.push(item.route as never)}
              >
                <MenuListRow
                  icon={item.icon}
                  title={item.title}
                  subtitle={item.subtitle}
                />
              </GroupedListItem>
            ))}
          </GroupedListCard>
        </GroupedListSection>
      </ScrollView>
    </SafeAreaView>
  );
}

function createStyles(c: ThemeColors) {
  return StyleSheet.create({
  safe: { flex: 1, backgroundColor: c.background },
});
}


