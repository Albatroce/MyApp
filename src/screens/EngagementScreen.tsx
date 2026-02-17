import React, { useCallback, useEffect, useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import learningService from '../services/learningService';
import { EngagementStats } from '../types/Learning';
import { getStreakLevel } from '../utils/streakLevels';
import { uiLogger } from '../utils/logger';
import { EngagementScreenProps } from '../navigation/types';
import { useTranslation } from 'react-i18next';

interface RetentionData {
  rate: number;
  totalReviews: number;
}

interface ForecastData {
  date: string;
  dueCards: number;
}

interface RatingDistribution {
  again: number;
  hard: number;
  good: number;
  easy: number;
}

interface TimeOfDayData {
  morning: number;
  afternoon: number;
  evening: number;
  night: number;
}

interface TagStat {
  tag: string;
  total: number;
  successRate: number;
  avgStability: number;
}

export const EngagementScreen: React.FC<EngagementScreenProps> = ({ navigation }) => {
  const { t } = useTranslation();
  const [stats, setStats] = useState<EngagementStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [retentionData, setRetentionData] = useState<RetentionData | null>(null);
  const [forecast, setForecast] = useState<ForecastData[]>([]);
  // E06 Analytics
  const [ratingDistribution, setRatingDistribution] = useState<RatingDistribution | null>(null);
  const [timeOfDay, setTimeOfDay] = useState<TimeOfDayData | null>(null);
  const [tagStats, setTagStats] = useState<TagStat[]>([]);
  const [cardsToReinforce, setCardsToReinforce] = useState<
    Array<{ id: string; question: string; stability: number; deckName: string }>
  >([]);

  const loadStats = useCallback(async () => {
    try {
      setLoading(true);
      const [engagementStats, retention, forecastData, ratings, timeData, tags, reinforce] =
        await Promise.all([
          learningService.getEngagementStats(),
          learningService.getGlobalRetentionRate(),
          learningService.getReviewLoadForecast(7),
          learningService.getRatingDistribution(),
          learningService.getReviewsByTimeOfDay(),
          learningService.getStatsByTag(),
          learningService.getCardsToReinforce(5),
        ]);
      setStats(engagementStats);
      setRetentionData(retention);
      setForecast(forecastData);
      setRatingDistribution(ratings);
      setTimeOfDay(timeData);
      setTagStats(tags);
      setCardsToReinforce(reinforce);
    } catch (error) {
      uiLogger.error('Error loading engagement stats:', error);
      Alert.alert(t('common.error'), t('engagement.loadError'));
    } finally {
      setLoading(false);
    }
  }, [t]);

  useEffect(() => {
    loadStats();
  }, [loadStats]);

  useEffect(() => {
    const unsubscribe = navigation.addListener('focus', () => {
      loadStats();
    });
    return unsubscribe;
  }, [navigation, loadStats]);

  if (loading) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.content}>
          <Text style={styles.title}>{t('common.loading')}</Text>
        </View>
      </SafeAreaView>
    );
  }

  if (!stats) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.content}>
          <Text style={styles.title}>{t('engagement.noStats')}</Text>
          <TouchableOpacity style={styles.button} onPress={() => navigation.goBack()}>
            <Text style={styles.buttonText}>{t('common.back')}</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  const weeklyAverage = stats.last7Days.reduce((sum, day) => sum + day.cards, 0) / 7;

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.scrollContent}>
        <View style={styles.content}>
          <Text style={styles.title}>{t('engagement.title')}</Text>

          {/* Streak */}
          <View style={styles.card}>
            {(() => {
              const streakLevel = getStreakLevel(stats.currentStreak);
              return (
                <>
                  <Text style={[styles.cardTitle, { color: streakLevel.color }]}>
                    {streakLevel.emoji} {t('engagement.currentStreak')}
                  </Text>
                  <Text style={[styles.streakValue, { color: streakLevel.color }]}>
                    {t('engagement.streakDays', { count: stats.currentStreak })}
                  </Text>
                  <Text style={[styles.streakVerbatim, { color: streakLevel.color }]}>
                    {streakLevel.verbatim}
                  </Text>
                  <Text style={styles.cardSubtitle}>
                    {t('engagement.bestStreak', { count: stats.longestStreak })}
                  </Text>
                </>
              );
            })()}
          </View>

          {/* Objectif hebdomadaire */}
          {stats.weeklyGoalValue > 0 && (
            <View style={styles.card}>
              <Text style={styles.cardTitle}>{t('engagement.weeklyGoal')}</Text>
              <Text style={styles.goalText}>
                {stats.weeklyGoalProgress.toFixed(0)}% (
                {stats.weeklyGoalType === 'cards'
                  ? stats.last7Days.reduce((sum, d) => sum + d.cards, 0)
                  : stats.last7Days.reduce((sum, d) => sum + d.minutes, 0)}{' '}
                / {stats.weeklyGoalValue}{' '}
                {stats.weeklyGoalType === 'cards' ? t('engagement.cardsLabel') : 'min'})
              </Text>
              <View style={styles.progressBar}>
                <View
                  style={[
                    styles.progressFill,
                    { width: `${Math.min(stats.weeklyGoalProgress, 100)}%` },
                  ]}
                />
              </View>
            </View>
          )}

          {/* E06-3: Taux de rétention global */}
          {retentionData && retentionData.totalReviews > 0 && (
            <View style={styles.card} testID="retention-card">
              <Text style={styles.cardTitle}>{t('engagement.retentionRate')}</Text>
              <Text
                style={[
                  styles.retentionValue,
                  {
                    color:
                      retentionData.rate >= 70
                        ? '#34c759'
                        : retentionData.rate >= 50
                        ? '#ff9500'
                        : '#ff3b30',
                  },
                ]}>
                {retentionData.rate}%
              </Text>
              <Text style={styles.cardSubtitle}>
                {t('engagement.reviewsAnalyzed', { count: retentionData.totalReviews })}
              </Text>
            </View>
          )}

          {/* E06-5: Prévision de charge */}
          {forecast.length > 0 && (
            <View style={styles.card} testID="forecast-card">
              <Text style={styles.cardTitle}>{t('engagement.forecast')}</Text>
              <View style={styles.forecastContainer}>
                {forecast.slice(0, 5).map((day, index) => {
                  const isToday = index === 0;
                  const dayLabel = isToday
                    ? t('engagement.today')
                    : index === 1
                    ? t('engagement.tomorrow')
                    : new Date(day.date).toLocaleDateString('fr-FR', { weekday: 'short' });
                  return (
                    <View key={day.date} style={styles.forecastDay}>
                      <Text style={[styles.forecastLabel, isToday && styles.forecastLabelToday]}>
                        {dayLabel}
                      </Text>
                      <Text
                        style={[
                          styles.forecastValue,
                          day.dueCards > 20 && styles.forecastValueHigh,
                        ]}>
                        {day.dueCards}
                      </Text>
                      <Text style={styles.forecastUnit}>{t('engagement.cardsLabel')}</Text>
                    </View>
                  );
                })}
              </View>
            </View>
          )}

          {/* Statistiques globales */}
          <View style={styles.card}>
            <Text style={styles.cardTitle}>{t('engagement.globalStats')}</Text>
            <View style={styles.statRow}>
              <Text style={styles.statLabel}>{t('engagement.totalMinutes')}</Text>
              <Text style={styles.statValue}>{stats.totalMinutes} min</Text>
            </View>
            <View style={styles.statRow}>
              <Text style={styles.statLabel}>{t('engagement.dailyAverage')}</Text>
              <Text style={styles.statValue}>
                {weeklyAverage.toFixed(1)} {t('engagement.cardsLabel')}
              </Text>
            </View>
            <View style={styles.statRow}>
              <Text style={styles.statLabel}>{t('engagement.challengesCompleted')}</Text>
              <Text style={styles.statValue}>{stats.challengesCompleted}</Text>
            </View>
          </View>

          {/* Meilleure performance */}
          {stats.bestDayCards > 0 && (
            <View style={styles.card}>
              <Text style={styles.cardTitle}>{t('engagement.bestDay')}</Text>
              <Text style={styles.bestDayText}>
                {t('engagement.bestDayValue', {
                  count: stats.bestDayCards,
                  date: stats.bestDayDate
                    ? new Date(stats.bestDayDate).toLocaleDateString('fr-FR')
                    : '',
                })}
              </Text>
            </View>
          )}

          {/* E06-T01: Rating distribution histogram */}
          {ratingDistribution &&
            ratingDistribution.again +
              ratingDistribution.hard +
              ratingDistribution.good +
              ratingDistribution.easy >
              0 && (
              <View style={styles.card} testID="rating-distribution-card">
                <Text style={styles.cardTitle}>{t('engagement.ratingDistribution')}</Text>
                {(() => {
                  const total =
                    ratingDistribution.again +
                    ratingDistribution.hard +
                    ratingDistribution.good +
                    ratingDistribution.easy;
                  const bars: { label: string; value: number; color: string }[] = [
                    { label: 'Again', value: ratingDistribution.again, color: '#ff3b30' },
                    { label: 'Hard', value: ratingDistribution.hard, color: '#ff9500' },
                    { label: 'Good', value: ratingDistribution.good, color: '#34c759' },
                    { label: 'Easy', value: ratingDistribution.easy, color: '#007AFF' },
                  ];
                  return (
                    <View style={styles.histogramContainer}>
                      {bars.map(bar => (
                        <View key={bar.label} style={styles.histogramRow}>
                          <Text style={styles.histogramLabel}>{bar.label}</Text>
                          <View style={styles.histogramBarBg}>
                            <View
                              style={[
                                styles.histogramBarFill,
                                {
                                  width: `${total > 0 ? (bar.value / total) * 100 : 0}%`,
                                  backgroundColor: bar.color,
                                },
                              ]}
                            />
                          </View>
                          <Text style={styles.histogramValue}>{bar.value}</Text>
                        </View>
                      ))}
                    </View>
                  );
                })()}
              </View>
            )}

          {/* E06-T10: Reviews by time of day */}
          {timeOfDay &&
            timeOfDay.morning + timeOfDay.afternoon + timeOfDay.evening + timeOfDay.night > 0 && (
              <View style={styles.card} testID="time-of-day-card">
                <Text style={styles.cardTitle}>{t('engagement.reviewHours')}</Text>
                {(() => {
                  const total =
                    timeOfDay.morning + timeOfDay.afternoon + timeOfDay.evening + timeOfDay.night;
                  const periods = [
                    {
                      label: `${t('engagement.morning')} (6-12h)`,
                      value: timeOfDay.morning,
                      icon: '🌅',
                    },
                    {
                      label: `${t('engagement.afternoon')} (12-18h)`,
                      value: timeOfDay.afternoon,
                      icon: '☀️',
                    },
                    {
                      label: `${t('engagement.evening')} (18-22h)`,
                      value: timeOfDay.evening,
                      icon: '🌆',
                    },
                    {
                      label: `${t('engagement.night')} (22-6h)`,
                      value: timeOfDay.night,
                      icon: '🌙',
                    },
                  ];
                  return (
                    <View style={styles.histogramContainer}>
                      {periods.map(p => (
                        <View key={p.label} style={styles.histogramRow}>
                          <Text style={styles.timeOfDayLabel}>
                            {p.icon} {p.label}
                          </Text>
                          <View style={styles.histogramBarBg}>
                            <View
                              style={[
                                styles.histogramBarFill,
                                {
                                  width: `${total > 0 ? (p.value / total) * 100 : 0}%`,
                                  backgroundColor: '#5856d6',
                                },
                              ]}
                            />
                          </View>
                          <Text style={styles.histogramValue}>{p.value}</Text>
                        </View>
                      ))}
                    </View>
                  );
                })()}
              </View>
            )}

          {/* E06-T11: Stats by tag */}
          {tagStats.length > 0 && (
            <View style={styles.card} testID="tag-stats-card">
              <Text style={styles.cardTitle}>{t('engagement.tagStats')}</Text>
              {tagStats.slice(0, 10).map(ts => (
                <View key={ts.tag} style={styles.tagStatRow}>
                  <View style={styles.tagStatHeader}>
                    <Text style={styles.tagStatName}>{ts.tag}</Text>
                    <Text style={styles.tagStatCount}>
                      {ts.total} {t('engagement.cardsLabel')}
                    </Text>
                  </View>
                  <View style={styles.tagStatBars}>
                    <View style={styles.tagStatBarBg}>
                      <View
                        style={[
                          styles.tagStatBarFill,
                          {
                            width: `${ts.successRate}%`,
                            backgroundColor:
                              ts.successRate >= 70
                                ? '#34c759'
                                : ts.successRate >= 50
                                ? '#ff9500'
                                : '#ff3b30',
                          },
                        ]}
                      />
                    </View>
                    <Text style={styles.tagStatPercent}>{ts.successRate.toFixed(0)}%</Text>
                  </View>
                </View>
              ))}
            </View>
          )}

          {/* Heatmap des 7 derniers jours */}
          <View style={styles.card}>
            <Text style={styles.cardTitle}>{t('engagement.last7Days')}</Text>
            <View style={styles.heatmap}>
              {stats.last7Days.map((day, index) => {
                const intensity = day.cards > 0 ? Math.min(day.cards / 20, 1) : 0;
                return (
                  <View key={index} style={styles.heatmapDay}>
                    <View
                      style={[
                        styles.heatmapCell,
                        {
                          backgroundColor:
                            intensity > 0 ? `rgba(52, 199, 89, ${0.3 + intensity * 0.7})` : '#eee',
                        },
                      ]}
                    />
                    <Text style={styles.heatmapLabel}>
                      {new Date(day.date).toLocaleDateString('fr-FR', { weekday: 'short' })}
                    </Text>
                    <Text style={styles.heatmapValue}>{day.cards}</Text>
                  </View>
                );
              })}
            </View>
          </View>

          {/* E06-T09: Reinforce recommendations */}
          {cardsToReinforce.length > 0 && (
            <View style={styles.card} testID="reinforce-card">
              <Text style={styles.cardTitle}>{t('engagement.reinforce')}</Text>
              <Text style={styles.cardSubtitle}>{t('engagement.reinforceSubtitle')}</Text>
              {cardsToReinforce.map(card => (
                <TouchableOpacity
                  key={card.id}
                  style={styles.reinforceItem}
                  onPress={() => navigation.navigate('CardDetail', { cardId: card.id })}
                  testID={`reinforce-${card.id}`}>
                  <View style={styles.reinforceContent}>
                    <Text style={styles.reinforceQuestion} numberOfLines={1}>
                      {card.question}
                    </Text>
                    <Text style={styles.reinforceDeck}>{card.deckName}</Text>
                  </View>
                  <Text style={styles.reinforceStability}>
                    {t('engagement.stability', { value: card.stability.toFixed(1) })}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          )}

          {/* E06-T03: Forgetting curve visualization */}
          {retentionData && retentionData.totalReviews > 0 && (
            <View style={styles.card} testID="forgetting-curve-card">
              <Text style={styles.cardTitle}>{t('engagement.forgettingCurve')}</Text>
              <Text style={styles.cardSubtitle}>{t('engagement.forgettingCurveSubtitle')}</Text>
              <View style={styles.curveContainer}>
                {[0, 1, 2, 3, 5, 7, 14, 30].map((days, _index) => {
                  // Use average stability from retention data for the curve
                  const avgStability = retentionData.rate > 0 ? (retentionData.rate / 100) * 10 : 2;
                  const pRecall = Math.exp(-days / avgStability) * 100;
                  return (
                    <View key={days} style={styles.curvePoint}>
                      <View style={styles.curveBarContainer}>
                        <View
                          style={[
                            styles.curveBar,
                            {
                              height: `${pRecall}%`,
                              backgroundColor:
                                pRecall >= 70 ? '#34c759' : pRecall >= 50 ? '#ff9500' : '#ff3b30',
                            },
                          ]}
                        />
                      </View>
                      <Text style={styles.curveLabel}>{`${days}${t('engagement.daysLabel')}`}</Text>
                      <Text style={styles.curveValue}>{pRecall.toFixed(0)}%</Text>
                    </View>
                  );
                })}
              </View>
            </View>
          )}

          <TouchableOpacity style={styles.button} onPress={() => navigation.navigate('Challenges')}>
            <Text style={styles.buttonText}>{t('engagement.viewChallenges')}</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.button, styles.leechesButton]}
            onPress={() => navigation.navigate('Leeches')}
            testID="leeches-button">
            <Text style={styles.buttonText}>{t('engagement.leechCards')}</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.button, styles.searchButton]}
            onPress={() => navigation.navigate('CardSearch', {})}
            testID="search-button">
            <Text style={styles.buttonText}>{t('engagement.searchCards')}</Text>
          </TouchableOpacity>

          <TouchableOpacity style={styles.backButton} onPress={() => navigation.goBack()}>
            <Text style={styles.backText}>{t('common.back')}</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  scrollContent: {
    flexGrow: 1,
  },
  content: {
    flex: 1,
    padding: 20,
  },
  title: {
    fontSize: 32,
    fontWeight: 'bold',
    textAlign: 'center',
    marginBottom: 30,
    color: '#333',
  },
  card: {
    backgroundColor: '#fff',
    padding: 20,
    borderRadius: 15,
    marginBottom: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 6,
    elevation: 4,
  },
  cardTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 10,
  },
  cardSubtitle: {
    fontSize: 14,
    color: '#666',
    marginTop: 5,
  },
  streakValue: {
    fontSize: 48,
    fontWeight: 'bold',
    textAlign: 'center',
    marginVertical: 10,
  },
  streakVerbatim: {
    fontSize: 14,
    textAlign: 'center',
    fontStyle: 'italic',
    marginBottom: 10,
  },
  goalText: {
    fontSize: 18,
    color: '#333',
    marginBottom: 10,
  },
  progressBar: {
    height: 20,
    backgroundColor: '#eee',
    borderRadius: 10,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    backgroundColor: '#34c759',
  },
  statRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
  },
  statLabel: {
    fontSize: 16,
    color: '#666',
  },
  statValue: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333',
  },
  bestDayText: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#ff9500',
    textAlign: 'center',
    marginVertical: 10,
  },
  bestDayDate: {
    fontSize: 14,
    color: '#666',
    textAlign: 'center',
  },
  heatmap: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginTop: 10,
  },
  heatmapDay: {
    alignItems: 'center',
  },
  heatmapCell: {
    width: 40,
    height: 40,
    borderRadius: 8,
    marginBottom: 5,
  },
  heatmapLabel: {
    fontSize: 12,
    color: '#666',
    marginBottom: 2,
  },
  heatmapValue: {
    fontSize: 12,
    fontWeight: 'bold',
    color: '#333',
  },
  button: {
    backgroundColor: '#007AFF',
    padding: 15,
    borderRadius: 10,
    alignItems: 'center',
    marginBottom: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 3,
  },
  buttonText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '600',
  },
  backButton: {
    alignItems: 'center',
    padding: 10,
  },
  backText: {
    color: '#007AFF',
    fontSize: 16,
  },
  // E06-3: Retention rate styles
  retentionValue: {
    fontSize: 48,
    fontWeight: 'bold',
    textAlign: 'center',
    marginVertical: 10,
  },
  // E06-5: Forecast styles
  forecastContainer: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginTop: 10,
  },
  forecastDay: {
    alignItems: 'center',
  },
  forecastLabel: {
    fontSize: 12,
    color: '#666',
    marginBottom: 5,
  },
  forecastLabelToday: {
    fontWeight: 'bold',
    color: '#007AFF',
  },
  forecastValue: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#333',
  },
  forecastValueHigh: {
    color: '#ff9500',
  },
  forecastUnit: {
    fontSize: 10,
    color: '#999',
  },
  // E06-T01: Histogram styles
  histogramContainer: {
    marginTop: 10,
  },
  histogramRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  histogramLabel: {
    width: 50,
    fontSize: 13,
    fontWeight: '600',
    color: '#333',
  },
  histogramBarBg: {
    flex: 1,
    height: 20,
    backgroundColor: '#f0f0f0',
    borderRadius: 4,
    overflow: 'hidden' as const,
    marginHorizontal: 8,
  },
  histogramBarFill: {
    height: '100%' as const,
    borderRadius: 4,
  },
  histogramValue: {
    width: 35,
    fontSize: 13,
    fontWeight: 'bold',
    color: '#333',
    textAlign: 'right' as const,
  },
  // E06-T10: Time of day styles
  timeOfDayLabel: {
    width: 130,
    fontSize: 12,
    color: '#333',
  },
  // E06-T11: Tag stats styles
  tagStatRow: {
    marginBottom: 12,
  },
  tagStatHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  tagStatName: {
    fontSize: 14,
    fontWeight: '600',
    color: '#333',
  },
  tagStatCount: {
    fontSize: 12,
    color: '#666',
  },
  tagStatBars: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  tagStatBarBg: {
    flex: 1,
    height: 12,
    backgroundColor: '#f0f0f0',
    borderRadius: 6,
    overflow: 'hidden' as const,
    marginRight: 8,
  },
  tagStatBarFill: {
    height: '100%' as const,
    borderRadius: 6,
  },
  tagStatPercent: {
    width: 35,
    fontSize: 12,
    fontWeight: 'bold',
    color: '#333',
    textAlign: 'right' as const,
  },
  // E06-T09: Reinforce styles
  reinforceItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  reinforceContent: {
    flex: 1,
  },
  reinforceQuestion: {
    fontSize: 14,
    color: '#333',
  },
  reinforceDeck: {
    fontSize: 11,
    color: '#999',
    marginTop: 2,
  },
  reinforceStability: {
    fontSize: 13,
    fontWeight: 'bold',
    color: '#ff9500',
    marginLeft: 8,
  },
  // E06-T03: Forgetting curve styles
  curveContainer: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'flex-end',
    height: 120,
    marginTop: 15,
  },
  curvePoint: {
    alignItems: 'center',
    flex: 1,
  },
  curveBarContainer: {
    height: 80,
    width: 16,
    backgroundColor: '#f0f0f0',
    borderRadius: 4,
    justifyContent: 'flex-end',
    overflow: 'hidden' as const,
  },
  curveBar: {
    width: '100%' as const,
    borderRadius: 4,
  },
  curveLabel: {
    fontSize: 10,
    color: '#666',
    marginTop: 4,
  },
  curveValue: {
    fontSize: 9,
    fontWeight: 'bold',
    color: '#333',
  },
  // Navigation buttons
  leechesButton: {
    backgroundColor: '#ff3b30',
  },
  searchButton: {
    backgroundColor: '#5856d6',
  },
});
