import React, { useState } from 'react';
import { Alert, KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, View } from 'react-native';
import { colors } from '../theme';
import { FinanceButton, FinanceError, FinanceField, FinanceGlyph } from './FinanceControls';
import { useFinanceGoals } from './useFinanceGoals';

export default function FinanceGoalForm({ navigation, route }) {
  const { goals, saveGoal, removeGoal } = useFinanceGoals();
  const id = route.params?.goalId;
  const existing = goals?.find((goal) => goal.id === id);
  const [name, setName] = useState(existing?.name ?? '');
  const [price, setPrice] = useState(existing ? String(existing.price) : '');
  const [url, setUrl] = useState(existing?.url ?? '');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  async function finish(action) {
    if (saving) return;
    setSaving(true);
    setError('');
    try {
      await action();
      navigation.goBack();
    } catch (failure) {
      setError(failure.message);
      setSaving(false);
    }
  }

  function confirmRemove() {
    Alert.alert('Delete savings goal?', 'This removes the goal and its recorded balance from MyFinance.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete goal', style: 'destructive', onPress: () => finish(() => removeGoal(id)) },
    ]);
  }

  if (id && !existing) {
    return (
      <View style={styles.content}>
        <FinanceError message="This goal is no longer available." />
        <FinanceButton title="Back to MyFinance" onPress={() => navigation.goBack()} />
      </View>
    );
  }

  return (
    <KeyboardAvoidingView style={styles.screen} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.content}>
        <View style={styles.card}>
          <View style={styles.heading}>
            <View style={styles.mark}><FinanceGlyph name="bag" /></View>
            <Text accessibilityRole="header" style={styles.title}>Purchase details</Text>
          </View>

          <FinanceField
            label="What are you saving for?"
            placeholder="e.g. Running shoes"
            value={name}
            onChangeText={setName}
            maxLength={100}
            editable={!saving}
          />
          <FinanceField
            label="Goal price"
            prefix="Rp"
            placeholder="500.000"
            inputMode="numeric"
            value={price}
            onChangeText={setPrice}
            maxLength={28}
            editable={!saving}
          />
          <FinanceField
            label="Shopee link"
            placeholder="https://shopee.co.id/…"
            hint="Paste the link from the product’s Share menu."
            autoCapitalize="none"
            autoCorrect={false}
            inputMode="url"
            value={url}
            onChangeText={setUrl}
            maxLength={2048}
            editable={!saving}
          />
          <FinanceError message={error} />
          <FinanceButton
            title={saving ? 'Saving…' : 'Save goal'}
            disabled={saving || !goals}
            onPress={() => finish(() => saveGoal(id, { name, price, url }))}
          />
        </View>

        {existing ? (
          <FinanceButton title="Delete goal" tone="danger" disabled={saving} onPress={confirmRemove} />
        ) : null}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.canvas },
  content: { padding: 16, paddingBottom: 35, gap: 14 },
  card: {
    padding: 16, borderWidth: 1, borderColor: colors.border, borderRadius: 20,
    backgroundColor: colors.surface, gap: 17,
  },
  heading: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  mark: {
    width: 40, height: 40, borderRadius: 13, backgroundColor: colors.accentSoft,
    alignItems: 'center', justifyContent: 'center',
  },
  title: { flex: 1, fontSize: 19, fontWeight: '800', color: colors.ink },
});
