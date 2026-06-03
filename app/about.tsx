import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Stack } from 'expo-router';
import * as Clipboard from 'expo-clipboard';
import Constants from 'expo-constants';
import { MaterialIcons } from '@expo/vector-icons';

import { OnboardingBrandLogo } from '@/components/onboarding/OnboardingBrandLogo';
import { ScreenContainer } from '@/components/navigation/ScreenContainer';
import { SurfaceCard } from '@/components/SurfaceCard';
import {
  APP_ABOUT_BODY,
  APP_AUTHOR_NAME,
  APP_DISPLAY_NAME,
  APP_PIX_KEY,
  APP_TAGLINE,
} from '@/constants/branding';
import type { ThemeColors } from '@/constants/theme';
import { font, spacing } from '@/constants/theme';
import { useGlassScreen } from '@/hooks/useGlassScreen';
import { useTheme } from '@/hooks/useTheme';
import { useThemedStyles } from '@/utils/themed-styles';
import { haptic } from '@/utils/haptics';

const COPY_FEEDBACK_MS = 2000;

export default function AboutScreen() {
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);

  const { scrollStyle, ScreenBackdrop } = useGlassScreen();
  const [pixCopied, setPixCopied] = useState(false);
  const copyTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const appVersion = Constants.expoConfig?.version ?? '1.0.0';

  useEffect(() => {
    return () => {
      if (copyTimeoutRef.current) clearTimeout(copyTimeoutRef.current);
    };
  }, []);

  const copyPixKey = useCallback(async () => {
    await Clipboard.setStringAsync(APP_PIX_KEY);
    haptic.light();
    setPixCopied(true);
    if (copyTimeoutRef.current) clearTimeout(copyTimeoutRef.current);
    copyTimeoutRef.current = setTimeout(() => setPixCopied(false), COPY_FEEDBACK_MS);
  }, []);

  return (
    <>
      <Stack.Screen options={{ title: 'Sobre o app' }} />
      <ScreenContainer>
        {ScreenBackdrop ? <ScreenBackdrop /> : null}
        <ScrollView
          style={scrollStyle}
          contentContainerStyle={styles.content}
          showsVerticalScrollIndicator={false}
        >
          <SurfaceCard style={styles.pixCard}>
            <Text style={styles.pixTitle}>Apoie por Pix</Text>
            <Text style={styles.pixHint}>
              Se o app te ajuda, um Pix é bem-vindo.
            </Text>
            <Pressable
              onPress={copyPixKey}
              style={({ pressed }) => [
                styles.pixKeyRow,
                pressed && styles.pixKeyRowPressed,
              ]}
              accessibilityRole="button"
              accessibilityLabel="Copiar chave Pix"
            >
              <Text style={styles.pixKey} selectable>
                {APP_PIX_KEY}
              </Text>
              <MaterialIcons
                name={pixCopied ? 'check' : 'content-copy'}
                size={22}
                color={pixCopied ? colors.income : colors.primary}
              />
            </Pressable>
            {pixCopied ? (
              <Text style={styles.pixCopiedLabel}>Chave copiada</Text>
            ) : (
              <Text style={styles.pixTapHint}>Toque para copiar</Text>
            )}
          </SurfaceCard>

          <View style={styles.brandBlock}>
            <OnboardingBrandLogo />
            <Text style={styles.appName}>{APP_DISPLAY_NAME}</Text>
            <Text style={styles.authorLabel}>
              Desenvolvido por {APP_AUTHOR_NAME}
            </Text>
          </View>

          <SurfaceCard style={styles.aboutCard}>
            <Text style={styles.tagline}>{APP_TAGLINE}</Text>
            <Text style={styles.aboutBody}>{APP_ABOUT_BODY}</Text>
          </SurfaceCard>

          <Text style={styles.version}>Versão {appVersion}</Text>
        </ScrollView>
      </ScreenContainer>
    </>
  );
}

function createStyles(c: ThemeColors) {
  return StyleSheet.create({
    content: {
      padding: spacing.lg,
      gap: spacing.lg,
      paddingBottom: spacing.xl * 2,
    },
    pixCard: {
      padding: spacing.lg,
      gap: spacing.sm,
    },
    pixTitle: {
      color: c.text,
      fontSize: font.lg,
      fontWeight: '700',
    },
    pixHint: {
      color: c.textSubtle,
      fontSize: font.sm,
      lineHeight: 20,
    },
    pixKeyRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: spacing.md,
      marginTop: spacing.xs,
      paddingVertical: spacing.sm,
      paddingHorizontal: spacing.md,
      borderRadius: 8,
      backgroundColor: c.primaryMuted,
      borderWidth: 1,
      borderColor: c.border,
    },
    pixKeyRowPressed: { opacity: 0.85 },
    pixKey: {
      flex: 1,
      color: c.primary,
      fontSize: font.md,
      fontWeight: '600',
    },
    pixTapHint: {
      color: c.textMuted,
      fontSize: font.sm,
    },
    pixCopiedLabel: {
      color: c.income,
      fontSize: font.sm,
      fontWeight: '600',
    },
    brandBlock: {
      alignItems: 'center',
      gap: spacing.sm,
      paddingVertical: spacing.md,
    },
    appName: {
      color: c.text,
      fontSize: font.xl,
      fontWeight: '700',
      textTransform: 'capitalize',
    },
    authorLabel: {
      color: c.textMuted,
      fontSize: font.sm,
      textAlign: 'center',
    },
    aboutCard: {
      padding: spacing.lg,
      gap: spacing.md,
    },
    tagline: {
      color: c.text,
      fontSize: font.md,
      fontWeight: '600',
      lineHeight: 22,
    },
    aboutBody: {
      color: c.textSubtle,
      fontSize: font.md,
      lineHeight: 22,
    },
    version: {
      color: c.textMuted,
      fontSize: font.sm,
      textAlign: 'center',
    },
  });
}
