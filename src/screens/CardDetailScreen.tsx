import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Alert, Image, ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';
import learningService from '../services/learningService';
import { Card } from '../types/Learning';
import { fsrs } from '../utils/scheduler';
import { CardDetailScreenProps } from '../navigation/types';

export const CardDetailScreen: React.FC<CardDetailScreenProps> = ({ navigation, route }) => {
  const { t } = useTranslation();
  const { cardId } = route.params;
  const [card, setCard] = useState<Card | null>(null);
  const [showAnswer, setShowAnswer] = useState(false);
  const [isReversed, setIsReversed] = useState(false);
  const [loading, setLoading] = useState(true);

  const loadCard = async () => {
    try {
      const cardData = await learningService.getCardById(cardId);
      if (cardData) {
        setCard(cardData);
      }
    } catch {
      Alert.alert(t('common.error'), t('card.loadError'));
      navigation.goBack();
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadCard();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const toggleCard = () => {
    setShowAnswer(!showAnswer);
  };

  // US: Afficher la carte dans l'autre sens
  const reverseCard = () => {
    setIsReversed(!isReversed);
    setShowAnswer(false);
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'new':
        return '#007AFF';
      case 'learning':
        return '#FF9500';
      case 'review':
        return '#34C759';
      case 'leech':
        return '#FF3B30';
      default:
        return '#666';
    }
  };

  const getStatusLabel = (status: string) => {
    switch (status) {
      case 'new':
        return t('card.status.new');
      case 'learning':
        return t('card.status.learning');
      case 'review':
        return t('card.status.review');
      case 'leech':
        return t('card.status.leech');
      default:
        return status;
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

  if (!card) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.content}>
          <Text style={styles.title}>{t('card.notFound')}</Text>
        </View>
      </SafeAreaView>
    );
  }

  // Déterminer le contenu à afficher selon le sens
  const displayQuestion = isReversed ? card.answer : card.question;
  const displayAnswer = isReversed ? card.question : card.answer;
  const displayLabel = isReversed
    ? showAnswer
      ? t('card.question')
      : t('card.answer')
    : showAnswer
    ? t('card.answer')
    : t('card.question');

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView style={styles.scrollView}>
        <View style={styles.content}>
          <Text style={styles.title}>{t('card.title')}</Text>

          {/* Statut de la carte avec badge coloré */}
          <View style={[styles.statusBadge, { backgroundColor: getStatusColor(card.status) }]}>
            <Text style={styles.statusText}>{getStatusLabel(card.status)}</Text>
          </View>

          {/* Direction de test */}
          {card.direction && (
            <View style={styles.directionBadge}>
              <Text style={styles.directionText}>
                {t('card.direction.label')}:{' '}
                {card.direction === 'recto'
                  ? t('card.directionDisplay.recto')
                  : card.direction === 'verso'
                  ? t('card.directionDisplay.verso')
                  : t('card.directionDisplay.both')}
              </Text>
            </View>
          )}

          <TouchableOpacity style={styles.cardContainer} onPress={toggleCard}>
            <View style={styles.card}>
              <Text style={styles.cardLabel}>{displayLabel}</Text>
              <Text style={styles.cardText}>{showAnswer ? displayAnswer : displayQuestion}</Text>

              {/* Affichage de l'image si présente */}
              {card.image && (
                <Image source={{ uri: card.image }} style={styles.cardImage} resizeMode="contain" />
              )}
            </View>
          </TouchableOpacity>

          <Text style={styles.instruction}>
            {showAnswer ? t('card.tapToHide') : t('card.tapToShow')}
          </Text>

          {/* US: Bouton "Afficher la carte dans l'autre sens" */}
          <TouchableOpacity style={styles.reverseButton} onPress={reverseCard}>
            <Text style={styles.reverseButtonText}>{t('card.reverseCard')}</Text>
          </TouchableOpacity>

          {/* Tags en badges */}
          {card.tags.length > 0 && (
            <View style={styles.tagsContainer}>
              <Text style={styles.tagsLabel}>{t('card.tags')}:</Text>
              <View style={styles.tagsRow}>
                {card.tags.map((tag, index) => (
                  <View key={index} style={styles.tagBadge}>
                    <Text style={styles.tagText}>{tag}</Text>
                  </View>
                ))}
              </View>
            </View>
          )}

          {/* E06-T04 & E06-T05: FSRS statistics */}
          <View style={styles.fsrsContainer} testID="fsrs-stats">
            <Text style={styles.fsrsTitle}>{t('card.fsrs.title')}</Text>
            <View style={styles.fsrsRow}>
              <Text style={styles.fsrsLabel}>{t('card.fsrs.stability')} :</Text>
              <Text style={styles.fsrsValue}>{card.stability.toFixed(2)}</Text>
            </View>
            <View style={styles.fsrsRow}>
              <Text style={styles.fsrsLabel}>{t('card.fsrs.difficulty')} :</Text>
              <Text style={styles.fsrsValue}>{card.difficulty.toFixed(2)}</Text>
            </View>
            <View style={styles.fsrsRow}>
              <Text style={styles.fsrsLabel}>{t('card.fsrs.interval')} :</Text>
              <Text style={styles.fsrsValue}>
                {card.interval} {card.interval !== 1 ? t('card.fsrs.days') : t('card.fsrs.day')}
              </Text>
            </View>
            <View style={styles.fsrsRow}>
              <Text style={styles.fsrsLabel}>{t('card.fsrs.recall')} :</Text>
              <Text
                style={[
                  styles.fsrsValue,
                  {
                    color:
                      fsrs.calculateRecallProbability(card.stability, card.nextDue) >= 0.7
                        ? '#34c759'
                        : '#ff9500',
                  },
                ]}>
                {(fsrs.calculateRecallProbability(card.stability, card.nextDue) * 100).toFixed(1)}%
              </Text>
            </View>
            <View style={styles.fsrsRow}>
              <Text style={styles.fsrsLabel}>{t('card.fsrs.nextReview')} :</Text>
              <Text style={styles.fsrsValue}>
                {new Date(card.nextDue).toLocaleDateString('fr-FR')}
              </Text>
            </View>
          </View>

          <TouchableOpacity
            style={styles.editButton}
            onPress={() => navigation.navigate('EditCard', { cardId })}>
            <Text style={styles.editButtonText}>{t('card.editButton')}</Text>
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
  scrollView: {
    flex: 1,
  },
  content: {
    padding: 20,
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    textAlign: 'center',
    marginBottom: 20,
    color: '#333',
  },
  statusBadge: {
    alignSelf: 'center',
    paddingHorizontal: 15,
    paddingVertical: 6,
    borderRadius: 15,
    marginBottom: 15,
  },
  statusText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: 'bold',
  },
  directionBadge: {
    alignSelf: 'center',
    backgroundColor: '#e3f2fd',
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 12,
    marginBottom: 15,
  },
  directionText: {
    color: '#2196F3',
    fontSize: 12,
  },
  cardContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    marginVertical: 20,
  },
  card: {
    backgroundColor: '#fff',
    padding: 30,
    borderRadius: 15,
    width: '100%',
    minHeight: 200,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 5,
  },
  cardLabel: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#666',
    marginBottom: 15,
  },
  cardText: {
    fontSize: 20,
    textAlign: 'center',
    color: '#333',
    lineHeight: 28,
  },
  cardImage: {
    width: '100%',
    height: 200,
    marginTop: 15,
    borderRadius: 10,
  },
  instruction: {
    textAlign: 'center',
    fontSize: 16,
    color: '#666',
    marginBottom: 15,
  },
  reverseButton: {
    backgroundColor: '#34C759',
    padding: 15,
    borderRadius: 10,
    alignItems: 'center',
    marginBottom: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 3,
  },
  reverseButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  tagsContainer: {
    backgroundColor: '#fff',
    padding: 15,
    borderRadius: 10,
    marginBottom: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  tagsLabel: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 10,
  },
  tagsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  tagBadge: {
    backgroundColor: '#007AFF',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 15,
  },
  tagText: {
    color: '#fff',
    fontSize: 14,
  },
  // E06-T04 & E06-T05: FSRS stats styles
  fsrsContainer: {
    backgroundColor: '#fff',
    padding: 15,
    borderRadius: 10,
    marginBottom: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  fsrsTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 10,
  },
  fsrsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 6,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  fsrsLabel: {
    fontSize: 14,
    color: '#666',
  },
  fsrsValue: {
    fontSize: 14,
    fontWeight: '600',
    color: '#333',
  },
  editButton: {
    backgroundColor: '#34C759',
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
  editButtonText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '600',
  },
  backButton: {
    alignItems: 'center',
    marginBottom: 20,
  },
  backText: {
    color: '#007AFF',
    fontSize: 16,
  },
});
