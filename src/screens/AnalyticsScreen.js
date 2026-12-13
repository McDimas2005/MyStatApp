import React, { useMemo } from 'react';
import { colors } from '../theme';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import CoreBalanceChart from '../components/CoreBalanceChart';
import CoreBarChart from '../components/CoreBarChart';
import CoreRadarChart from '../components/CoreRadarChart';
import ScoreSummary from '../components/ScoreSummary';
import FinanceAnalytics from '../finance/FinanceAnalytics';
import { useStats } from '../context/StatContext';
import { getCoreStreakSummary } from '../utils/coreStreaks';
import { formatNumber } from '../utils/numberFormat';

export default function AnalyticsScreen({ navigation }) {
  const { cores, skills, habits, events, averageScoreTarget, compactNumbers } = useStats();
  const totalScore = useMemo(
    () => cores.reduce((sum, core) => sum + (core.totalScore || 0), 0),
    [cores],
  );
  const averageScore = useMemo(
    () => (cores.length ? totalScore / cores.length : 0),
    [cores.length, totalScore],
  );

  const coreData = useMemo(() => {
    const labels = cores.map((core) => {
      const words = core.name.split(' ').filter(Boolean);
      if (words.length === 1) return words[0].slice(0, 6);
      return words.map((word) => word[0]).join('').slice(0, 3).toUpperCase();
    });
    const data = cores.map((core) =>
      averageScoreTarget > 0 ? Math.round(((core.totalScore || 0) / averageScoreTarget) * 100) : 0,
    );
    return { labels, data };
  }, [averageScoreTarget, cores]);

  const totalScoreChartData = useMemo(
    () => ({
      labels: coreData.labels,
      data: cores.map((core) => Math.round(core.totalScore || 0)),
    }),
    [coreData.labels, cores],
  );

  const coreStreakCards = useMemo(
    () =>
      cores.map((core) => ({
        ...core,
        ...getCoreStreakSummary(events, core.id),
      })),
    [cores, events],
  );

  const summaryMetrics = [
    { key: 'cores', label: 'Total Cores', value: cores.length, accent: '#22a6f2' },
    { key: 'skills', label: 'Total Skills', value: skills.length, accent: '#7c3aed' },
    { key: 'habits', label: 'Total Habits', value: habits.length, accent: '#f59e0b' },
  ];

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <ScoreSummary
        title="Analytics Overview"
        totalScore={totalScore}
        averageScore={averageScore}
        compactNumbers={compactNumbers}
      />

      <View style={styles.metricsGrid}>
        {summaryMetrics.map((metric) => (
          <View key={metric.key} style={styles.metricCard}>
            <View style={[styles.metricAccent, { backgroundColor: metric.accent }]} />
            <Text style={styles.metricValue}>{metric.value}</Text>
            <Text style={styles.metricLabel}>{metric.label}</Text>
          </View>
        ))}
      </View>

      {cores.length === 0 ? (
        <Text style={styles.empty}>No cores found.</Text>
      ) : (
        <>
          <Text style={styles.sectionTitle}>Core Balance Portion</Text>
          <CoreBalanceChart
            cores={cores}
            totalScore={totalScore}
            compactNumbers={compactNumbers}
            style={styles.balanceChartCard}
          />

          <Text style={styles.sectionTitle}>Core Score Distribution</Text>
          <View style={styles.chartWrapper}>
            <View style={styles.chartHeader}>
              <Text style={styles.chartTitle}>Core Score Distribution</Text>
              <Text style={styles.chartSubtitle}>
                Each bar shows % of the average score target {formatNumber(averageScoreTarget, { compact: compactNumbers })}.
              </Text>
            </View>
            <CoreBarChart
              cores={cores}
              values={coreData.data}
              valueFormatter={(value) => `${value}%`}
              yAxisSuffix="%"
            />
          </View>

          <CoreRadarChart
            cores={cores}
            averageScoreTarget={averageScoreTarget}
            compactNumbers={compactNumbers}
            title="Core Radar vs Average Score Target"
            subtitle={`Each axis reaches the outer ring at ${formatNumber(averageScoreTarget, {
              compact: compactNumbers,
            })} points.`}
            style={styles.analyticsRadarCard}
            showLegend={false}
            enablePointTooltip
          />

          <View style={[styles.chartWrapper, styles.chartWrapperSpaced]}>
            <View style={styles.chartHeader}>
              <Text style={styles.chartTitle}>Core Total Scores</Text>
              <Text style={styles.chartSubtitle}>Each bar shows the current total score of each core.</Text>
            </View>
            <CoreBarChart
              cores={cores}
              values={totalScoreChartData.data}
              valueFormatter={(value) => formatNumber(value, { compact: compactNumbers })}
            />
          </View>
        </>
      )}

      <Text style={styles.sectionTitle}>Core Streaks</Text>
      {coreStreakCards.length === 0 ? (
        <Text style={styles.empty}>No cores found.</Text>
      ) : (
        coreStreakCards.map((core) => (
          <TouchableOpacity
            key={core.id}
            style={[styles.streakCard, { borderColor: core.color || colors.accent }]}
            onPress={() => navigation.navigate('CoreStreakCalendar', { coreId: core.id })}
          >
            <View style={styles.streakHeader}>
              <View>
                <Text style={styles.streakTitle}>{core.name}</Text>
                <Text style={styles.streakSubtitle}>Tap to open monthly streak calendar</Text>
              </View>
              <View style={[styles.streakBadge, { backgroundColor: core.color || colors.accent }]}>
                <Text style={styles.streakBadgeNumber}>{core.currentStreak}</Text>
                <Text style={styles.streakBadgeLabel}>days</Text>
              </View>
            </View>

            <View style={styles.streakMetaRow}>
              <Text style={styles.streakMeta}>Best streak {core.bestStreak}</Text>
              <Text style={styles.streakMeta}>Completed days {core.totalCompletedDays}</Text>
            </View>

            <View style={styles.recentTrackRow}>
              {core.recentDays.map((day) => (
                <View
                  key={day.key}
                  style={[
                    styles.recentTrackDot,
                    day.completed ? styles.recentTrackDotDone : styles.recentTrackDotMissed,
                    day.isToday ? styles.recentTrackDotToday : null,
                  ]}
                >
                  <Text
                    style={[
                      styles.recentTrackLabel,
                      day.completed ? styles.recentTrackLabelDone : null,
                    ]}
                  >
                    {day.label}
                  </Text>
                </View>
              ))}
            </View>
          </TouchableOpacity>
        ))
      )}

      <Text style={styles.sectionTitle}>Coming Soon</Text>
      <Text style={styles.placeholder}>
        • 7-day trend per core & skill using Events{'\n'}
        • Skill-level streak comparisons
      </Text>
      <FinanceAnalytics />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.canvas },
  content: { padding: 16, paddingBottom: 24 },
  metricsGrid: {
    marginTop: 16,
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  metricCard: {
    width: '31%',
    backgroundColor: colors.surface,
    borderRadius: 20,
    paddingVertical: 16,
    paddingHorizontal: 12,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: colors.border,
  },
  metricAccent: { width: 24, height: 4, borderRadius: 999, marginBottom: 12 },
  metricValue: { fontSize: 28, fontWeight: '800', color: colors.ink, fontVariant: ['tabular-nums'] },
  metricLabel: { marginTop: 6, fontSize: 13, fontWeight: '700', color: colors.muted },
  sectionTitle: { fontSize: 20, fontWeight: '800', color: colors.ink, marginTop: 16 },
  empty: { marginTop: 8, fontSize: 13, color: colors.subtle },
  chartWrapper: {
    marginTop: 8,
    backgroundColor: colors.surface,
    borderRadius: 18,
    paddingVertical: 8,
    paddingHorizontal: 8,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.border,
  },
  chartWrapperSpaced: { marginTop: 12 },
  chartHeader: { width: '100%', paddingHorizontal: 6, paddingTop: 8, marginBottom: 8 },
  chartTitle: { fontSize: 16, fontWeight: '700', color: colors.ink },
  chartSubtitle: { marginTop: 4, fontSize: 12, color: colors.subtle },
  balanceChartCard: { marginTop: 8 },
  analyticsRadarCard: { marginTop: 12 },
  streakCard: {
    marginTop: 10,
    backgroundColor: colors.surface,
    borderRadius: 22,
    padding: 16,
    borderWidth: 1,
    shadowColor: colors.shadow,
    shadowOpacity: 0.05,
    shadowRadius: 10,
    elevation: 2,
  },
  streakHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  streakTitle: { color: colors.ink, fontSize: 18, fontWeight: '700' },
  streakSubtitle: { marginTop: 4, color: colors.subtle, fontSize: 12 },
  streakBadge: {
    minWidth: 74,
    borderRadius: 18,
    paddingVertical: 10,
    paddingHorizontal: 12,
    alignItems: 'center',
  },
  streakBadgeNumber: { color: colors.surface, fontSize: 22, fontWeight: '800' },
  streakBadgeLabel: { color: colors.surface, fontSize: 11, fontWeight: '700' },
  streakMetaRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 14,
    marginBottom: 14,
  },
  streakMeta: { color: colors.muted, fontSize: 12 },
  recentTrackRow: { flexDirection: 'row', justifyContent: 'space-between' },
  recentTrackDot: {
    width: 38,
    height: 38,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  recentTrackDotDone: { backgroundColor: '#ffd166' },
  recentTrackDotMissed: { backgroundColor: colors.border },
  recentTrackDotToday: { borderWidth: 2, borderColor: '#7fd0ff' },
  recentTrackLabel: { color: colors.muted, fontSize: 12, fontWeight: '700' },
  recentTrackLabelDone: { color: '#7a3e00' },
  placeholder: { marginTop: 8, fontSize: 13, color: colors.muted },
});
