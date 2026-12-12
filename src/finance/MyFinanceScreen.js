import MonthlyResults from './MonthlyResults';
/* global BigInt */
import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Animated,
  Easing,
  FlatList,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { colors } from '../theme';
import useReducedMotion from '../hooks/useReducedMotion';
import { FinanceButton, FinanceError, FinanceField, FinanceGlyph } from './FinanceControls';
import { formatRupiah, getGoalProgress } from './goalModel';
import { openShopeeLink } from './shopee';
import { useFinanceGoals } from './useFinanceGoals';

function SavingsSummary({ goals }) {
  const { total, ready } = useMemo(
    () =>
      goals.reduce(
        (summary, goal) => ({
          total: summary.total + BigInt(goal.saved),
          ready: summary.ready + Number(goal.saved >= goal.price),
        }),
        { total: 0n, ready: 0 },
      ),
    [goals],
  );

  return (
    <View style={styles.hero}>
      <View pointerEvents="none" style={styles.heroOrbitOuter} />
      <View pointerEvents="none" style={styles.heroOrbitInner} />
      <View style={styles.heroLead}>
        <View style={styles.heroMoney}>
          <Text style={styles.heroLabel}>Total saved</Text>
          <Text style={styles.heroAmount}>{formatRupiah(total)}</Text>
        </View>
        <View pointerEvents="none" style={styles.heroIcon}>
          <FinanceGlyph name="bank" color={colors.mint} size={32} />
        </View>
      </View>
      <View style={styles.heroMetrics}>
        <View style={styles.heroMetric}>
          <Text style={styles.metricNumber}>{goals.length}</Text>
          <Text style={styles.metricText}>Purchase goals</Text>
        </View>
        <View style={styles.heroMetric}>
          <Text style={styles.metricNumber}>{ready}</Text>
          <Text style={styles.metricText}>Ready to buy</Text>
        </View>
      </View>
    </View>
  );
}

function GoalProgress({ fraction, percent, reduceMotion, label }) {
  const value = useRef(new Animated.Value(fraction)).current;
  const [width, setWidth] = useState(0);
  const offset = useMemo(
    () => value.interpolate({ inputRange: [0, 1], outputRange: [-width, 0] }),
    [value, width],
  );

  useEffect(() => {
    if (reduceMotion) {
      value.setValue(fraction);
      return;
    }

    const animation = Animated.timing(value, {
      toValue: fraction,
      duration: 360,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: Platform.OS !== 'web',
    });
    animation.start();
    return () => animation.stop();
  }, [fraction, reduceMotion, value]);

  const fillStyle = reduceMotion
    ? { width: fraction * width }
    : { width, transform: [{ translateX: offset }] };

  return (
    <View
      accessibilityRole="progressbar"
      accessibilityLabel={label}
      accessibilityValue={{ min: 0, max: 100, now: percent }}
      onLayout={({ nativeEvent }) => setWidth(nativeEvent.layout.width)}
      style={styles.progressTrack}
    >
      <Animated.View style={[styles.progressFill, fillStyle]} />
    </View>
  );
}

