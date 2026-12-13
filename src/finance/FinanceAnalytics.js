import React, { useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { colors } from '../theme';
import { budgetCategoryTotals } from './budgetCategories';
import { currentBudgetMonth, formatBudgetMonth, shiftBudgetMonth, summarizeBudgetMonths } from './budgetModel';
import { FinanceButton, FinanceError, FinanceGlyph } from './FinanceControls';
import { formatRupiah } from './goalModel';
import { useSharedBudgetPlan } from './useBudgetPlan';
import { useFinanceGoals } from './useFinanceGoals';
import { savingsSnapshot } from './financeWidgetSnapshot';

const spendingColor = '#A14A2C';

function FlowBar({ label, amount, max, tone }) {
  const width = max > 0n ? Number(amount * 1000n / max) / 10 + '%' : '0%';
  return (
    <View style={styles.flowColumn}>
      <Text style={styles.label}>{label}</Text>
      <Text style={styles.amount}>{formatRupiah(amount)}</Text>
      <View style={styles.track} importantForAccessibility="no">
        <View style={[styles.bar, { width, backgroundColor: tone }]} />
      </View>
    </View>
  );
}

function CashFlow({ months, entries }) {
  const history = summarizeBudgetMonths(entries, months);
  const largestFlow = months.reduce((largest, month) => {
    const { received, spent } = history.get(month);
    const largestForMonth = received > spent ? received : spent;
    return largestForMonth > largest ? largestForMonth : largest;
  }, 0n);

  return (
    <View style={styles.card}>
      <Text accessibilityRole="header" style={styles.cardTitle}>Cash flow over six months</Text>
      {months.map((month) => {
        const { received, spent, actualBalance } = history.get(month);
        return (
          <View key={month} style={styles.flowRow}>
            <View style={styles.flowHeading}>
              <Text style={styles.month}>{formatBudgetMonth(month)}</Text>
              <View style={styles.ending}>
                <Text style={styles.label}>Ending balance</Text>
                <Text style={[styles.amount, actualBalance < 0n && styles.deficit]}>{formatRupiah(actualBalance)}</Text>
              </View>
            </View>
            <View style={styles.flowBars}>
              <FlowBar label="Received" amount={received} max={largestFlow} tone={colors.accent} />
              <FlowBar label="Paid" amount={spent} max={largestFlow} tone={spendingColor} />
            </View>
          </View>
        );
      })}
    </View>
  );
}

function CategoryBreakdown({ entries, categories }) {
  return (
    <View style={styles.card}>
      <Text accessibilityRole="header" style={styles.cardTitle}>By category</Text>
      {['income', 'expense'].map((kind) => {
        const title = kind === 'income' ? 'Income' : 'Spending';
        const rows = budgetCategoryTotals(entries, categories, kind);
        return (
          <View key={kind} style={styles.categoryGroup}>
            <View style={[styles.categoryRow, styles.tableHeader]}>
              <Text style={[styles.cell, styles.categoryName]}>{title}</Text>
              <Text style={styles.cell}>Planned</Text>
              <Text style={styles.cell}>Actual</Text>
            </View>
            {rows.length > 0 ? rows.map(({ id, name, planned, actual }) => (
              <View key={id ?? 'uncategorized'} style={styles.categoryRow}>
                <Text style={[styles.cell, styles.categoryName]}>{name}</Text>
                <Text style={styles.cell}>{formatRupiah(planned)}</Text>
                <Text style={styles.cell}>{formatRupiah(actual)}</Text>
              </View>
            )) : <Text style={styles.empty}>No {title.toLowerCase()} entries this month.</Text>}
          </View>
        );
      })}
    </View>
  );
}

function AnalyticsMonth({ month, onMove }) {
  return (
    <View style={styles.monthSelector}>
      <Pressable accessibilityRole="button" accessibilityLabel="Previous finance analytics month"
        style={({ pressed }) => [styles.arrow, pressed && styles.pressed]} onPress={() => onMove(-1)}>
        <View style={styles.flip}><FinanceGlyph name="next" size={17} /></View>
      </Pressable>
      <Text accessibilityLiveRegion="polite" style={[styles.month, styles.selectedMonth]}>{formatBudgetMonth(month)}</Text>
      <Pressable accessibilityRole="button" accessibilityLabel="Next finance analytics month"
        style={({ pressed }) => [styles.arrow, pressed && styles.pressed]} onPress={() => onMove(1)}>
        <FinanceGlyph name="next" size={17} />
      </Pressable>
    </View>
  );
}

export default function FinanceAnalytics() {
  const { entries, loadError, retryLoad, categories, categoryLoadError, retryCategories } = useSharedBudgetPlan();
  const { goals } = useFinanceGoals();
  const [month, setMonth] = useState(currentBudgetMonth);
  const months = useMemo(() => Array.from({ length: 6 }, (_, index) => shiftBudgetMonth(month, -index))
    .filter((value, index) => index === 0 || value !== month)
    .reverse(), [month]);
  const monthlyEntries = useMemo(() => entries?.filter((entry) => entry.month === month), [entries, month]);
  const savings = useMemo(() => goals?.length ? savingsSnapshot(goals) : null, [goals]);

  return (
    <View style={styles.section}>
      <Text accessibilityRole="header" style={styles.heading}>Finance analytics</Text>
      {savings ? (
        <View style={styles.card}>
          <View style={styles.savingsRow}>
            <View style={styles.savingsIcon}><FinanceGlyph name="bank" size={19} /></View>
            <View style={styles.savingsCopy}>
              <Text accessibilityRole="header" style={styles.cardTitle}>Savings goals</Text>
              <Text style={styles.label}>{savings.ready} of {savings.goals} funded</Text>
            </View>
            <View style={styles.ending}>
              <Text style={styles.label}>Total saved</Text>
              <Text style={styles.amount}>{savings.saved}</Text>
            </View>
          </View>
        </View>
      ) : null}
      {entries?.length ? (
        <>
          <AnalyticsMonth month={month} onMove={(delta) => setMonth((value) => shiftBudgetMonth(value, delta))} />
          <CashFlow entries={entries} months={months} />
          {categories ? <CategoryBreakdown entries={monthlyEntries} categories={categories} /> : (
            <View style={styles.card}>
              {categoryLoadError ? (
                <>
                  <FinanceError message="Couldn’t load the category breakdown." />
                  <FinanceButton title="Retry categories" tone="secondary" onPress={retryCategories} />
                </>
              ) : <Text style={styles.label}>Loading categories…</Text>}
            </View>
          )}
        </>
      ) : (
        <View style={styles.card}>
          {loadError ? (
            <>
              <FinanceError message="Couldn’t load finance analytics." />
              <FinanceButton title="Retry finance analytics" tone="secondary" onPress={retryLoad} />
            </>
          ) : <Text style={styles.label}>
            {entries ? 'Add income or spending in MyFinance to see your cash flow and category totals.' : 'Loading finance analytics…'}
          </Text>}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  section: { marginTop: 22, gap: 10 },
  heading: { color: colors.ink, fontSize: 21, fontWeight: '800' },
  card: { backgroundColor: colors.surface, borderRadius: 17, borderWidth: 1, borderColor: colors.border, padding: 13, gap: 10 },
  cardTitle: { color: colors.ink, fontSize: 16, fontWeight: '800' },
  monthSelector: { flexDirection: 'row', alignItems: 'center', borderRadius: 13, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border },
  arrow: { width: 44, height: 44, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  pressed: { backgroundColor: colors.accentSoft },
  flip: { transform: [{ rotate: '180deg' }] },
  selectedMonth: { flex: 1, textAlign: 'center' },
  flowRow: { gap: 8, backgroundColor: colors.raised, borderRadius: 12, padding: 10 },
  flowHeading: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  month: { flexShrink: 1, fontSize: 14, fontWeight: '800', color: colors.ink },
  ending: { alignItems: 'flex-end', flexShrink: 1 },
  flowBars: { flexDirection: 'row', gap: 12 },
  flowColumn: { flex: 1, gap: 3 },
  label: { fontSize: 12, color: colors.muted, fontWeight: '600' },
  amount: { color: colors.ink, fontSize: 13, fontWeight: '800', fontVariant: ['tabular-nums'] },
  deficit: { color: spendingColor },
  track: { height: 5, borderRadius: 4, overflow: 'hidden', backgroundColor: colors.divider },
  bar: { height: '100%', borderRadius: 4 },
  categoryGroup: { borderWidth: 1, borderColor: colors.border, borderRadius: 11, overflow: 'hidden' },
  categoryRow: { flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 8, paddingVertical: 8, borderTopWidth: StyleSheet.hairlineWidth, borderColor: colors.divider },
  tableHeader: { borderTopWidth: 0, backgroundColor: colors.raised },
  cell: { flex: 1, textAlign: 'right', color: colors.ink, fontSize: 12, fontWeight: '600', fontVariant: ['tabular-nums'] },
  categoryName: { textAlign: 'left', fontWeight: '700' },
  empty: { padding: 9, color: colors.muted, fontSize: 12 },
  savingsRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  savingsIcon: { width: 36, height: 36, borderRadius: 11, backgroundColor: colors.accentSoft, alignItems: 'center', justifyContent: 'center' },
  savingsCopy: { flex: 1, gap: 4 },
});
