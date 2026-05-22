import React from 'react';
import { StyleSheet, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';

import { glassScreenBackdrop } from '@/constants/glass';

/**
 * Low-contrast backdrop so glass cards have something to read against.
 * Keeps the existing palette — no saturated blobs.
 */
export function ScreenDepthBackground() {
  const { gradient, blobPrimary, blobSecondary } = glassScreenBackdrop;

  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      <LinearGradient
        colors={[...gradient]}
        locations={[0, 0.45, 1]}
        style={StyleSheet.absoluteFill}
      />
      <View style={[styles.blob, styles.blobPrimary, { backgroundColor: blobPrimary }]} />
      <View style={[styles.blob, styles.blobSecondary, { backgroundColor: blobSecondary }]} />
    </View>
  );
}

const styles = StyleSheet.create({
  blob: {
    position: 'absolute',
    borderRadius: 999,
  },
  blobPrimary: {
    width: 280,
    height: 280,
    top: -80,
    right: -100,
    opacity: 1,
  },
  blobSecondary: {
    width: 220,
    height: 220,
    bottom: 120,
    left: -90,
    opacity: 1,
  },
});
