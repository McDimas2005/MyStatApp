import React from 'react';
import { colors } from '../theme';
import { View, Text, StyleSheet, FlatList, TouchableOpacity } from 'react-native';
import { useStats } from '../context/StatContext';
import { formatNumber } from '../utils/numberFormat';

export default function SkillsScreen({ navigation }) {
  const { skills, cores, compactNumbers } = useStats();

  const renderSkill = ({ item }) => {
    const core = cores.find((c) => c.id === item.coreId);
    return (
      <TouchableOpacity
        style={styles.card}
        onPress={() => navigation.navigate('SkillDetail', { id: item.id })}
      >
        <Text style={styles.name}>{item.name}</Text>
        <Text style={styles.meta}>Core: {core?.name ?? 'Unknown'}</Text>
        <Text style={styles.score}>Total Score: {formatNumber(item.totalScore || 0, { compact: compactNumbers })}</Text>
      </TouchableOpacity>
    );
  };

  return (
    <View style={styles.container}>
      <TouchableOpacity style={styles.primaryButton} onPress={() => navigation.navigate('AddSkill')}>
        <Text style={styles.primaryButtonText}>Create Skill</Text>
      </TouchableOpacity>
      <Text style={styles.title}>All Skills</Text>
      <FlatList
        data={skills}
        keyExtractor={(item) => item.id}
        renderItem={renderSkill}
        contentContainerStyle={styles.listContent}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 16, backgroundColor: colors.canvas },
  primaryButton: {
    backgroundColor: colors.accent,
    borderRadius: 12,
    alignItems: 'center',
    paddingVertical: 14,
  },
  primaryButtonText: { color: colors.surface, fontWeight: '700', fontSize: 15 },
  title: { marginTop: 12, fontSize: 18, fontWeight: '700', color: colors.accent },
  listContent: { paddingVertical: 12 },
  card: {
    backgroundColor: colors.surface,
    borderRadius: 10,
    padding: 12,
    marginTop: 10,
    borderWidth: 1,
    borderColor: colors.border,
  },
  name: { fontSize: 15, fontWeight: '600', color: colors.body },
  meta: { marginTop: 4, fontSize: 12, color: colors.subtle },
  score: { marginTop: 4, fontSize: 13, color: colors.body },
});
