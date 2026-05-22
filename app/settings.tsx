import React from 'react';
import { ScrollView, StyleSheet, Switch, Text, View } from 'react-native';
import { Stack, useRouter } from 'expo-router';

import { SurfaceCard } from '@/components/SurfaceCard';
import { useGlassScreen } from '@/hooks/useGlassScreen';
import { ScreenContainer } from '@/components/navigation/ScreenContainer';
import { StackHeaderButton } from '@/components/navigation/StackHeaderButton';
import { colors, font, spacing } from '@/constants/theme';
import { useGlassUi } from '@/providers/InterfaceSettingsProvider';

export default function SettingsScreen() {
  const router = useRouter();
  const { glassEnabled, setGlassEnabled } = useGlassUi();
  const { scrollStyle, ScreenBackdrop } = useGlassScreen();

  return (
    <>
      <Stack.Screen
        options={{
          title: 'Configurações',
          headerLeft: () => (
            <StackHeaderButton
              icon="arrow-back"
              iconColor={colors.text}
              onPress={() => router.back()}
            />
          ),
        }}
      />
      <ScreenContainer>
        {ScreenBackdrop ? <ScreenBackdrop /> : null}
        <ScrollView style={scrollStyle} contentContainerStyle={styles.content}>
          <Text style={styles.sectionLabel}>Interface</Text>
          <SurfaceCard style={styles.optionCard}>
            <View style={styles.switchRow}>
              <View style={styles.switchCopy}>
                <Text style={styles.optionTitle}>Glassmorphism</Text>
                <Text style={styles.optionHint}>
                  Cartões semitransparentes nas telas principais do app
                </Text>
              </View>
              <Switch
                value={glassEnabled}
                onValueChange={setGlassEnabled}
                trackColor={{ false: colors.border, true: colors.primaryMuted }}
                thumbColor={glassEnabled ? colors.primary : colors.textSubtle}
              />
            </View>
          </SurfaceCard>
        </ScrollView>
      </ScreenContainer>
    </>
  );
}

const styles = StyleSheet.create({
  content: {
    padding: spacing.md,
    paddingBottom: spacing.xl,
    gap: spacing.sm,
  },
  sectionLabel: {
    color: colors.textMuted,
    fontSize: font.sm,
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: 0.6,
    marginBottom: spacing.xs,
  },
  optionCard: {
    padding: spacing.md,
  },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
  },
  switchCopy: {
    flex: 1,
    gap: spacing.xs,
  },
  optionTitle: {
    color: colors.text,
    fontSize: font.md,
    fontWeight: '600',
  },
  optionHint: {
    color: colors.textSubtle,
    fontSize: font.sm,
    lineHeight: 18,
  },
});
