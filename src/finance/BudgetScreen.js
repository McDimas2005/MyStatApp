import React, { useRef, useState } from 'react';
import {
  ActivityIndicator, Alert, KeyboardAvoidingView, Modal, Platform,
  Pressable, ScrollView, StyleSheet, Text, View,
} from 'react-native';
import { colors } from '../theme';
import useReducedMotion from '../hooks/useReducedMotion';
import { FinanceButton, FinanceError, FinanceField, FinanceGlyph } from './FinanceControls';
import { currentBudgetMonth, formatBudgetMonth, shiftBudgetMonth, summarizeBudgetMonths } from './budgetModel';
import { findBudgetCategory } from './budgetCategories';
import { formatRupiah } from './goalModel';
import { useSharedBudgetPlan } from './useBudgetPlan';

const warning = '#9B3D22';

function Total({ label, amount, onDark = false, emphasis = false }) {
  const negative = amount < 0;
  return (
    <View style={styles.total}>
      <Text style={[styles.totalLabel, onDark && styles.heroLabel]}>{label}</Text>
      <Text style={[
        styles.totalAmount,
        onDark && styles.heroText,
        emphasis && styles.balanceAmount,
        negative && (onDark ? styles.heroDeficit : styles.deficit),
      ]}>
        {negative ? '−' + formatRupiah(-amount) : formatRupiah(amount)}
      </Text>
    </View>
  );
}

function BudgetSummary({ totals }) {
  return (
    <>
      <View style={styles.hero}>
        <View pointerEvents="none" style={styles.orbit} />
        <View style={styles.heroTop}>
          <Total label="Projected balance" amount={totals.plannedBalance} onDark emphasis />
          <View style={styles.heroIcon}>
            <FinanceGlyph name="budget" size={24} color={colors.mint} />
          </View>
        </View>
        <View style={styles.heroSplit}>
          <Total label="Planned income" amount={totals.income} onDark />
          <Total label="Planned spending" amount={totals.expenses} onDark />
        </View>
      </View>
      <View style={styles.actualCard}>
        <View style={styles.actualTop}>
          <Total label="Actual balance" amount={totals.actualBalance} emphasis />
          <Total label="Carried over" amount={totals.openingBalance} />
        </View>
        <View style={styles.actualSplit}>
          <Total label="Received" amount={totals.received} />
          <Total label="Paid" amount={totals.spent} />
        </View>
      </View>
    </>
  );
}

function MonthControl({ month, onChange, onCategories }) {
  return (
    <View style={styles.monthControl}>
      <View style={styles.headingRow}>
        <Text accessibilityRole="header" style={styles.heading}>Monthly budget</Text>
        <FinanceButton title="Categories" icon="tag" tone="secondary" onPress={onCategories} />
      </View>
      <View style={styles.monthPill}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Previous month"
          onPress={() => onChange(-1)}
          style={({ pressed }) => [styles.arrow, pressed && styles.pressed]}
        >
          <View style={styles.reversed}><FinanceGlyph name="next" size={18} /></View>
        </Pressable>
        <Text accessibilityLiveRegion="polite" style={styles.monthLabel}>{formatBudgetMonth(month)}</Text>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Next month"
          onPress={() => onChange(1)}
          style={({ pressed }) => [styles.arrow, pressed && styles.pressed]}
        >
          <FinanceGlyph name="next" size={18} />
        </Pressable>
      </View>
    </View>
  );
}

