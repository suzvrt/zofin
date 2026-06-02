import { useEffect, useState } from 'react';
import { StyleSheet } from 'react-native';
import { Image } from 'expo-image';
import Animated, {
  Easing,
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import * as SplashScreen from 'expo-splash-screen';

import { SPLASH } from '@/constants/animation';
import type { ThemeColors } from '@/constants/theme';
import { useTheme } from '@/hooks/useTheme';
import { useThemedStyles } from '@/utils/themed-styles';
import { subscribeAppReady } from '@/services/app-bootstrap';

// Espelha o plugin expo-splash-screen em app.json (mesmo asset + imageWidth).
// Mantenha em sincronia: divergência reintroduz "pulo"/flash no hideAsync.
const SPLASH_ICON = require('../../assets/images/splash-icon.png');
const ICON_WIDTH = 180;

/**
 * Overlay idêntico à splash nativa. Esconde a nativa por baixo (sem flash, pois
 * é a mesma imagem/cor) e, quando o app sinaliza `ready`, anima a saída e se
 * auto-desmonta. O conteúdo do app já está montado por baixo → sem tela vazia.
 */
export function AnimatedSplash() {
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);

  const [hidden, setHidden] = useState(false);

  const overlayOpacity = useSharedValue(1);
  const iconScale = useSharedValue(1);
  const iconOpacity = useSharedValue(1);

  useEffect(() => {
    let unsubscribe = () => {};
    let cancelled = false;

    void (async () => {
      // O overlay já está desenhado idêntico à splash nativa → seguro escondê-la.
      try {
        await SplashScreen.hideAsync();
      } catch {
        /* já escondida */
      }

      if (cancelled) return;

      unsubscribe = subscribeAppReady(() => {
        iconScale.value = withSequence(
          withTiming(SPLASH.iconScaleUp, {
            duration: SPLASH.iconInMs,
            easing: Easing.out(Easing.quad),
          }),
          withTiming(SPLASH.iconScaleDown, {
            duration: SPLASH.iconOutMs,
            easing: Easing.in(Easing.quad),
          }),
        );
        iconOpacity.value = withTiming(0, { duration: SPLASH.iconOutMs });
        overlayOpacity.value = withTiming(
          0,
          { duration: SPLASH.overlayOutMs, easing: Easing.inOut(Easing.quad) },
          (finished) => {
            if (finished) runOnJS(setHidden)(true);
          },
        );
      });
    })();

    return () => {
      cancelled = true;
      unsubscribe();
    };
  }, [iconOpacity, iconScale, overlayOpacity]);

  const overlayStyle = useAnimatedStyle(() => ({ opacity: overlayOpacity.value }));
  const iconStyle = useAnimatedStyle(() => ({
    opacity: iconOpacity.value,
    transform: [{ scale: iconScale.value }],
  }));

  if (hidden) return null;

  return (
    <Animated.View
      pointerEvents="none"
      style={[StyleSheet.absoluteFill, styles.overlay, overlayStyle]}
    >
      <Animated.View style={iconStyle}>
        <Image source={SPLASH_ICON} style={styles.icon} contentFit="contain" />
      </Animated.View>
    </Animated.View>
  );
}

function createStyles(c: ThemeColors) {
  return StyleSheet.create({
  overlay: {
    backgroundColor: c.background,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 999,
  },
  icon: { width: ICON_WIDTH, height: ICON_WIDTH },
});
}

