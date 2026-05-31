import React, { memo, useCallback, useMemo, useState } from 'react';
import {
  type LayoutChangeEvent,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { LineChart } from 'react-native-gifted-charts';

import { colors, font, radius, spacing } from '@/constants/theme';
import { pointDelta } from '@/services/wealth/series';
import type { WealthPoint } from '@/types/wealth';
import { formatCurrency, formatFullDate } from '@/utils/format';

const CHART_HEIGHT = 200;
const DATA_CHANGE_ANIM_MS = 280;
const POINTER_LABEL_WIDTH = 168;
const POINTER_LABEL_HEIGHT = 76;

type Props = {
  points: WealthPoint[];
  color?: string;
};

type PointerLabelProps = {
  point: WealthPoint;
  delta: number | null;
};

const WealthPointerLabel = memo(function WealthPointerLabel({
  point,
  delta,
}: PointerLabelProps) {
  return (
    <View style={styles.pointerLabel}>
      <Text style={styles.pointerDate} numberOfLines={1}>
        {formatFullDate(point.date)}
      </Text>
      <Text style={styles.pointerValue}>{formatCurrency(point.value)}</Text>
      {delta != null && (
        <Text
          style={[
            styles.pointerDelta,
            { color: delta >= 0 ? colors.income : colors.expense },
          ]}
          numberOfLines={1}
        >
          {delta >= 0 ? '+' : ''}
          {formatCurrency(delta)}
        </Text>
      )}
    </View>
  );
});

function WealthLineChartInner({ points, color = colors.primary }: Props) {
  const [plotWidth, setPlotWidth] = useState(0);

  const onChartLayout = useCallback((event: LayoutChangeEvent) => {
    const nextWidth = Math.floor(event.nativeEvent.layout.width);
    if (nextWidth > 0) {
      setPlotWidth((prev) => (prev === nextWidth ? prev : nextWidth));
    }
  }, []);

  const chartData = useMemo(
    () =>
      points.map((p) => ({
        value: Math.max(0, p.value),
        label: '',
      })),
    [points]
  );

  const { minVal, maxVal, padding } = useMemo(() => {
    const values = points.map((p) => p.value);
    const min = Math.min(...values, 0);
    const max = Math.max(...values, 1);
    const pad = (max - min) * 0.08 || max * 0.05 || 1;
    return { minVal: min, maxVal: max, padding: pad };
  }, [points]);

  const renderPointerLabel = useCallback(
    (_items: unknown, _secondary: unknown, index: number) => {
      const point = points[index];
      if (!point) return null;
      const delta = index > 0 ? pointDelta(points, index) : null;
      return <WealthPointerLabel point={point} delta={delta} />;
    },
    [points]
  );

  const pointerConfig = useMemo(
    () => ({
      pointerStripColor: colors.border,
      pointerStripWidth: 1,
      pointerStripUptoDataPoint: true,
      pointerColor: color,
      radius: 5,
      activatePointersOnLongPress: false,
      activatePointersInstantlyOnTouch: true,
      persistPointer: true,
      resetPointerIndexOnRelease: false,
      autoAdjustPointerLabelPosition: true,
      pointerLabelWidth: POINTER_LABEL_WIDTH,
      pointerLabelHeight: POINTER_LABEL_HEIGHT,
      shiftPointerLabelY: -10,
      pointerLabelComponent: renderPointerLabel,
      initialPointerIndex: Math.max(0, points.length - 1),
      initialPointerAppearDelay: 0,
    }),
    [color, points.length, renderPointerLabel]
  );

  if (points.length < 2) {
    return (
      <View style={styles.empty}>
        <Text style={styles.emptyText}>
          Histórico insuficiente para o gráfico. Continue registrando movimentações.
        </Text>
      </View>
    );
  }

  return (
    <View style={styles.wrap} onLayout={onChartLayout}>
      {plotWidth > 0 ? (
        <LineChart
          data={chartData}
          parentWidth={plotWidth}
          adjustToWidth
          height={CHART_HEIGHT}
          curved
          isAnimated={false}
          animateOnDataChange
          onDataChangeAnimationDuration={DATA_CHANGE_ANIM_MS}
          color={color}
          thickness={2}
          hideDataPoints
          startFillColor={color}
          endFillColor={color}
          startOpacity={0.14}
          endOpacity={0.02}
          areaChart
          yAxisColor={colors.border}
          xAxisColor={colors.border}
          yAxisTextStyle={styles.axis}
          hideRules
          noOfSections={4}
          maxValue={maxVal + padding}
          yAxisOffset={Math.max(0, minVal - padding)}
          backgroundColor={colors.card}
          initialSpacing={8}
          endSpacing={8}
          pointerConfig={pointerConfig}
        />
      ) : null}
    </View>
  );
}

export const WealthLineChart = memo(WealthLineChartInner);

const styles = StyleSheet.create({
  wrap: {
    width: '100%',
    overflow: 'hidden',
    paddingTop: POINTER_LABEL_HEIGHT + spacing.xs,
    minHeight: CHART_HEIGHT + POINTER_LABEL_HEIGHT,
  },
  pointerLabel: {
    width: POINTER_LABEL_WIDTH,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderRadius: radius.md,
    backgroundColor: colors.surface,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
    gap: 2,
    alignItems: 'center',
  },
  pointerDate: {
    color: colors.textMuted,
    fontSize: font.sm,
    textAlign: 'center',
  },
  pointerValue: {
    color: colors.text,
    fontSize: font.md,
    fontWeight: '700',
    textAlign: 'center',
  },
  pointerDelta: {
    fontSize: font.sm,
    fontWeight: '500',
    textAlign: 'center',
  },
  axis: {
    color: colors.textSubtle,
    fontSize: 10,
  },
  empty: {
    minHeight: CHART_HEIGHT,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.lg,
    borderRadius: radius.lg,
    backgroundColor: colors.card,
  },
  emptyText: {
    color: colors.textMuted,
    fontSize: font.md,
    textAlign: 'center',
    lineHeight: 22,
  },
});