function GoalCard({ goal, reduceMotion, onEdit, onAdd, onTake }) {
  const { fraction, percent, remaining, reached } = getGoalProgress(goal);

  async function handleShopee() {
    try {
      await openShopeeLink(goal.url);
    } catch {
      Alert.alert('Couldn’t open Shopee', 'Check the link in Edit goal and try again.');
    }
  }

  return (
    <View style={[styles.goalCard, reached && styles.reachedCard]}>
      <View style={styles.goalHeader}>
        <View style={styles.goalIcon}>
          <FinanceGlyph name="bag" />
        </View>
        <Text accessibilityRole="header" style={styles.goalName}>{goal.name}</Text>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={'Edit goal ' + goal.name}
          onPress={onEdit}
          style={({ pressed }) => [styles.editButton, pressed && styles.pressed]}
        >
          <FinanceGlyph name="edit" size={17} />
        </Pressable>
      </View>

      <View style={styles.amountRow}>
        <View style={styles.goalAmountColumn}>
          <Text style={styles.amountLabel}>Saved</Text>
          <Text style={styles.savedAmount}>{formatRupiah(goal.saved)}</Text>
        </View>
        <View style={styles.goalPriceColumn}>
          <Text style={styles.amountLabel}>Goal price</Text>
          <Text style={styles.goalPrice}>{formatRupiah(goal.price)}</Text>
        </View>
      </View>

      <GoalProgress
        fraction={fraction}
        percent={percent}
        reduceMotion={reduceMotion}
        label={goal.name + ' savings progress'}
      />
      <View style={styles.goalFootnote}>
        <View style={styles.remaining}>
          {reached ? <FinanceGlyph name="check" size={16} /> : null}
          <Text style={[styles.remainingText, reached && styles.reachedText]}>
            {reached ? 'Goal reached' : formatRupiah(remaining) + ' left'}
          </Text>
        </View>
        <Text style={styles.percent}>{percent}%</Text>
      </View>

      <View style={styles.moneyActions}>
        <FinanceButton title="Add money" icon="plus" onPress={onAdd} style={styles.moneyButton} />
        <FinanceButton
          title="Take money"
          icon="minus"
          tone="secondary"
          onPress={onTake}
          disabled={goal.saved === 0}
          style={styles.moneyButton}
        />
      </View>
      <FinanceButton
        title="Open in Shopee"
        icon="external"
        tone="shop"
        accessibilityLabel={'Open ' + goal.name + ' in Shopee'}
        onPress={handleShopee}
      />
    </View>
  );
}

function MoneyDialog({ goal, direction, reduceMotion, onClose, onRecord }) {
  const [amount, setAmount] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const title = direction === 'take' ? 'Take money' : 'Add money';

  function close() {
    if (!saving) onClose();
  }

  async function submit() {
    if (saving) return;
    setSaving(true);
    setError('');
    try {
      await onRecord(goal.id, direction, amount);
      onClose();
    } catch (failure) {
      setError(failure.message);
      setSaving(false);
    }
  }

  return (
    <Modal transparent visible animationType={reduceMotion ? 'none' : 'fade'} onRequestClose={close}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.modalBackdrop}
      >
        <Pressable accessible={false} onPress={close} style={StyleSheet.absoluteFill} />
        <View accessibilityViewIsModal style={styles.dialog}>
          <View style={styles.dialogHeader}>
            <View style={styles.goalIcon}>
              <FinanceGlyph name={direction === 'take' ? 'minus' : 'plus'} />
            </View>
            <View style={styles.dialogCopy}>
              <Text accessibilityRole="header" style={styles.dialogTitle}>{title}</Text>
              <Text style={styles.dialogGoal}>{goal.name}</Text>
            </View>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Close"
              onPress={close}
              disabled={saving}
              style={({ pressed }) => [styles.editButton, pressed && styles.pressed]}
            >
              <FinanceGlyph name="close" size={18} />
            </Pressable>
          </View>
          <FinanceField
            label="Amount"
            prefix="Rp"
            placeholder="0"
            value={amount}
            onChangeText={(text) => {
              setAmount(text);
              setError('');
            }}
            inputMode="numeric"
            maxLength={28}
            autoFocus
            editable={!saving}
            returnKeyType="done"
            onSubmitEditing={submit}
            hint={direction === 'take' ? formatRupiah(goal.saved) + ' available in this goal' : undefined}
          />
          <FinanceError message={error} />
          <FinanceButton title={saving ? 'Saving…' : title} onPress={submit} disabled={saving} />
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

function BudgetShortcut({ onPress }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="Finance Management"
      accessibilityHint="Open your monthly income and spending plan"
      onPress={onPress}
      style={({ pressed }) => [styles.budgetShortcut, pressed && styles.pressed]}
    >
      <View style={styles.goalIcon}><FinanceGlyph name="budget" /></View>
      <View style={styles.budgetCopy}>
        <Text style={styles.budgetTitle}>Finance Management</Text>
        <Text style={styles.budgetDescription}>Plan your income and spending by month.</Text>
      </View>
      <FinanceGlyph name="next" size={17} />
    </Pressable>
  );
}

