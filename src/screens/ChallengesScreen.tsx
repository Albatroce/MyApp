import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import learningService from '../services/learningService';
import { Challenge } from '../types/Learning';
import { uiLogger } from '../utils/logger';
import { ChallengesScreenProps } from '../navigation/types';
import { useTranslation } from 'react-i18next';

export const ChallengesScreen: React.FC<ChallengesScreenProps> = ({ navigation }) => {
  const { t } = useTranslation();
  const [challenges, setChallenges] = useState<Challenge[]>([]);
  const [loading, setLoading] = useState(true);

  const loadChallenges = async () => {
    try {
      setLoading(true);
      const allChallenges = await learningService.getAllChallenges();
      setChallenges(allChallenges);

      // Créer des défis par défaut s'il n'y en a pas
      if (allChallenges.length === 0) {
        await createDefaultChallenges();
        const updated = await learningService.getAllChallenges();
        setChallenges(updated);
      }
    } catch (_error) {
      uiLogger.error('Error loading challenges:', _error);
      Alert.alert(t('common.error'), t('challenges.loadError'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadChallenges();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const unsubscribe = navigation.addListener('focus', () => {
      loadChallenges();
    });
    return unsubscribe;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [navigation]);

  const createDefaultChallenges = async () => {
    const defaultChallenges = [
      {
        type: 'streak' as const,
        target: 3,
        description: "Réviser 3 jours d'affilée",
        active: true,
        progress: 0,
        completed: false,
        version: 1,
        isSynced: false,
      },
      {
        type: 'cards' as const,
        target: 20,
        description: 'Stabiliser 20 nouvelles cartes cette semaine',
        active: true,
        progress: 0,
        completed: false,
        version: 1,
        isSynced: false,
      },
      {
        type: 'streak' as const,
        target: 7,
        description: "Réviser 7 jours d'affilée",
        active: false,
        progress: 0,
        completed: false,
        version: 1,
        isSynced: false,
      },
    ];

    for (const challenge of defaultChallenges) {
      await learningService.createChallenge(challenge);
    }
  };

  const activateChallenge = async (challengeId: string) => {
    try {
      const challenge = challenges.find(c => c.id === challengeId);
      if (!challenge) return;

      await learningService.createChallenge({
        ...challenge,
        active: true,
      });
      loadChallenges();
    } catch {
      Alert.alert(t('common.error'), t('challenges.activateError'));
    }
  };

  if (loading) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.content}>
          <Text style={styles.title}>{t('common.loading')}</Text>
        </View>
      </SafeAreaView>
    );
  }

  const activeChallenges = challenges.filter(c => c.active && !c.completed);
  const completedChallenges = challenges.filter(c => c.completed);
  const availableChallenges = challenges.filter(c => !c.active && !c.completed);

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.scrollContent}>
        <View style={styles.content}>
          <Text style={styles.title}>{t('challenges.title')}</Text>

          {activeChallenges.length > 0 && (
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>{t('challenges.active')}</Text>
              {activeChallenges.map(challenge => (
                <View key={challenge.id} style={styles.challengeCard}>
                  <Text style={styles.challengeDescription}>{challenge.description}</Text>
                  <View style={styles.progressBar}>
                    <View
                      style={[
                        styles.progressFill,
                        {
                          width: `${Math.min((challenge.progress / challenge.target) * 100, 100)}%`,
                        },
                      ]}
                    />
                  </View>
                  <Text style={styles.progressText}>
                    {t('challenges.progress', {
                      progress: challenge.progress,
                      target: challenge.target,
                    })}
                  </Text>
                </View>
              ))}
            </View>
          )}

          {availableChallenges.length > 0 && (
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>{t('challenges.available')}</Text>
              {availableChallenges.map(challenge => (
                <TouchableOpacity
                  key={challenge.id}
                  style={styles.challengeCard}
                  onPress={() => activateChallenge(challenge.id)}>
                  <Text style={styles.challengeDescription}>{challenge.description}</Text>
                  <Text style={styles.activateText}>{t('challenges.activate')}</Text>
                </TouchableOpacity>
              ))}
            </View>
          )}

          {completedChallenges.length > 0 && (
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>{t('challenges.completed')}</Text>
              {completedChallenges.map(challenge => (
                <View key={challenge.id} style={[styles.challengeCard, styles.completedCard]}>
                  <Text style={styles.challengeDescription}>{challenge.description}</Text>
                  <Text style={styles.completedText}>{'✅ ' + t('challenges.completedLabel')}</Text>
                  {challenge.completedAt && (
                    <Text style={styles.completedDate}>
                      {t('challenges.completedDate', {
                        date: new Date(challenge.completedAt).toLocaleDateString('fr-FR'),
                      })}
                    </Text>
                  )}
                </View>
              ))}
            </View>
          )}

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
  section: {
    marginBottom: 30,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 15,
  },
  challengeCard: {
    backgroundColor: '#fff',
    padding: 20,
    borderRadius: 15,
    marginBottom: 15,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 6,
    elevation: 4,
  },
  completedCard: {
    opacity: 0.7,
  },
  challengeDescription: {
    fontSize: 18,
    fontWeight: '600',
    color: '#333',
    marginBottom: 15,
  },
  progressBar: {
    height: 10,
    backgroundColor: '#eee',
    borderRadius: 5,
    overflow: 'hidden',
    marginBottom: 10,
  },
  progressFill: {
    height: '100%',
    backgroundColor: '#34c759',
  },
  progressText: {
    fontSize: 14,
    color: '#666',
    textAlign: 'center',
  },
  activateText: {
    fontSize: 16,
    color: '#007AFF',
    textAlign: 'center',
    marginTop: 10,
  },
  completedText: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#34c759',
    textAlign: 'center',
    marginTop: 10,
  },
  completedDate: {
    fontSize: 14,
    color: '#666',
    textAlign: 'center',
    marginTop: 5,
  },
  backButton: {
    alignItems: 'center',
    padding: 10,
    marginTop: 20,
  },
  backText: {
    color: '#007AFF',
    fontSize: 16,
  },
});
