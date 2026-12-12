import React, { useCallback, useMemo, useState } from 'react';
import { colors } from '../theme';
import {
  Alert,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import Svg, { Path } from 'react-native-svg';
import CoreRadarChart from '../components/CoreRadarChart';
import ScoreSummary from '../components/ScoreSummary';
import { useStats } from '../context/StatContext';
import { formatNumber } from '../utils/numberFormat';

function PencilIcon() {
  return (
    <Svg width={18} height={18} viewBox="0 0 24 24">
      <Path
        d="M13.5 6.5l4 4M4 20l4.5-1 11-11a2.8 2.8 0 0 0-4-4L4.5 15.5 4 20z"
        fill="none"
        stroke={colors.accent}
        strokeWidth={1.7}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}

export default function HomeScreen({ navigation }) {
  const {
    cores,
    loading,
    totalScoreTarget,
    averageScoreTarget,
    compactNumbers,
    updateScoreTargets,
  } = useStats();
  const [editingTarget, setEditingTarget] = useState(null);
  const [targetInput, setTargetInput] = useState('');

  const totalScore = useMemo(
    () => cores.reduce((sum, core) => sum + (core.totalScore || 0), 0),
    [cores],
  );
  const averageScore = useMemo(
    () => (cores.length ? totalScore / cores.length : 0),
    [cores.length, totalScore],
  );

  const openCore = useCallback(
    (core) => navigation.navigate('CoreDetail', { id: core.id }),
    [navigation],
  );

  if (loading) {
    return (
      <View style={styles.container}>
        <Text>Loading...</Text>
      </View>
    );
  }

  const openTargetEditor = (targetKey) => {
    const currentValue =
      targetKey === 'totalScoreTarget' ? totalScoreTarget : averageScoreTarget;

    setEditingTarget(targetKey);
    setTargetInput(String(currentValue));
  };

  const closeTargetEditor = () => {
    setEditingTarget(null);
    setTargetInput('');
  };

  const handleSaveTarget = () => {
    const nextValue = Number(targetInput);

    if (!Number.isFinite(nextValue) || nextValue <= 0) {
      return Alert.alert('Error', 'Target must be a positive number.');
    }

    if (editingTarget === 'totalScoreTarget') {
      updateScoreTargets({ totalScoreTarget: nextValue });
    }

    if (editingTarget === 'averageScoreTarget') {
      updateScoreTargets({ averageScoreTarget: nextValue });
    }

    closeTargetEditor();
  };

  return (
    <View style={styles.container}>
      <ScrollView contentContainerStyle={styles.content}>
        <ScoreSummary
          title="MyStat Dashboard"
          totalScore={totalScore}
          averageScore={averageScore}
          compactNumbers={compactNumbers}
        />

        <CoreRadarChart
          cores={cores}
          averageScoreTarget={averageScoreTarget}
          compactNumbers={compactNumbers}
          title="Core Stats (Your Hero Attributes)"
          subtitle={`Outer ring = Average Score Target ${formatNumber(averageScoreTarget, {
            compact: compactNumbers,
          })}.`}
          style={styles.heroRadarCard}
          onPressCore={openCore}
        />

        <TouchableOpacity
          style={styles.targetCardFull}
          accessibilityRole="button"
          onPress={() => openTargetEditor('totalScoreTarget')}
        >
          <View style={styles.targetCopy}>
            <Text style={styles.targetLabel}>Total Score Target</Text>
            <Text style={styles.targetValue}>
              {formatNumber(totalScoreTarget, { compact: compactNumbers })}
            </Text>
          </View>
          <View style={styles.targetIcon}><PencilIcon /></View>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.targetCardFull}
          accessibilityRole="button"
          onPress={() => openTargetEditor('averageScoreTarget')}
        >
          <View style={styles.targetCopy}>
            <Text style={styles.targetLabel}>Average Score Target</Text>
            <Text style={styles.targetValue}>
              {formatNumber(averageScoreTarget, { compact: compactNumbers })}
            </Text>
          </View>
          <View style={styles.targetIcon}><PencilIcon /></View>
        </TouchableOpacity>
      </ScrollView>

      <View style={styles.fabRow}>
        <TouchableOpacity style={styles.secondaryFab} onPress={() => navigation.navigate('AddCore')}>
          <Text style={styles.secondaryFabLabel}>New Core</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.quickLogFab} onPress={() => navigation.navigate('QuickLog')}>
          <Text style={styles.quickLogFabLabel}>Quick Log</Text>
        </TouchableOpacity>
      </View>

      <Modal
        animationType="fade"
        transparent
        visible={Boolean(editingTarget)}
        onRequestClose={closeTargetEditor}
      >
        <Pressable style={styles.modalBackdrop} onPress={closeTargetEditor}>
          <Pressable style={styles.modalSheet} onPress={() => {}}>
            <Text style={styles.modalEyebrow}>Score Target</Text>
            <Text style={styles.modalTitle}>
              {editingTarget === 'totalScoreTarget' ? 'Total Score Target' : 'Average Score Target'}
            </Text>

            <TextInput
              style={styles.modalInput}
              value={targetInput}
              onChangeText={setTargetInput}
              keyboardType="number-pad"
              placeholder="Enter target"
            />

            <View style={styles.modalActions}>
              <TouchableOpacity style={styles.modalSecondaryButton} onPress={closeTargetEditor}>
                <Text style={styles.modalSecondaryButtonText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.modalPrimaryButton} onPress={handleSaveTarget}>
                <Text style={styles.modalPrimaryButtonText}>Save Target</Text>
              </TouchableOpacity>
            </View>
          </Pressable>
        </Pressable>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.canvas },
  content: { padding: 16, paddingBottom: 128 },
  heroRadarCard: { marginTop: 16 },
  targetCardFull: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    backgroundColor: colors.surface,
    borderRadius: 18,
    paddingVertical: 14,
    paddingHorizontal: 14,
    borderWidth: 1,
    borderColor: colors.border,
    marginTop: 12,
  },
  targetCopy: { flex: 1 },
  targetLabel: { fontSize: 13, fontWeight: '700', color: colors.muted },
  targetValue: {
    marginTop: 4, fontSize: 25, fontWeight: '800', color: colors.ink,
    fontVariant: ['tabular-nums'],
  },
  targetIcon: {
    width: 42, height: 42, borderRadius: 14, backgroundColor: colors.accentSoft,
    alignItems: 'center', justifyContent: 'center',
  },
  fabRow: {
    position: 'absolute',
    right: 16,
    bottom: 20,
    flexDirection: 'row',
    alignItems: 'center',
  },
  secondaryFab: {
    backgroundColor: colors.accentSoft,
    borderRadius: 999,
    paddingVertical: 14,
    paddingHorizontal: 18,
    borderWidth: 1,
    borderColor: colors.inputBorder,
    marginRight: 10,
    shadowColor: colors.shadow,
    shadowOpacity: 0.12,
    shadowRadius: 8,
    elevation: 3,
  },
  secondaryFabLabel: {
    color: colors.accent,
    fontSize: 14,
    fontWeight: '700',
  },
  quickLogFab: {
    backgroundColor: colors.accent,
    borderRadius: 999,
    paddingVertical: 14,
    paddingHorizontal: 22,
    shadowColor: colors.shadow,
    shadowOpacity: 0.16,
    shadowRadius: 8,
    elevation: 4,
  },
  quickLogFabLabel: {
    color: colors.surface,
    fontSize: 14,
    fontWeight: '700',
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(16, 40, 49, 0.46)',
    justifyContent: 'center',
    padding: 20,
  },
  modalSheet: {
    backgroundColor: colors.surface,
    borderRadius: 24,
    padding: 20,
    borderWidth: 1,
    borderColor: colors.border,
  },
  modalEyebrow: { fontSize: 11, fontWeight: '700', color: colors.subtle, textTransform: 'uppercase' },
  modalTitle: { marginTop: 8, fontSize: 22, fontWeight: '800', color: colors.ink },
  modalInput: {
    marginTop: 16,
    borderWidth: 1,
    borderColor: colors.inputBorder,
    borderRadius: 16,
    paddingHorizontal: 14,
    paddingVertical: 12,
    backgroundColor: colors.surface,
    fontSize: 16,
    fontWeight: '700',
    color: colors.ink,
  },
  modalActions: { flexDirection: 'row', justifyContent: 'flex-end', marginTop: 18 },
  modalSecondaryButton: {
    backgroundColor: colors.accentSoft,
    borderRadius: 999,
    paddingVertical: 12,
    paddingHorizontal: 14,
    marginRight: 10,
  },
  modalSecondaryButtonText: { color: colors.accent, fontWeight: '700' },
  modalPrimaryButton: {
    backgroundColor: colors.accent,
    borderRadius: 999,
    paddingVertical: 12,
    paddingHorizontal: 16,
  },
  modalPrimaryButtonText: { color: colors.surface, fontWeight: '700' },
});
