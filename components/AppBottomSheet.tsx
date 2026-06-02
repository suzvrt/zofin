import React, { useEffect, useRef, useState } from 'react';
import {
  Keyboard,
  KeyboardEvent,
  Modal,
  PanResponder,
  Platform,
  ScrollView,
  StyleSheet,
  useWindowDimensions,
  View,
} from 'react-native';
import Animated, {
  Extrapolation,
  interpolate,
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { ThemeColors } from '@/constants/theme';
import { radius, spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/useTheme';
import { useThemedStyles } from '@/utils/themed-styles';
import { SPRING } from '@/constants/animation';

const DISMISS_VELOCITY = 0.9;
const SHEET_MIN_HEIGHT = 160;

type Props = {
  visible: boolean;
  onClose: () => void;
  children: React.ReactNode;
};

export function AppBottomSheet({visible, onClose, children }: Props) {
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);


  const insets = useSafeAreaInsets();
  const { height: windowHeight } = useWindowDimensions();
  const windowHeightRef = useRef(windowHeight);
  windowHeightRef.current = windowHeight;

  const [mounted, setMounted] = useState(false);
  const translateY = useSharedValue(windowHeight);
  const keyboardY = useSharedValue(0);
  const dismissingByGesture = useRef(false);

  useEffect(() => {
    if (!visible && !mounted) {
      translateY.value = windowHeight;
    }
  }, [windowHeight]);

  // ─── Keyboard tracking ────────────────────────────────────────────────────
  // Uses Keyboard events (JS bridge) — works in Expo Go without native config.
  // iOS:     keyboardWillShow fires at animation START → animate in sync.
  // Android: keyboardDidShow fires after animation → jump immediately.
  useEffect(() => {
    function onShow(e: KeyboardEvent) {
      // Android resize mode already shrinks the window — extra marginBottom
      // would push the sheet into the notch area.
      if (Platform.OS !== 'ios') return;
      keyboardY.value = withTiming(e.endCoordinates.height, {
        duration: e.duration ?? 250,
      });
    }

    function onHide(e: KeyboardEvent) {
      if (Platform.OS !== 'ios') return;
      keyboardY.value = withTiming(0, { duration: e.duration ?? 250 });
    }

    const showSub = Keyboard.addListener('keyboardWillShow', onShow);
    const hideSub = Keyboard.addListener('keyboardWillHide', onHide);

    return () => {
      showSub.remove();
      hideSub.remove();
    };
  }, []);

  // ─── Sheet open / close ───────────────────────────────────────────────────
  useEffect(() => {
    if (visible) {
      dismissingByGesture.current = false;
      setMounted(true);
    }
  }, [visible]);

  useEffect(() => {
    if (!mounted) return;
    if (visible) {
      translateY.value = withSpring(0, SPRING.sheetIn);
    } else if (!dismissingByGesture.current) {
      keyboardY.value = 0; // reset keyboard offset on programmatic close
      translateY.value = withSpring(windowHeight, SPRING.sheetOut, () => {
        runOnJS(setMounted)(false);
      });
    }
  }, [visible, mounted, windowHeight]);

  // ─── Styles ───────────────────────────────────────────────────────────────
  const topInset = insets.top;
  const bottomInset = insets.bottom;

  const backdropStyle = useAnimatedStyle(() => ({
    opacity: interpolate(
      translateY.value,
      [0, windowHeight * 0.6],
      [0.55, 0],
      Extrapolation.CLAMP
    ),
  }));

  // Sheet rises with keyboard but never overlaps notch/status bar
  const sheetStyle = useAnimatedStyle(() => {
    const kb = keyboardY.value;
    const maxH = Math.max(
      SHEET_MIN_HEIGHT,
      Math.min(
        windowHeight * 0.88,
        windowHeight - topInset - kb - spacing.sm
      )
    );
    return {
      transform: [{ translateY: translateY.value }],
      marginBottom: kb,
      maxHeight: maxH,
    };
  });

  // ─── Drag handle ──────────────────────────────────────────────────────────
  const panResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: (_, g) => Math.abs(g.dy) > 4 && g.dy > 0,
      onPanResponderMove: (_, g) => {
        if (g.dy > 0) translateY.value = g.dy;
      },
      onPanResponderRelease: (_, g) => {
        const threshold = windowHeightRef.current * 0.22;
        if (g.dy > threshold || g.vy > DISMISS_VELOCITY) {
          dismissingByGesture.current = true;
          Keyboard.dismiss();
          keyboardY.value = 0;
          translateY.value = withSpring(windowHeightRef.current, SPRING.sheetOut, () => {
            runOnJS(setMounted)(false);
            runOnJS(onClose)();
          });
        } else {
          translateY.value = withSpring(0, SPRING.sheetIn);
        }
      },
      onPanResponderTerminate: (_, g) => {
        const threshold = windowHeightRef.current * 0.22;
        if (g.dy < threshold) {
          translateY.value = withSpring(0, SPRING.sheetIn);
        }
      },
    })
  ).current;

  if (!mounted) return null;

  function handleBackdropClose() {
    Keyboard.dismiss();
    onClose();
  }

  return (
    <Modal
      visible={mounted}
      transparent
      animationType="none"
      statusBarTranslucent={false}
      onRequestClose={handleBackdropClose}
    >
      {/* Backdrop */}
      <Animated.View
        style={[StyleSheet.absoluteFill, styles.backdrop, backdropStyle]}
        pointerEvents="box-only"
        onTouchEnd={handleBackdropClose}
      />

      {/* Sheet — top inset reserved; maxHeight shrinks with keyboard */}
      <View
        style={[styles.container, { paddingTop: topInset, paddingBottom: bottomInset }]}
        pointerEvents="box-none"
      >
        <Animated.View style={[styles.sheet, sheetStyle]}>
          <View style={styles.handleArea} {...panResponder.panHandlers}>
            <View style={styles.handle} />
          </View>

          <ScrollView
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
            bounces={false}
            nestedScrollEnabled
          >
            {children}
          </ScrollView>
        </Animated.View>
      </View>
    </Modal>
  );
}

function createStyles(c: ThemeColors) {
  return StyleSheet.create({
  backdrop: {
    backgroundColor: c.black,
  },
  container: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: c.surface,
    borderTopLeftRadius: radius.xl,
    borderTopRightRadius: radius.xl,
    overflow: 'hidden',
  },
  handleArea: {
    alignItems: 'center',
    paddingVertical: spacing.sm + 2,
  },
  handle: {
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: c.border,
  },
});
}

