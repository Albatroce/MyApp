import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  SafeAreaView,
  Alert,
  Image,
  ScrollView,
} from 'react-native';
import learningService from '../services/learningService';
import { Card } from '../types/Learning';

interface CardDetailScreenProps {
  navigation: any;
  route: { params: { cardId: string } };
}

export const CardDetailScreen: React.FC<CardDetailScreenProps> = ({ navigation, route }) => {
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
      Alert.alert('Erreur', 'Impossible de charger la carte');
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
        return 'Nouvelle';
      case 'learning':
        return 'Apprentissage';
      case 'review':
        return 'Révision';
      case 'leech':
        return 'Leech';
      default:
        return status;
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

  if (!card) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.content}>
          <Text style={styles.title}>Carte non trouvée</Text>
        </View>
      </SafeAreaView>
    );
  }

  // Déterminer le contenu à afficher selon le sens
  const displayQuestion = isReversed ? card.answer : card.question;
  const displayAnswer = isReversed ? card.question : card.answer;
  const displayLabel = isReversed
    ? showAnswer
      ? 'Question'
      : 'Réponse'
    : showAnswer
    ? 'Réponse'
    : 'Question';

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView style={styles.scrollView}>
        <View style={styles.content}>
          <Text style={styles.title}>Carte</Text>

          {/* Statut de la carte avec badge coloré */}
          <View style={[styles.statusBadge, { backgroundColor: getStatusColor(card.status) }]}>
            <Text style={styles.statusText}>{getStatusLabel(card.status)}</Text>
          </View>

          {/* Direction de test */}
          {card.direction && (
            <View style={styles.directionBadge}>
              <Text style={styles.directionText}>
                Direction:{' '}
                {card.direction === 'recto'
                  ? 'Recto'
                  : card.direction === 'verso'
                  ? 'Verso'
                  : 'Les deux'}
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
            Appuyez sur la carte pour {showAnswer ? 'voir la question' : 'voir la réponse'}
          </Text>

          {/* US: Bouton "Afficher la carte dans l'autre sens" */}
          <TouchableOpacity style={styles.reverseButton} onPress={reverseCard}>
            <Text style={styles.reverseButtonText}>Afficher la carte dans l'autre sens</Text>
          </TouchableOpacity>

          {/* Tags en badges */}
          {card.tags.length > 0 && (
            <View style={styles.tagsContainer}>
              <Text style={styles.tagsLabel}>Tags:</Text>
              <View style={styles.tagsRow}>
                {card.tags.map((tag, index) => (
                  <View key={index} style={styles.tagBadge}>
                    <Text style={styles.tagText}>{tag}</Text>
                  </View>
                ))}
              </View>
            </View>
          )}

          <TouchableOpacity
            style={styles.editButton}
            onPress={() => navigation.navigate('EditCard', { cardId })}>
            <Text style={styles.editButtonText}>Modifier</Text>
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