export default function MyFinanceScreen({ navigation }) {
  const { goals, loadError, retryLoad, recordMoney } = useFinanceGoals();
  const [movement, setMovement] = useState(null);
  const reduceMotion = useReducedMotion();
  const openBudget = () => navigation.navigate('FinanceBudget');

  if (!goals) {
    return (
      <View style={styles.center}>
        {loadError ? (
          <>
            <FinanceError message="Couldn’t load your savings goals." />
            <FinanceButton title="Try again" onPress={retryLoad} />
            <BudgetShortcut onPress={openBudget} />
          </>
        ) : (
          <ActivityIndicator accessibilityLabel="Loading savings goals" color={colors.accent} />
        )}
      </View>
    );
  }

  const activeGoal = movement && goals.find((goal) => goal.id === movement.id);
  return (
    <View style={styles.screen}>
      <FlatList
        data={goals}
        keyExtractor={(goal) => goal.id}
        contentContainerStyle={styles.list}
        keyboardShouldPersistTaps="handled"
        ListHeaderComponent={
          <>
            <MonthlyResults />
            <View style={styles.savingsSpace}><SavingsSummary goals={goals} /></View>
            <BudgetShortcut onPress={openBudget} />
            <View style={styles.listHeader}>
              <Text accessibilityRole="header" style={styles.listTitle}>Purchase goals</Text>
              <FinanceButton
                title="New goal"
                icon="plus"
                onPress={() => navigation.navigate('NewFinanceGoal')}
              />
            </View>
          </>
        }
        ListEmptyComponent={
          <View style={styles.emptyCard}>
            <View style={styles.emptyIcon}>
              <FinanceGlyph name="bag" size={25} />
            </View>
            <Text style={styles.emptyTitle}>Save for something you want</Text>
            <Text style={styles.emptyText}>Add a price and a Shopee link, then track the money you set aside.</Text>
          </View>
        }
        renderItem={({ item }) => (
          <GoalCard
            goal={item}
            reduceMotion={reduceMotion}
            onEdit={() => navigation.navigate('EditFinanceGoal', { goalId: item.id })}
            onAdd={() => setMovement({ id: item.id, direction: 'add' })}
            onTake={() => setMovement({ id: item.id, direction: 'take' })}
          />
        )}
      />

      {activeGoal ? (
        <MoneyDialog
          goal={activeGoal}
          direction={movement.direction}
          reduceMotion={reduceMotion}
          onClose={() => setMovement(null)}
          onRecord={recordMoney}
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.canvas },
  center: {
    flex: 1, justifyContent: 'center', alignItems: 'center', gap: 14,
    backgroundColor: colors.canvas, padding: 20,
  },
  list: { padding: 16, paddingBottom: 28 },
  hero: {
    overflow: 'hidden', backgroundColor: colors.navy, borderRadius: 24,
    padding: 19, gap: 17,
  },
  heroOrbitOuter: {
    position: 'absolute', width: 210, height: 210, borderRadius: 105, right: -51, top: -86,
    borderWidth: 1, borderColor: 'rgba(179,238,225,0.20)',
  },
  heroOrbitInner: {
    position: 'absolute', width: 156, height: 156, borderRadius: 78, right: -24, top: -59,
    borderWidth: 1, borderColor: 'rgba(179,238,225,0.25)',
    backgroundColor: 'rgba(179,238,225,0.05)',
  },
  heroLead: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  heroMoney: { flex: 1, gap: 4 },
  heroIcon: {
    width: 58, height: 58, borderRadius: 19, alignItems: 'center', justifyContent: 'center',
    backgroundColor: 'rgba(179,238,225,0.12)', borderWidth: 1, borderColor: 'rgba(179,238,225,0.26)',
  },
  heroLabel: { color: colors.mint, fontSize: 13, fontWeight: '700' },
  heroAmount: {
    color: colors.surface, fontSize: 33, fontWeight: '800', letterSpacing: -0.85,
    fontVariant: ['tabular-nums'],
  },
  heroMetrics: {
    flexDirection: 'row', flexWrap: 'wrap', columnGap: 23, rowGap: 8,
    borderTopWidth: 1, borderTopColor: 'rgba(179,238,225,0.24)', paddingTop: 12,
  },
  heroMetric: { flexDirection: 'row', alignItems: 'baseline', gap: 6 },
  metricNumber: { color: colors.surface, fontSize: 16, fontWeight: '800' },
  metricText: { color: colors.onDarkMuted, fontSize: 13, fontWeight: '600' },
  savingsSpace: { marginTop: 12 },
  budgetShortcut: {
    alignSelf: 'stretch', flexDirection: 'row', alignItems: 'center', gap: 10,
    marginTop: 12, padding: 12, backgroundColor: colors.surface, borderRadius: 16,
    borderWidth: 1, borderColor: colors.border, minHeight: 60,
  },
  budgetCopy: { flex: 1, gap: 3 },
  budgetTitle: { color: colors.ink, fontWeight: '800', fontSize: 15 },
  budgetDescription: { color: colors.muted, fontSize: 12, lineHeight: 17 },
  listHeader: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    marginTop: 22, marginBottom: 12, gap: 10,
  },
  listTitle: { flex: 1, color: colors.ink, fontSize: 20, fontWeight: '800', letterSpacing: -0.35 },
  emptyCard: {
    borderRadius: 20, padding: 24, backgroundColor: colors.surface, borderWidth: 1,
    borderColor: colors.border, alignItems: 'center', gap: 9,
  },
  emptyIcon: {
    width: 52, height: 52, borderRadius: 17, backgroundColor: colors.accentSoft,
    alignItems: 'center', justifyContent: 'center', marginBottom: 4,
  },
  emptyTitle: { color: colors.ink, fontSize: 17, fontWeight: '800', textAlign: 'center' },
  emptyText: { color: colors.muted, fontSize: 14, lineHeight: 20, textAlign: 'center' },
  goalCard: {
    borderRadius: 20, backgroundColor: colors.surface, borderColor: colors.border,
    borderWidth: 1, padding: 15, gap: 11, marginBottom: 12,
  },
  reachedCard: { borderColor: '#A8D7CB' },
  goalHeader: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  goalIcon: {
    width: 40, height: 40, borderRadius: 13, backgroundColor: colors.accentSoft,
    alignItems: 'center', justifyContent: 'center',
  },
  goalName: { flex: 1, fontSize: 18, fontWeight: '800', color: colors.ink },
  editButton: {
    width: 44, height: 44, borderRadius: 13, alignItems: 'center', justifyContent: 'center',
  },
  pressed: { backgroundColor: colors.accentSoft },
  amountRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 10, marginTop: 1 },
  goalAmountColumn: { flex: 1, gap: 3 },
  goalPriceColumn: { flex: 1, gap: 3, alignItems: 'flex-end' },
  amountLabel: { fontSize: 12, color: colors.muted, fontWeight: '600' },
  savedAmount: { fontSize: 19, color: colors.accentDark, fontWeight: '800', fontVariant: ['tabular-nums'] },
  goalPrice: { fontSize: 16, color: colors.ink, fontWeight: '700', textAlign: 'right' },
  progressTrack: { height: 9, borderRadius: 6, backgroundColor: colors.accentSoft, overflow: 'hidden' },
  progressFill: { height: 9, borderRadius: 6, backgroundColor: colors.accent },
  goalFootnote: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  remaining: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 4 },
  remainingText: { flexShrink: 1, fontSize: 13, fontWeight: '600', color: colors.muted },
  reachedText: { color: colors.accentDark, fontWeight: '800' },
  percent: { color: colors.accentDark, fontSize: 13, fontWeight: '800', fontVariant: ['tabular-nums'] },
  moneyActions: { flexDirection: 'row', gap: 8, marginTop: 3 },
  moneyButton: { flex: 1 },
  modalBackdrop: {
    flex: 1, backgroundColor: 'rgba(14,35,41,0.46)', justifyContent: 'center',
    alignItems: 'center', padding: 19,
  },
  dialog: {
    width: '100%', maxWidth: 420, backgroundColor: colors.surface, borderRadius: 22, padding: 17, gap: 15,
  },
  dialogHeader: { flexDirection: 'row', gap: 9, alignItems: 'center' },
  dialogCopy: { flex: 1, gap: 3 },
  dialogTitle: { color: colors.ink, fontSize: 19, fontWeight: '800' },
  dialogGoal: { color: colors.muted, fontSize: 14 },
});
