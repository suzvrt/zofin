import React, { useCallback, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { CameraView, useCameraPermissions, type BarcodeScanningResult } from 'expo-camera';
import { MaterialIcons } from '@expo/vector-icons';

import type { ThemeColors } from '@/constants/theme';
import { font, radius, spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/useTheme';
import { useThemedStyles } from '@/utils/themed-styles';

type Props = {
  onScan: (data: string) => void;
  disabled?: boolean;
};

export function QrScannerView({onScan, disabled }: Props) {
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);


  const [permission, requestPermission] = useCameraPermissions();
  const lastScanRef = useRef<string | null>(null);
  const [torch, setTorch] = useState(false);

  const handleBarcode = useCallback(
    (result: BarcodeScanningResult) => {
      if (disabled) return;
      const data = result.data?.trim();
      if (!data || data === lastScanRef.current) return;
      lastScanRef.current = data;
      onScan(data);
    },
    [disabled, onScan]
  );

  if (!permission) {
    return (
      <View style={styles.center}>
        <Text style={styles.message}>Preparando câmera…</Text>
      </View>
    );
  }

  if (!permission.granted) {
    return (
      <View style={styles.center}>
        <MaterialIcons name="qr-code-scanner" size={48} color={colors.textMuted} />
        <Text style={styles.title}>Permissão da câmera</Text>
        <Text style={styles.message}>
          Precisamos da câmera para ler QR Codes de notas fiscais e PIX.
        </Text>
        <Text style={styles.link} onPress={() => void requestPermission()}>
          Permitir acesso
        </Text>
      </View>
    );
  }

  return (
    <View style={styles.root}>
      <CameraView
        style={StyleSheet.absoluteFill}
        facing="back"
        enableTorch={torch}
        barcodeScannerSettings={{ barcodeTypes: ['qr'] }}
        onBarcodeScanned={disabled ? undefined : handleBarcode}
      />
      <View style={styles.overlay}>
        <View style={styles.frame} />
        <Text style={styles.hint}>Aponte para o QR Code da NFC-e ou PIX</Text>
      </View>
      <Pressable
        style={styles.toolbar}
        onPress={() => setTorch((v) => !v)}
        accessibilityRole="button"
        accessibilityLabel={torch ? 'Desligar lanterna' : 'Ligar lanterna'}
      >
        <MaterialIcons
          name={torch ? 'flash-on' : 'flash-off'}
          size={24}
          color={colors.text}
        />
      </Pressable>
    </View>
  );
}

const FRAME_SIZE = 240;

function createStyles(c: ThemeColors) {
  return StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: c.black,
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.lg,
    gap: spacing.md,
    backgroundColor: c.background,
  },
  title: {
    color: c.text,
    fontSize: font.lg,
    fontWeight: '600',
    textAlign: 'center',
  },
  message: {
    color: c.textMuted,
    fontSize: font.sm,
    textAlign: 'center',
  },
  link: {
    color: c.primary,
    fontSize: font.md,
    fontWeight: '600',
    marginTop: spacing.sm,
  },
  overlay: {
    ...StyleSheet.absoluteFillObject,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: c.overlaySoft,
  },
  frame: {
    width: FRAME_SIZE,
    height: FRAME_SIZE,
    borderWidth: 2,
    borderColor: c.primary,
    borderRadius: radius.md,
    backgroundColor: 'transparent',
  },
  hint: {
    marginTop: spacing.lg,
    color: c.text,
    fontSize: font.sm,
    textAlign: 'center',
    paddingHorizontal: spacing.lg,
  },
  toolbar: {
    position: 'absolute',
    bottom: spacing.xl,
    right: spacing.lg,
    padding: spacing.sm,
    borderRadius: radius.xl,
    backgroundColor: c.overlayScanner,
  },
});
}