function BudgetGroup({ kind, entries, categories, busy, onEdit, onToggle }) {
  const isIncome = kind === 'income';
  return (
    <View style={styles.group}>
      <Text accessibilityRole="header" style={styles.groupTitle}>{isIncome ? 'Income' : 'Spending'}</Text>
      {!entries.length ? (
        <View style={styles.empty}>
          <Text style={styles.emptyText}>
            {isIncome ? 'No income planned for this month.' : 'No spending planned for this month.'}
          </Text>
        </View>
      ) : entries.map((entry) => {
        const category = categories ? findBudgetCategory(categories, entry)?.name ?? 'Uncategorized' : null;
        const status = isIncome ? (entry.settled ? 'Received' : 'Expected') : (entry.settled ? 'Paid' : 'Unpaid');
        const target = isIncome ? (entry.settled ? 'expected' : 'received') : (entry.settled ? 'unpaid' : 'paid');
        return (
          <View key={entry.id} style={styles.entry}>
            <Pressable
              accessibilityRole="checkbox"
              accessibilityState={{ checked: entry.settled, disabled: busy }}
              accessibilityLabel={'Mark ' + entry.name + ' as ' + target}
              onPress={() => onToggle(entry.id)}
              disabled={busy}
              style={({ pressed }) => [styles.entryToggle, pressed && styles.pressed]}
            >
              <View style={[styles.check, entry.settled && styles.checked]}>
                {entry.settled ? <FinanceGlyph name="check" size={15} color={colors.surface} /> : null}
              </View>
              <View style={styles.entryCopy}>
                <Text style={styles.entryName}>{entry.name}</Text>
                <Text style={[styles.entryStatus, entry.settled && styles.settled]}>{category ? category + ' · ' + status : status}</Text>
              </View>
            </Pressable>
            <Text style={styles.entryAmount}>{formatRupiah(entry.amount)}</Text>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={'Edit ' + entry.name}
              disabled={busy}
              onPress={() => onEdit(entry)}
              style={({ pressed }) => [styles.arrow, pressed && styles.pressed]}
            >
              <FinanceGlyph name="edit" size={16} />
            </Pressable>
          </View>
        );
      })}
    </View>
  );
}

function CategoryOptions({ kind, categories, selected, onSelect, disabled }) {
  const options = [{ id: null, name: 'Uncategorized' }, ...categories.filter((category) => category.kind === kind)];
  return (
    <View style={styles.categoryField}>
      <Text style={styles.categoryLabel}>Category</Text>
      <View style={styles.categories}>
        {options.map(({ id, name }) => (
          <Pressable
            key={id ?? 'uncategorized'}
            accessibilityRole="radio"
            accessibilityState={{ checked: selected === id, disabled }}
            disabled={disabled}
            onPress={() => onSelect(id)}
            style={({ pressed }) => [styles.category, selected === id && styles.selectedCategory, pressed && styles.pressed]}
          >
            {selected === id ? <FinanceGlyph name="check" size={14} /> : null}
            <Text style={styles.categoryName}>{name}</Text>
          </Pressable>
        ))}
      </View>
    </View>
  );
}

function EntryEditor({ draft, categories, monthLabel, reduceMotion, onClose, onSave, onDelete }) {
  const entry = draft.entry;
  const [name, setName] = useState(entry?.name ?? '');
  const [amount, setAmount] = useState(entry ? String(entry.amount) : '');
  const [categoryId, setCategoryId] = useState(entry?.categoryId ?? null);
  const selectedCategoryId = categories && !findBudgetCategory(categories, {
    kind: draft.kind, categoryId,
  }) ? null : categoryId;
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const pending = useRef(false);
  const type = draft.kind === 'income' ? 'income' : 'spending';

  function close() {
    if (!pending.current) onClose();
  }

  async function finish(action) {
    if (pending.current) return;
    pending.current = true;
    setBusy(true);
    setError('');
    try {
      await action();
      onClose();
    } catch (failure) {
      setError(failure.message);
    } finally {
      pending.current = false;
      setBusy(false);
    }
  }

  function confirmDelete() {
    Alert.alert('Delete budget entry?', 'This removes ' + entry.name + ' from ' + monthLabel + '.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: () => finish(() => onDelete(entry.id)) },
    ]);
  }

  return (
    <Modal transparent visible animationType={reduceMotion ? 'none' : 'fade'} onRequestClose={close}>
      <KeyboardAvoidingView style={styles.backdrop} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <Pressable accessible={false} onPress={close} style={StyleSheet.absoluteFill} />
        <View accessibilityViewIsModal style={styles.dialog}>
          <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.dialogContent}>
            <View style={styles.dialogHeader}>
              <View style={styles.dialogCopy}>
                <Text accessibilityRole="header" style={styles.dialogTitle}>{entry ? 'Edit ' + type : 'Add ' + type}</Text>
                <Text style={styles.emptyText}>{monthLabel}</Text>
              </View>
              <Pressable accessibilityRole="button" accessibilityLabel="Close" onPress={close} disabled={busy} style={styles.arrow}>
                <FinanceGlyph name="close" size={18} />
              </Pressable>
            </View>
            <FinanceField label="Name" placeholder={type === 'income' ? 'e.g. Salary' : 'e.g. Groceries'} value={name} autoFocus onChangeText={setName} maxLength={100} editable={!busy} />
            <FinanceField label="Amount" prefix="Rp" placeholder="0" value={amount} onChangeText={setAmount} inputMode="numeric" maxLength={28} editable={!busy} />
            {categories ? (
              <CategoryOptions kind={draft.kind} categories={categories} selected={selectedCategoryId} onSelect={setCategoryId} disabled={busy} />
            ) : null}
            <FinanceError message={error} />
            <FinanceButton
              title={busy ? 'Saving…' : 'Save entry'}
              disabled={busy}
              onPress={() => finish(() => onSave(entry?.id ?? null, {
                month: draft.month, kind: draft.kind, name, amount, categoryId: selectedCategoryId, settled: entry?.settled ?? false,
              }))}
            />
            {entry ? <FinanceButton title="Delete entry" tone="danger" disabled={busy} onPress={confirmDelete} /> : null}
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

