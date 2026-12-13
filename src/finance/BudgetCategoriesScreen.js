import React, { useRef, useState } from 'react';
import { ActivityIndicator, Alert, Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { colors } from '../theme';
import useReducedMotion from '../hooks/useReducedMotion';
import { FinanceButton, FinanceError, FinanceField, FinanceGlyph } from './FinanceControls';
import { useSharedBudgetPlan } from './useBudgetPlan';

const groups = [
  { kind: 'income', label: 'Income' },
  { kind: 'expense', label: 'Spending' },
];

function CategoryEditor({ draft, onSave, onRemove, onClose }) {
  const [name, setName] = useState(draft.name ?? '');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const pending = useRef(false);
  const reduceMotion = useReducedMotion();
  const type = draft.kind === 'income' ? 'income' : 'spending';

  async function finish(action) {
    if (pending.current) return;
    pending.current = true;
    setBusy(true);
    setError('');
    try {
      await action();
    } catch (failure) {
      setError(failure.message);
      return;
    } finally {
      pending.current = false;
      setBusy(false);
    }
    onClose();
  }

  function close() {
    if (!pending.current) onClose();
  }

  function confirmRemove() {
    Alert.alert('Delete category?', 'Entries in ' + draft.name + ' will become Uncategorized.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: () => finish(() => onRemove(draft.id)) },
    ]);
  }

  return (
    <Modal transparent visible animationType={reduceMotion ? 'none' : 'fade'} onRequestClose={close}>
      <View style={styles.backdrop}>
        <Pressable accessible={false} onPress={close} style={StyleSheet.absoluteFill} />
        <View accessibilityViewIsModal style={styles.dialog}>
          <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.content}>
            <Text accessibilityRole="header" style={styles.heading}>
              {draft.id ? 'Edit ' + type + ' category' : 'New ' + type + ' category'}
            </Text>
            <FinanceField label="Category name" value={name} onChangeText={setName} autoFocus maxLength={40} editable={!busy} />
            <FinanceError message={error} />
            <FinanceButton title="Save category" disabled={busy} onPress={() => finish(() => onSave({ ...draft, name }))} />
            {draft.id ? <FinanceButton title="Delete category" tone="danger" disabled={busy} onPress={confirmRemove} /> : null}
            <FinanceButton title="Cancel" tone="secondary" disabled={busy} onPress={close} />
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

export default function BudgetCategoriesScreen() {
  const { categories, categoryLoadError, retryCategories, saveCategory, removeCategory } = useSharedBudgetPlan();
  const [draft, setDraft] = useState(null);

  if (!categories) {
    return (
      <View style={styles.center}>
        {categoryLoadError ? (
          <>
            <FinanceError message="Couldn’t load your categories." />
            <FinanceButton title="Try again" onPress={retryCategories} />
          </>
        ) : <ActivityIndicator accessibilityLabel="Loading budget categories" color={colors.accent} />}
      </View>
    );
  }

  return (
    <View style={styles.screen}>
      <ScrollView contentContainerStyle={styles.content}>
        {groups.map(({ kind, label }) => {
          const options = categories.filter((category) => category.kind === kind);
          return (
            <View key={kind} style={styles.card}>
              <Text accessibilityRole="header" style={styles.heading}>{label} categories</Text>
              {options.length === 0 ? <Text style={styles.empty}>No {label.toLowerCase()} categories yet.</Text> : null}
              {options.map((category) => (
                <Pressable
                  key={category.id}
                  accessibilityRole="button"
                  accessibilityLabel={'Edit ' + category.name + ' ' + label.toLowerCase() + ' category'}
                  onPress={() => setDraft(category)}
                  style={({ pressed }) => [styles.option, pressed && styles.pressed]}
                >
                  <View style={styles.tag}><FinanceGlyph name="tag" size={16} /></View>
                  <Text style={styles.name}>{category.name}</Text>
                  <FinanceGlyph name="edit" size={16} />
                </Pressable>
              ))}
              <FinanceButton title={'Add ' + label.toLowerCase() + ' category'} icon="plus" tone="secondary" onPress={() => setDraft({ kind })} />
            </View>
          );
        })}
      </ScrollView>
      {draft ? <CategoryEditor draft={draft} onSave={saveCategory} onRemove={removeCategory} onClose={() => setDraft(null)} /> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.canvas },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 10, backgroundColor: colors.canvas },
  content: { padding: 16, gap: 12 },
  card: { backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, borderRadius: 18, padding: 14, gap: 8 },
  heading: { color: colors.ink, fontSize: 18, fontWeight: '800' },
  empty: { color: colors.muted, fontSize: 13, paddingVertical: 6 },
  option: { flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 44, borderRadius: 11, paddingHorizontal: 7 },
  pressed: { backgroundColor: colors.raised },
  tag: { width: 31, height: 31, alignItems: 'center', justifyContent: 'center', borderRadius: 9, backgroundColor: colors.accentSoft },
  name: { flex: 1, color: colors.ink, fontWeight: '700' },
  backdrop: { flex: 1, backgroundColor: 'rgba(14,35,41,0.46)', alignItems: 'center', justifyContent: 'center', padding: 17 },
  dialog: { width: '100%', maxWidth: 420, maxHeight: '100%', backgroundColor: colors.surface, borderRadius: 20 },
});
