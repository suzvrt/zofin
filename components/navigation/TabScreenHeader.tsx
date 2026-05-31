import React, { type ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { mainTabScreenTitleBlock } from '@/constants/tab-screen-layout';
import { colors, font, spacing } from '@/constants/theme';

type Props = {
  title: string;
  subtitle?: string;
  trailing?: ReactNode;
};

/**
 * Cabeçalho unificado das abas principais (Plano, Compromissos, Carteira, Mais).
 */
export function TabScreenHeader({ title, subtitle, trailing }: Props) {
  return (
    <View style={styles.wrap}>
      <View style={styles.textCol}>
        <Text style={styles.title}>{title}</Text>
        {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
      </View>
      {trailing ? <View style={styles.trailing}>{trailing}</View> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    ...mainTabScreenTitleBlock,
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: spacing.md,
  },
  textCol: { flex: 1, gap: spacing.xs, justifyContent: 'center' },
  title: {
    color: colors.text,
    fontSize: font.xxl,
    fontWeight: '700',
    letterSpacing: -0.3,
  },
  subtitle: {
    color: colors.textMuted,
    fontSize: font.sm,
    lineHeight: 18,
  },
  trailing: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingTop: 4,
  },
});
