import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { colors } from '../theme';
import { formatNumber } from '../utils/numberFormat';

export default function ScoreSummary({ title, totalScore, averageScore, compactNumbers }) {
  const metrics = [
    { label: 'Total Score', value: totalScore },
    { label: 'Average Score', value: averageScore },
  ];

  return (
    <View style={styles.card}>
      <View pointerEvents="none" style={styles.outerRing} />
      <View pointerEvents="none" style={styles.innerRing} />
      <View style={styles.heading}>
        <View style={styles.mark} />
        <Text accessibilityRole="header" style={styles.title}>{title}</Text>
      </View>
      <View style={styles.metrics}>
        {metrics.map(({ label, value }, index) => (
          <View key={label} style={[styles.metric, index === 1 && styles.secondMetric]}>
            <Text style={styles.value}>
              {formatNumber(value, { compact: compactNumbers })}
            </Text>
            <Text style={styles.label}>{label}</Text>
          </View>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: 26,
    padding: 18,
    backgroundColor: colors.navy,
    overflow: 'hidden',
  },
  outerRing: {
    position: 'absolute',
    right: -38,
    top: -80,
    width: 200,
    height: 200,
    borderRadius: 100,
    borderWidth: 1,
    borderColor: 'rgba(179, 238, 225, 0.18)',
  },
  innerRing: {
    position: 'absolute',
    right: -14,
    top: -56,
    width: 152,
    height: 152,
    borderRadius: 76,
    borderWidth: 1,
    borderColor: 'rgba(179, 238, 225, 0.14)',
    backgroundColor: 'rgba(179, 238, 225, 0.06)',
  },
  heading: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  mark: { height: 7, width: 7, borderRadius: 4, backgroundColor: colors.mint },
  title: { flex: 1, color: colors.mint, fontSize: 14, fontWeight: '700' },
  metrics: { flexDirection: 'row', marginTop: 18 },
  metric: { flex: 1, paddingRight: 10 },
  secondMetric: {
    borderLeftWidth: 1,
    borderLeftColor: 'rgba(179, 238, 225, 0.26)',
    paddingLeft: 14,
    paddingRight: 0,
  },
  value: {
    color: colors.surface,
    fontSize: 34,
    fontWeight: '800',
    letterSpacing: -0.8,
    fontVariant: ['tabular-nums'],
  },
  label: { color: colors.onDarkMuted, marginTop: 3, fontSize: 13, fontWeight: '600' },
});
