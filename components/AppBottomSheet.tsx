import React, { useEffect, useRef, useState } from 'react';
import {
  Dimensions,
  Keyboard,
  KeyboardEvent,
  Modal,
  PanResponder,
  Platform,
  ScrollView,
  StyleSheet,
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
import { colors, radius, spacing } from '@/constants/theme';
import { SPRING } from '@/constants/animation';

const { height: SCREEN_HEIGHT } = Dimensions.get('window');
const DISMISS_THRESHOLD = SCREEN_HEIGHT * 0.22;
const DISMISS_VELOCITY = 0.9;

type Props = {
  visible: boolean;
  onClose: () => void;
  children: React.ReactNode;
};

export function AppBottomSheet({ visible, onClose, children }: Props) {
  const [mounted, setMounted] = useState(false);
  const translateY = useSharedValue(SCREEN_HEIGHT);
  const keyboardY = useSharedValue(0);
  const dismissingByGesture = useRef(false);

  // ─── Keyboard tracking ────────────────────────────────────────────────────
  // Uses Keyboard events (JS bridge) — works in Expo Go without native config.
  // iOS:     keyboardWillShow fires at animation START → animate in sync.
  // Android: keyboardDidShow fires after animation → jump immediately.
  useEffect(() => {
    function onShow(e: KeyboardEvent) {
      if (Platform.OS === 'ios') {
        keyboardY.value = withTiming(e.endCoordinates.height, {
          duration: e.duration ?? 250,
        });
      } else {
        keyboardY.value = e.endCoordinates.height;
      }
    }

    function onHide(e: KeyboardEvent) {
      if (Platform.OS === 'ios') {
        keyboardY.value = withTiming(0, { duration: e.duration ?? 250 });
      } else {
        keyboardY.value = 0;
      }
    }

    const showSub = Keyboard.addListener(
      Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow',
      onShow
    );
    const hideSub = Keyboard.addListener(
      Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide',
      onHide
    );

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
      translateY.value = withSpring(SCREEN_HEIGHT, SPRING.sheetOut, () => {
        runOnJS(setMounted)(false);
      });
    }
  }, [visible, mounted]);

  // ─── Styles ───────────────────────────────────────────────────────────────
  const backdropStyle = useAnimatedStyle(() => ({
    opacity: interpolate(
      translateY.value,
      [0, SCREEN_HEIGHT * 0.6],
      [0.55, 0],
      Extrapolation.CLAMP
    ),
  }));

  // Sheet slides up/down + rises above the keyboard
  const sheetStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: translateY.value }],
    marginBottom: keyboardY.value,
  }));

  // ─── Drag handle ──────────────────────────────────────────────────────────
  const panResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: (_, g) => Math.abs(g.dy) > 4 && g.dy > 0,
      onPanResponderMove: (_, g) => {
        if (g.dy > 0) translateY.value = g.dy;
      },
      onPanResponderRelease: (_, g) => {
        if (g.dy > DISMISS_THRESHOLD || g.vy > DISMISS_VELOCITY) {
          dismissingByGesture.current = true;
          Keyboard.dismiss();
          keyboardY.value = 0;
          translateY.value = withSpring(SCREEN_HEIGHT, SPRING.sheetOut, () => {
            runOnJS(setMounted)(false);
            runOnJS(onClose)();
          });
        } else {
          translateY.value = withSpring(0, SPRING.sheetIn);
        }
      },
      onPanResponderTerminate: (_, g) => {
        if (g.dy < DISMISS_THRESHOLD) {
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
      statusBarTranslucent
      onRequestClose={handleBackdropClose}
    >
      {/* Backdrop */}
      <Animated.View
        style={[StyleSheet.absoluteFill, styles.backdrop, backdropStyle]}
        pointerEvents="box-only"
        onTouchEnd={handleBackdropClose}
      />

      {/* Sheet — pushed up by keyboard via marginBottom */}
      <View style={styles.container} pointerEvents="box-none">
        <Animated.View style={[styles.sheet, sheetStyle]}>
          <View style={styles.handleArea} {...panResponder.panHandlers}>
            <View style={styles.handle} />
          </View>

          <ScrollView
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
            bounces={false}
          >
            {children}
          </ScrollView>
        </Animated.View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    backgroundColor: '#000',
  },
  container: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: colors.surface,
    borderTopLeftRadius: radius.xl,
    borderTopRightRadius: radius.xl,
    maxHeight: SCREEN_HEIGHT * 0.88,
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
    backgroundColor: colors.border,
  },
});
