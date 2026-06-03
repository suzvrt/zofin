import { MaterialIcons } from '@expo/vector-icons';
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

import type { ThemeColors } from '@/constants/theme';
import { font, radius, spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/useTheme';
import { useThemedStyles } from '@/utils/themed-styles';
import type { ScenarioId } from '@/services/purchase-simulator';

import { SCENARIO_LABELS } from './labels';

type Props = {
  winnerId: ScenarioId;
  explanation: string;
};

export function WinnerHighlight({winnerId, explanation }: Props) {
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);


  return (
    <View style={styles.banner}>
      <View style={styles.iconWrap}>
        <MaterialIcons name="emoji-events" size={20} color={colors.primaryEmphasis} />
      </View>
      <View style={styles.content}>
        <Text style={styles.title}>{SCENARIO_LABELS[winnerId]}</Text>
        <Text style={styles.explanation}>{explanation}</Text>
      </View>
    </View>
  );
}

function createStyles(c: ThemeColors) {
  return StyleSheet.create({
  banner: {
    flexDirection: 'row',
    gap: spacing.sm,
    padding: spacing.md,
    borderRadius: radius.lg,
    backgroundColor: c.primaryMuted,
    borderWidth: 1,
    borderColor: c.primaryStrong,
  },
  iconWrap: { paddingTop: 2 },
  content: { flex: 1, gap: spacing.xs },
  title: { color: c.primaryEmphasis, fontSize: font.lg, fontWeight: '800' },
  explanation: { color: c.text, fontSize: font.md, lineHeight: 21 },
});
}

