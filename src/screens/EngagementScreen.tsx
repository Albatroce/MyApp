import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  SafeAreaView,
  ScrollView,
  Alert,
} from 'react-native';
import learningService from '../services/learningService';
import { EngagementStats } from '../types/Learning';
import { getStreakLevel } from '../utils/streakLevels';
import { uiLogger } from '../utils/logger';
import { EngagementScreenProps } from '../navigation/types';

export const EngagementScreen: React.FC<EngagementScreenProps> = ({ navigation }) => {
  const [stats, setStats] = useState<EngagementStats | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadStats();
  }, []);

  useEffect(() => {
    const unsubscribe = navigation.addListener('focus', () => {
      loadStats();
    });
    return unsubscribe;
  }, [navigation]);

  const loadStats = async () => {
    try {
      setLoading(true);
      const engagementStats = await learningService.getEngagementStats();
      setStats(engagementStats);
    } catch (error) {
      uiLogger.error('Error loading engagement stats:', error);
      Alert.alert('Erreur', 'Impossible de charger les statistiques');
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.content}>
          <Text style={styles.title}>Chargement...</Text>
        </View>
      </SafeAreaView>
    );
  }

  if (!stats) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.content}>
          <Text style={styles.title}>Aucune statistique disponible</Text>
          <TouchableOpacity style={styles.button} onPress={() => navigation.goBack()}>
            <Text style={styles.buttonText}>Retour</Text>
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
          <Text style={styles.title}>Mon engagement</Text>

          {/* Streak */}
          <View style={styles.card}>
            {(() => {
              const streakLevel = getStreakLevel(stats.currentStreak);
              return (
                <>
                  <Text style={[styles.cardTitle, { color: streakLevel.color }]}>
                    {streakLevel.emoji} Streak actuel
                  </Text>
                  <Text style={[styles.streakValue, { color: streakLevel.color }]}>
                    {stats.currentStreak} jour{stats.currentStreak > 1 ? 's' : ''}
                  </Text>
                  <Text style={[styles.streakVerbatim, { color: streakLevel.color }]}>
                    {streakLevel.verbatim}
                  </Text>
                  <Text style={styles.cardSubtitle}>
                    Meilleur streak: {stats.longestStreak} jours
                  </Text>
                </>
              );
            })()}
          </View>

          {/* Objectif hebdomadaire */}
          {stats.weeklyGoalValue > 0 && (
            <View style={styles.card}>
              <Text style={styles.cardTitle}>Objectif hebdomadaire</Text>
              <Text style={styles.goalText}>
                {stats.weeklyGoalProgress.toFixed(0)}% (
                {stats.weeklyGoalType === 'cards'
                  ? stats.last7Days.reduce((sum, d) => sum + d.cards, 0)
                  : stats.last7Days.reduce((sum, d) => sum + d.minutes, 0)}{' '}
                / {stats.weeklyGoalValue} {stats.weeklyGoalType === 'cards' ? 'cartes' : 'min'})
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

          {/* Statistiques globales */}
          <View style={styles.card}>
            <Text style={styles.cardTitle}>Statistiques globales</Text>
            <View style={styles.statRow}>
              <Text style={styles.statLabel}>Total de minutes:</Text>
              <Text style={styles.statValue}>{stats.totalMinutes} min</Text>
            </View>
            <View style={styles.statRow}>
              <Text style={styles.statLabel}>Moyenne quotidienne (7j):</Text>
              <Text style={styles.statValue}>{weeklyAverage.toFixed(1)} cartes</Text>
            </View>
            <View style={styles.statRow}>
              <Text style={styles.statLabel}>Défis complétés:</Text>
              <Text style={styles.statValue}>{stats.challengesCompleted}</Text>
            </View>
          </View>

          {/* Meilleure performance */}
          {stats.bestDayCards > 0 && (
            <View style={styles.card}>
              <Text style={styles.cardTitle}>🌟 Meilleure performance</Text>
              <Text style={styles.bestDayText}>{stats.bestDayCards} cartes révisées</Text>
              {stats.bestDayDate && (
                <Text style={styles.bestDayDate}>
                  Le {new Date(stats.bestDayDate).toLocaleDateString('fr-FR')}
                </Text>
              )}
            </View>
          )}

          {/* Heatmap des 7 derniers jours */}
          <View style={styles.card}>
            <Text style={styles.cardTitle}>7 derniers jours</Text>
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

          <TouchableOpacity style={styles.button} onPress={() => navigation.navigate('Challenges')}>
            <Text style={styles.buttonText}>Voir les défis</Text>
          </TouchableOpacity>

          <TouchableOpacity style={styles.backButton} onPress={() => navigation.goBack()}>
            <Text style={styles.backText}>Retour</Text>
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
});
