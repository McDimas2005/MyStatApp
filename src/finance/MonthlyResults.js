import React, { useRef, useState } from 'react';
import { Animated, Easing, PanResponder, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { colors } from '../theme';
import useReducedMotion from '../hooks/useReducedMotion';
import { FinanceGlyph } from './FinanceControls';
import { currentBudgetMonth, formatBudgetMonth, shiftBudgetMonth, summarizeBudgetMonths } from './budgetModel';
import { formatRupiah } from './goalModel';
import { useSharedBudgetPlan } from './useBudgetPlan';

function Cell({ value }) {
  return <Text style={[styles.cell, styles.amount]}>{value}</Text>;
}

export default function MonthlyResults() {
  const { entries, loadError } = useSharedBudgetPlan();
  const [month, setMonth] = useState(currentBudgetMonth);
  const reduceMotion = useReducedMotion();
  const offset = useRef(new Animated.Value(0)).current;
  const inFlight = useRef(false);
  const pointerStart = useRef(null);

  function slide(delta) {
    if (inFlight.current) return;
    if (!delta || reduceMotion) {
      offset.setValue(0);
      if (delta) setMonth((value) => shiftBudgetMonth(value, delta));
      return;
    }
    inFlight.current = true;
    Animated.timing(offset, {
      toValue: -delta * 52, duration: 130, easing: Easing.out(Easing.quad),
      useNativeDriver: Platform.OS !== 'web',
    }).start(({ finished }) => {
      if (finished) setMonth((value) => shiftBudgetMonth(value, delta));
      offset.setValue(0);
      inFlight.current = false;
    });
  }

  function drag(dx) {
    if (!reduceMotion && !inFlight.current) offset.setValue(Math.max(-52, Math.min(52, dx * 0.5)));
  }

  function release(dx) {
    slide(Math.abs(dx) < 40 ? 0 : dx < 0 ? 1 : -1);
  }

  const gestures = Platform.OS === 'web' ? {
    onPointerDown(event) {
      if (event.button !== 0) return;
      pointerStart.current = { id: event.pointerId, x: event.clientX, y: event.clientY };
      event.currentTarget.setPointerCapture(event.pointerId);
    },
    onPointerMove(event) {
      const start = pointerStart.current;
      if (start?.id !== event.pointerId) return;
      const dx = event.clientX - start.x;
      if (Math.abs(dx) > Math.abs(event.clientY - start.y) * 1.4) drag(dx);
    },
    onPointerUp(event) {
      const start = pointerStart.current;
      if (start?.id !== event.pointerId) return;
      pointerStart.current = null;
      const dx = event.clientX - start.x;
      release(Math.abs(dx) > Math.abs(event.clientY - start.y) * 1.4 ? dx : 0);
    },
    onPointerCancel() {
      pointerStart.current = null;
      slide(0);
    },
  } : PanResponder.create({
    onMoveShouldSetPanResponder: (_, { dx, dy }) => Math.abs(dx) > 12 && Math.abs(dx) > Math.abs(dy) * 1.4,
    onPanResponderMove: (_, { dx }) => drag(dx),
    onPanResponderRelease: (_, { dx }) => release(dx),
    onPanResponderTerminate: () => slide(0),
  }).panHandlers;

  const totals = summarizeBudgetMonths(entries ?? [], [month]).get(month);
  const rows = [
    ['Carried over', totals.openingBalance, totals.openingBalance],
    ['Income', totals.income, totals.received],
    ['Spending', totals.expenses, totals.spent],
    ['Balance', totals.plannedBalance, totals.actualBalance],
  ];

  return (
    <View style={styles.card}>
      <View style={styles.titleRow}>
        <View style={styles.icon}><FinanceGlyph name="budget" size={18} /></View>
        <Text accessibilityRole="header" style={styles.title}>Monthly results</Text>
      </View>
      <View style={styles.monthRow}>
        <Pressable accessibilityRole="button" accessibilityLabel="Previous results month" onPress={() => slide(-1)} style={styles.tap}>
          <View style={styles.flip}><FinanceGlyph name="next" size={17} /></View>
        </Pressable>
        <Text accessibilityLiveRegion="polite" style={styles.month}>{formatBudgetMonth(month)}</Text>
        <Pressable accessibilityRole="button" accessibilityLabel="Next results month" onPress={() => slide(1)} style={styles.tap}>
          <FinanceGlyph name="next" size={17} />
        </Pressable>
      </View>
      {entries ? (
        <View style={styles.table} {...gestures}>
          <Animated.View style={{ transform: [{ translateX: offset }] }}>
            <View style={[styles.row, styles.tableHeader]}>
              <Text style={styles.cell}>Summary</Text><Cell value="Planned" /><Cell value="Actual" />
            </View>
            {rows.map(([name, planned, actual]) => (
              <View key={name} style={[styles.row, name === 'Balance' && styles.balance]}>
                <Text style={styles.cell}>{name}</Text>
                <Cell value={formatRupiah(planned)} /><Cell value={formatRupiah(actual)} />
              </View>
            ))}
          </Animated.View>
        </View>
      ) : <Text style={styles.message}>{loadError ? 'Couldn’t load budget results.' : 'Loading budget results…'}</Text>}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { marginTop: 12, padding: 12, backgroundColor: colors.surface, borderRadius: 18, borderWidth: 1, borderColor: colors.border, gap: 8 },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  title: { color: colors.ink, fontWeight: '800', fontSize: 17 },
  icon: { width: 32, height: 32, borderRadius: 10, backgroundColor: colors.accentSoft, alignItems: 'center', justifyContent: 'center' },
  monthRow: { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.raised, borderRadius: 12 },
  month: { flex: 1, textAlign: 'center', color: colors.ink, fontWeight: '700' },
  tap: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  flip: { transform: [{ rotate: '180deg' }] },
  table: { overflow: 'hidden', borderWidth: 1, borderColor: colors.border, borderRadius: 12, ...Platform.select({ web: { touchAction: 'pan-y', userSelect: 'none' } }) },
  row: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 9, paddingVertical: 8, borderTopWidth: StyleSheet.hairlineWidth, borderColor: colors.divider, gap: 4 },
  tableHeader: { borderTopWidth: 0, backgroundColor: colors.raised },
  balance: { backgroundColor: colors.accentSoft },
  cell: { color: colors.ink, flex: 0.75, fontSize: 12, fontWeight: '600' },
  amount: { flex: 1, textAlign: 'right', fontVariant: ['tabular-nums'] },
  message: { color: colors.muted, fontSize: 13, padding: 6 },
});