export default function BudgetScreen({ navigation }) {
  const { entries, categories, loadError, retryLoad, saveEntry, toggleSettled, removeEntry } = useSharedBudgetPlan();
  const [month, setMonth] = useState(currentBudgetMonth);
  const [draft, setDraft] = useState(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const toggling = useRef(false);
  const reduceMotion = useReducedMotion();

  async function mark(id) {
    if (toggling.current) return;
    toggling.current = true;
    setBusy(true);
    setError('');
    try {
      await toggleSettled(id);
    } catch (failure) {
      setError(failure.message);
    } finally {
      toggling.current = false;
      setBusy(false);
    }
  }

  function moveMonth(delta) {
    setError('');
    setMonth((previous) => shiftBudgetMonth(previous, delta));
  }

  if (!entries) {
    return (
      <View style={styles.center}>
        {loadError ? (
          <>
            <FinanceError message="Couldn’t load your budget." />
            <FinanceButton title="Try again" onPress={retryLoad} />
          </>
        ) : <ActivityIndicator accessibilityLabel="Loading budget" color={colors.accent} />}
      </View>
    );
  }

  const selected = entries.filter((entry) => entry.month === month);
  return (
    <View style={styles.screen}>
      <ScrollView contentContainerStyle={styles.content}>
        <MonthControl month={month} onChange={moveMonth} onCategories={() => navigation.navigate('FinanceCategories')} />
        <BudgetSummary totals={summarizeBudgetMonths(entries, [month]).get(month)} />
        <View style={styles.actions}>
          <FinanceButton title="Add income" icon="plus" style={styles.action} disabled={busy} onPress={() => setDraft({ month, kind: 'income' })} />
          <FinanceButton title="Add spending" icon="plus" tone="secondary" style={styles.action} disabled={busy} onPress={() => setDraft({ month, kind: 'expense' })} />
        </View>
        <FinanceError message={error} />
        {['income', 'expense'].map((kind) => (
          <BudgetGroup
            key={kind}
            kind={kind}
            entries={selected.filter((entry) => entry.kind === kind)}
            busy={busy}
            categories={categories}
            onEdit={(entry) => setDraft({ month, kind, entry })}
            onToggle={mark}
          />
        ))}
      </ScrollView>
      {draft ? (
        <EntryEditor draft={draft} categories={categories} monthLabel={formatBudgetMonth(draft.month)} reduceMotion={reduceMotion}
          onClose={() => setDraft(null)} onSave={saveEntry} onDelete={removeEntry} />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.canvas },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 16, gap: 10, backgroundColor: colors.canvas },
  content: { padding: 16, gap: 12, paddingBottom: 28 },
  monthControl: { gap: 8 },
  headingRow: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  heading: { color: colors.ink, fontWeight: '800', fontSize: 22 },
  monthPill: { flexDirection: 'row', alignItems: 'center', borderRadius: 14, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface },
  monthLabel: { flex: 1, textAlign: 'center', color: colors.ink, fontWeight: '700', fontSize: 15 },
  arrow: { width: 44, height: 44, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  reversed: { transform: [{ rotate: '180deg' }] },
  pressed: { backgroundColor: colors.accentSoft },
  hero: { gap: 14, backgroundColor: colors.navy, borderRadius: 22, padding: 16, overflow: 'hidden' },
  orbit: { position: 'absolute', width: 180, height: 180, borderRadius: 90, right: -58, top: -80, borderWidth: 1, borderColor: 'rgba(179,238,225,0.26)', backgroundColor: 'rgba(179,238,225,0.07)' },
  heroTop: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  heroIcon: { backgroundColor: 'rgba(179,238,225,0.14)', width: 44, height: 44, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  heroSplit: { flexDirection: 'row', gap: 10, borderTopWidth: 1, borderTopColor: 'rgba(179,238,225,0.23)', paddingTop: 11 },
  actualCard: { padding: 14, borderRadius: 18, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, gap: 10 },
  actualTop: { flexDirection: 'row', gap: 10, alignItems: 'flex-start' },
  actualSplit: { flexDirection: 'row', gap: 10, borderTopWidth: 1, borderTopColor: colors.divider, paddingTop: 9 },
  total: { flex: 1, gap: 3 },
  totalLabel: { color: colors.muted, fontWeight: '700', fontSize: 12 },
  totalAmount: { color: colors.ink, fontWeight: '800', fontSize: 16, fontVariant: ['tabular-nums'] },
  balanceAmount: { fontSize: 25, letterSpacing: -0.6 },
  heroLabel: { color: colors.mint },
  heroText: { color: colors.surface },
  heroDeficit: { color: '#FFD0BB' },
  deficit: { color: warning },
  actions: { flexDirection: 'row', gap: 8 },
  action: { flex: 1 },
  group: { gap: 7, marginTop: 2 },
  groupTitle: { color: colors.ink, fontSize: 17, fontWeight: '800' },
  empty: { padding: 13, borderRadius: 14, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.raised },
  emptyText: { color: colors.muted, fontSize: 13 },
  entry: { flexDirection: 'row', alignItems: 'center', gap: 5, paddingLeft: 5, backgroundColor: colors.surface, borderRadius: 14, borderWidth: 1, borderColor: colors.border },
  entryToggle: { flex: 1, minHeight: 52, flexDirection: 'row', alignItems: 'center', gap: 8, padding: 7, borderRadius: 12 },
  check: { width: 22, height: 22, borderRadius: 7, borderWidth: 1, borderColor: colors.inputBorder, alignItems: 'center', justifyContent: 'center' },
  checked: { backgroundColor: colors.accent, borderColor: colors.accent },
  entryCopy: { flex: 1, gap: 3 },
  entryName: { color: colors.ink, fontWeight: '700', fontSize: 14 },
  entryStatus: { color: colors.muted, fontSize: 12 },
  settled: { color: colors.accentDark },
  entryAmount: { color: colors.ink, fontSize: 14, fontWeight: '800', fontVariant: ['tabular-nums'], maxWidth: '40%', textAlign: 'right' },
  backdrop: { flex: 1, backgroundColor: 'rgba(14,35,41,0.46)', alignItems: 'center', justifyContent: 'center', padding: 17 },
  dialog: { width: '100%', maxWidth: 420, maxHeight: '100%', backgroundColor: colors.surface, borderRadius: 20 },
  dialogContent: { padding: 16, gap: 13 },
  categoryField: { gap: 7 },
  categoryLabel: { color: colors.ink, fontWeight: '700', fontSize: 14 },
  categories: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  category: { flexDirection: 'row', alignItems: 'center', gap: 5, minHeight: 44, paddingHorizontal: 11, borderWidth: 1, borderColor: colors.border, borderRadius: 12, backgroundColor: colors.raised, maxWidth: '100%' },
  selectedCategory: { backgroundColor: colors.accentSoft, borderColor: colors.accent },
  categoryName: { color: colors.ink, fontWeight: '600', fontSize: 13, flexShrink: 1 },
  dialogHeader: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  dialogCopy: { flex: 1, gap: 4 },
  dialogTitle: { fontSize: 19, fontWeight: '800', color: colors.ink },
});
