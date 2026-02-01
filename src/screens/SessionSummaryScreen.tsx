import React, { useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, SafeAreaView } from 'react-native';
import learningService from '../services/learningService';
import { uiLogger } from '../utils/logger';

interface SessionSummaryScreenProps {
  navigation: any;
  route: {
    params: {
      stats: {
        again: number;
        hard: number;
        good: number;
        easy: number;
        totalCards: number;
        timeSpent?: number;
      };
    };
  };
}

export const SessionSummaryScreen: React.FC<SessionSummaryScreenProps> = ({
  navigation,
  route,
}) => {
  const { stats } = route.params;
  const { again, hard, good, easy, totalCards, timeSpent = 0 } = stats;

  useEffect(() => {
    // Enregistrer la session pour le streak et mettre à jour les challenges
    const recordSession = async () => {
      try {
        await learningService.recordSession(totalCards, timeSpent, 5); // Minimum 5 cartes pour compter

        // Mettre à jour les challenges actifs
        const challenges = await learningService.getAllChallenges();
        const activeChallenges = challenges.filter(c => c.active && !c.completed);

        for (const challenge of activeChallenges) {
          let progress = challenge.progress;

          if (challenge.type === 'streak') {
            const currentStreak = await learningService.getCurrentStreak();
            progress = currentStreak;
          } else if (challenge.type === 'cards') {
            // Compter les nouvelles cartes stabilisées cette semaine
            const weeklyProgress = await learningService.getWeeklyGoalProgress();
            if (weeklyProgress.type === 'cards') {
              progress = weeklyProgress.progress;
            }
          }

          await learningService.updateChallengeProgress(challenge.id, progress);
        }
      } catch (error) {
        uiLogger.error('Error recording session:', error);
      }
    };
    recordSession();
  }, [totalCards, timeSpent]);

  const successRate = totalCards > 0 ? (((good + easy) / totalCards) * 100).toFixed(1) : '0.0';
  const goodPlusEasy = good + easy;

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.content}>
        <Text style={styles.title}>Session terminée !</Text>

        <View style={styles.statsContainer}>
          <Text style={styles.statsTitle}>Résumé de la session</Text>

          <View style={styles.statRow}>
            <Text style={styles.statLabel}>Cartes révisées :</Text>
            <Text style={styles.statValue}>{totalCards}</Text>
          </View>

          <View style={styles.statRow}>
            <Text style={styles.statLabel}>Taux de succès :</Text>
            <Text style={styles.statValue}>{successRate}%</Text>
          </View>

          {timeSpent > 0 && (
            <View style={styles.statRow}>
              <Text style={styles.statLabel}>Temps passé :</Text>
              <Text style={styles.statValue}>{Math.round(timeSpent / 60)} min</Text>
            </View>
          )}

          <View style={styles.ratingsContainer}>
            <View style={[styles.ratingItem, styles.again]}>
              <Text style={styles.ratingCount}>{again}</Text>
              <Text style={styles.ratingLabel}>Again</Text>
            </View>
            <View style={[styles.ratingItem, styles.hard]}>
              <Text style={styles.ratingCount}>{hard}</Text>
              <Text style={styles.ratingLabel}>Hard</Text>
            </View>
            <View style={[styles.ratingItem, styles.good]}>
              <Text style={styles.ratingCount}>{good}</Text>
              <Text style={styles.ratingLabel}>Good</Text>
            </View>
            <View style={[styles.ratingItem, styles.easy]}>
              <Text style={styles.ratingCount}>{easy}</Text>
              <Text style={styles.ratingLabel}>Easy</Text>
            </View>
          </View>

          <View style={styles.successSummary}>
            <Text style={styles.successText}>
              {goodPlusEasy} carte{goodPlusEasy !== 1 ? 's' : ''} réussie
              {goodPlusEasy !== 1 ? 's' : ''} sur {totalCards}
            </Text>
          </View>
        </View>

        <TouchableOpacity style={styles.button} onPress={() => navigation.navigate('Home')}>
          <Text style={styles.buttonText}>Retour à l'accueil</Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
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
  statsContainer: {
    backgroundColor: '#fff',
    padding: 20,
    borderRadius: 15,
    marginBottom: 30,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 6,
    elevation: 4,
  },
  statsTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    textAlign: 'center',
    marginBottom: 20,
    color: '#333',
  },
  statRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
  },
  statLabel: {
    fontSize: 18,
    color: '#666',
  },
  statValue: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
  },
  ratingsContainer: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginTop: 20,
    marginBottom: 20,
  },
  ratingItem: {
    alignItems: 'center',
    padding: 10,
    borderRadius: 8,
    minWidth: 70,
  },
  again: { backgroundColor: '#ff3b30' },
  hard: { backgroundColor: '#ff9500' },
  good: { backgroundColor: '#34c759' },
  easy: { backgroundColor: '#007aff' },
  ratingCount: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#fff',
  },
  ratingLabel: {
    fontSize: 14,
    color: '#fff',
    marginTop: 5,
  },
  successSummary: {
    alignItems: 'center',
    marginTop: 10,
    paddingTop: 15,
    borderTopWidth: 1,
    borderTopColor: '#eee',
  },
  successText: {
    fontSize: 16,
    color: '#666',
    fontStyle: 'italic',
  },
  button: {
    backgroundColor: '#007AFF',
    padding: 18,
    borderRadius: 12,
    alignItems: 'center',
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
});
