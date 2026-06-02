import React, { useEffect } from 'react';
import {
  Modal,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { MaterialIcons } from '@expo/vector-icons';

import { Button } from '@/components/Button';
import { SPRING, TIMING } from '@/constants/animation';
import type { ThemeColors } from '@/constants/theme';
import { font, radius, spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/useTheme';
import { useThemedStyles } from '@/utils/themed-styles';

export type ConfirmDialogIcon = 'danger' | 'success' | 'error' | 'info' | 'import';

export type AppConfirmDialogProps = {
  visible: boolean;
  title: string;
  message: string;
  icon?: ConfirmDialogIcon;
  confirmLabel?: string;
  cancelLabel?: string;
  /** Botão principal destrutivo (excluir). */
  destructive?: boolean;
  /** Apenas um botão de fechar (feedback ou erro). */
  alertMode?: boolean;
  onConfirm?: () => void;
  onCancel: () => void;
};

function getIconConfig(
  colors: ThemeColors
): Record<
  ConfirmDialogIcon,
  { name: keyof typeof MaterialIcons.glyphMap; color: string; bg: string }
> {
  return {
    danger: {
      name: 'delete-outline',
      color: colors.expense,
      bg: `${colors.expense}22`,
    },
    success: {
      name: 'check-circle-outline',
      color: colors.income,
      bg: `${colors.income}22`,
    },
    error: {
      name: 'error-outline',
      color: colors.expense,
      bg: `${colors.expense}22`,
    },
    info: {
      name: 'info-outline',
      color: colors.primary,
      bg: `${colors.primary}22`,
    },
    import: {
      name: 'upload-file',
      color: colors.primary,
      bg: `${colors.primary}22`,
    },
  };
}

export function AppConfirmDialog({
  visible,
  title,
  message,
  icon = 'danger',
  confirmLabel = 'Confirmar',
  cancelLabel = 'Cancelar',
  destructive = false,
  alertMode = false,
  onConfirm,
  onCancel,
}: AppConfirmDialogProps) {
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);
  const backdropOpacity = useSharedValue(0);
  const cardScale = useSharedValue(0.92);
  const cardOpacity = useSharedValue(0);

  useEffect(() => {
    if (visible) {
      backdropOpacity.value = withTiming(1, TIMING.overlay);
      cardScale.value = withSpring(1, SPRING.snappy);
      cardOpacity.value = withTiming(1, TIMING.fast);
    } else {
      backdropOpacity.value = withTiming(0, TIMING.fast);
      cardScale.value = withTiming(0.96, TIMING.fast);
      cardOpacity.value = withTiming(0, TIMING.fast);
    }
  }, [visible, backdropOpacity, cardScale, cardOpacity]);

  const backdropStyle = useAnimatedStyle(() => ({
    opacity: backdropOpacity.value,
  }));

  const cardStyle = useAnimatedStyle(() => ({
    opacity: cardOpacity.value,
    transform: [{ scale: cardScale.value }],
  }));

  const iconCfg = getIconConfig(colors)[icon];

  if (!visible) return null;

  return (
    <Modal
      visible
      transparent
      animationType="none"
      statusBarTranslucent
      onRequestClose={onCancel}
    >
      <View style={styles.root}>
        <Animated.View style={[styles.backdrop, backdropStyle]}>
          <Pressable
            style={StyleSheet.absoluteFill}
            onPress={onCancel}
            accessibilityRole="button"
            accessibilityLabel="Fechar"
          />
        </Animated.View>

        <Animated.View style={[styles.card, cardStyle]} accessibilityViewIsModal>
          <View style={[styles.iconWrap, { backgroundColor: iconCfg.bg }]}>
            <MaterialIcons name={iconCfg.name} size={28} color={iconCfg.color} />
          </View>

          <Text style={styles.title}>{title}</Text>
          <Text style={styles.message}>{message}</Text>

          {alertMode ? (
            <View style={styles.alertActions}>
              <Button
                label={confirmLabel}
                onPress={onCancel}
                variant={icon === 'error' ? 'danger' : 'primary'}
                style={styles.alertBtn}
              />
            </View>
          ) : (
            <View style={styles.actions}>
              <Button
                label={cancelLabel ?? 'Cancelar'}
                onPress={onCancel}
                variant="ghost"
                style={styles.actionBtn}
              />
              <Button
                label={confirmLabel ?? 'Confirmar'}
                onPress={onConfirm ?? onCancel}
                variant={destructive ? 'danger' : 'primary'}
                style={styles.actionBtn}
              />
            </View>
          )}
        </Animated.View>
      </View>
    </Modal>
  );
}

function createStyles(c: ThemeColors) {
  return StyleSheet.create({
  root: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: spacing.lg,
  },
  backdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: c.overlay,
  },
  card: {
    width: '100%',
    maxWidth: 340,
    backgroundColor: c.surface,
    borderRadius: radius.xl,
    borderWidth: 1,
    borderColor: c.border,
    padding: spacing.lg,
    gap: spacing.md,
    alignItems: 'stretch',
    overflow: 'hidden',
    zIndex: 1,
  },
  iconWrap: {
    width: 52,
    height: 52,
    borderRadius: 26,
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'center',
  },
  title: {
    color: c.text,
    fontSize: font.xl,
    fontWeight: '700',
    textAlign: 'center',
  },
  message: {
    color: c.textMuted,
    fontSize: font.md,
    lineHeight: 22,
    textAlign: 'center',
  },
  actions: {
    flexDirection: 'row',
    alignItems: 'stretch',
    gap: spacing.sm,
    marginTop: spacing.xs,
    width: '100%',
  },
  actionBtn: {
    flex: 1,
    minWidth: 0,
  },
  alertActions: {
    marginTop: spacing.xs,
    alignSelf: 'stretch',
  },
  alertBtn: {
    alignSelf: 'stretch',
  },
});
}

