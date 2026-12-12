import React, { useState } from 'react';
import { colors } from '../theme';
import { View, Pressable, Alert, StyleSheet, Text, Switch, ScrollView } from 'react-native';
import { useStats } from '../context/StatContext';

function SettingsAction({ title, onPress, disabled = false, tone = 'primary' }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.action, styles[tone], disabled && styles.actionDisabled,
        pressed && styles.actionPressed,
      ]}
    >
      <Text style={[styles.actionLabel, styles[tone + 'Label']]}>{title}</Text>
    </Pressable>
  );
}

export default function SettingsScreen() {
  const [backupBusy, setBackupBusy] = useState(false);
  const {
    resetAll,
    resetProgress,
    hasSampleBackup,
    applyAnalyticsSampleData,
    restoreRealData,
    exportProgressBackup,
    importProgressBackup,
    compactNumbers,
    updateSettings,
  } = useStats();

  const handleApplySample = async () => {
    try {
      const summary = await applyAnalyticsSampleData();
      Alert.alert(
        'Sample data applied',
        `Loaded ${summary.coreCount} cores, ${summary.skillCount} skills, ${summary.habitCount} habits, and ${summary.eventCount} events across the last 21 days.`,
      );
    } catch (e) {
      Alert.alert('Error', e.message);
    }
  };

  const handleRestoreRealData = async () => {
    try {
      await restoreRealData();
      Alert.alert('Real data restored', 'Your original local data snapshot has been restored.');
    } catch (e) {
      Alert.alert('Error', e.message);
    }
  };

  const handleExportBackup = async () => {
    setBackupBusy(true);
    try {
      const summary = await exportProgressBackup();
      Alert.alert(
        'Progress exported',
        `Saved ${summary.coreCount} cores, ${summary.skillCount} skills, ${summary.habitCount} habits, and ${summary.eventCount} log events to a JSON backup file.`,
      );
    } catch (e) {
      if (e?.message !== 'Backup export was cancelled.') {
        Alert.alert('Export failed', e.message);
      }
    } finally {
      setBackupBusy(false);
    }
  };

  const handleImportBackup = () => {
    Alert.alert(
      'Import progress backup?',
      'This will replace the current cores, skills, habits, log history, and settings on this device.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Import',
          style: 'destructive',
          onPress: async () => {
            setBackupBusy(true);
            try {
              const summary = await importProgressBackup();
              Alert.alert(
                'Progress restored',
                `Restored ${summary.coreCount} cores, ${summary.skillCount} skills, ${summary.habitCount} habits, and ${summary.eventCount} log events from the backup file.`,
              );
            } catch (e) {
              if (e?.message !== 'Backup import was cancelled.') {
                Alert.alert('Import failed', e.message);
              }
            } finally {
              setBackupBusy(false);
            }
          },
        },
      ],
    );
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.contentContainer}>
      <View style={styles.card}>
        <Text style={styles.title}>Number Display</Text>
        <Text style={styles.description}>
          Toggle compact formatting for large values like K, M, and B across the app.
        </Text>
        <View style={styles.switchRow}>
          <View style={styles.switchCopy}>
            <Text style={styles.switchTitle}>Compact numbers</Text>
            <Text style={styles.switchHint}>
              {compactNumbers ? 'Using 10K, 1.2M, 2.5B' : 'Using exact values like 10000'}
            </Text>
          </View>
          <Switch
            value={compactNumbers}
            onValueChange={(value) => updateSettings({ compactNumbers: value })}
            trackColor={{ false: colors.inputBorder, true: '#7CC5B6' }}
            thumbColor={compactNumbers ? colors.accent : colors.surface}
          />
        </View>
      </View>

      <View style={styles.card}>
        <Text style={styles.title}>Progress Backup</Text>
        <Text style={styles.description}>
          Export a MyStat JSON backup file, then import it later to recover your progress on this device.
        </Text>
        <SettingsAction
          title={backupBusy ? 'Working...' : 'Export Progress Backup'}
          onPress={handleExportBackup}
          disabled={backupBusy}
        />
        <View style={styles.spacer} />
        <SettingsAction
          title="Import Progress Backup"
          tone="secondary"
          onPress={handleImportBackup}
          disabled={backupBusy}
        />
      </View>

      <View style={styles.card}>
        <Text style={styles.title}>Analytics Sample Mode</Text>
        <Text style={styles.description}>
          Apply a generated 21-day dataset across every core and skill to test charts, then restore your real data when you are done.
        </Text>
        <SettingsAction
          title={hasSampleBackup ? 'Regenerate Sample Data' : 'Load 21-Day Sample Data'}
          onPress={handleApplySample}
        />
        <View style={styles.spacer} />
        <SettingsAction
          title="Restore Real Data"
          tone="secondary"
          onPress={handleRestoreRealData}
          disabled={!hasSampleBackup}
        />
      </View>

      <View style={styles.card}>
        <Text style={styles.title}>Data Reset</Text>
        <Text style={styles.description}>
          Reset habit progress or clear all habit tracking data from this device.
        </Text>
        <SettingsAction
          title="Reset Progress Only"
          tone="warning"
          onPress={() => {
            resetProgress();
            Alert.alert(
              'Progress reset',
              'All scores, streaks, and tracked events were cleared, but your cores, skills, and habits were kept.',
            );
          }}
        />
        <View style={styles.spacer} />
        <SettingsAction
          title="Reset All Data"
          tone="danger"
          onPress={() => {
            resetAll();
            Alert.alert('Reset', 'All habit tracking data cleared');
          }}
        />
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 16, backgroundColor: colors.canvas },
  contentContainer: { paddingBottom: 24 },
  card: {
    backgroundColor: colors.surface,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 16,
    marginBottom: 16,
  },
  title: { fontSize: 18, fontWeight: '700', color: colors.accent, marginBottom: 8 },
  description: { fontSize: 14, color: colors.body, marginBottom: 16, lineHeight: 20 },
  spacer: { height: 10 },
  action: {
    minHeight: 46, borderRadius: 14, justifyContent: 'center',
    alignItems: 'center', paddingHorizontal: 14, paddingVertical: 11,
  },
  actionLabel: { color: colors.surface, fontSize: 14, fontWeight: '700', textAlign: 'center' },
  primary: { backgroundColor: colors.accent },
  secondary: { backgroundColor: colors.accentSoft },
  secondaryLabel: { color: colors.accentDark },
  warning: { backgroundColor: '#F9ECD3' },
  warningLabel: { color: '#744400' },
  danger: { backgroundColor: '#FBE6E5' },
  dangerLabel: { color: '#912B30' },
  actionDisabled: { opacity: 0.55 },
  actionPressed: { opacity: 0.76 },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.raised,
    borderRadius: 16,
    paddingVertical: 14,
    paddingHorizontal: 14,
    borderWidth: 1,
    borderColor: colors.border,
  },
  switchCopy: { flex: 1, paddingRight: 12 },
  switchTitle: { fontSize: 15, fontWeight: '700', color: colors.ink },
  switchHint: { marginTop: 4, fontSize: 12, color: colors.muted },
});
