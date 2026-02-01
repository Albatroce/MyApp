import React, { useCallback, useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  SafeAreaView,
  FlatList,
  Alert,
  Switch,
  ScrollView,
} from 'react-native';
import learningService from '../services/learningService';
import { Card, Section, Deck } from '../types/Learning';
import { uiLogger } from '../utils/logger';

interface DeckDetailScreenProps {
  navigation: any;
  route: { params: { deckId: string } };
}

export const DeckDetailScreen: React.FC<DeckDetailScreenProps> = ({ navigation, route }) => {
  const { deckId } = route.params;
  const [cards, setCards] = useState<Card[]>([]);
  const [_sections, _setSections] = useState<Section[]>([]);
  const [deck, setDeck] = useState<Deck | null>(null);
  const [deckName, setDeckName] = useState('');
  const [stats, setStats] = useState({ total: 0, new: 0, learning: 0, review: 0, leech: 0 });

  const loadData = useCallback(async () => {
    const loadedDeck = await learningService.getDeckById(deckId);
    if (loadedDeck) {
      setDeck(loadedDeck);
      setDeckName(loadedDeck.name);
      const deckCards = await learningService.getCardsByDeckId(deckId);
      setCards(deckCards);
      const deckSections = await learningService.getSectionsByDeckId(deckId);
      _setSections(deckSections);
      calculateStats(deckCards);
    }
  }, [deckId]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const toggleDeckNotifications = async (value: boolean) => {
    if (!deck) return;
    const updated = await learningService.updateDeck(deckId, { notificationsEnabled: value });
    if (updated) {
      setDeck(updated);
    }
  };

  const calculateStats = (cardList: Card[]) => {
    const statsData = cardList.reduce(
      (acc, card) => {
        acc.total++;
        acc[card.status]++;
        return acc;
      },
      { total: 0, new: 0, learning: 0, review: 0, leech: 0 }
    );
    setStats(statsData);
  };

  const handleDeleteCard = (cardId: string) => {
    Alert.alert('Supprimer la carte', 'Êtes-vous sûr de vouloir supprimer cette carte ?', [
      { text: 'Annuler', style: 'cancel' },
      {
        text: 'Supprimer',
        style: 'destructive',
        onPress: async () => {
          await learningService.deleteCard(cardId);
          loadData();
        },
      },
    ]);
  };

  const handleCreateSection = () => {
    Alert.prompt('Créer une section', 'Entrez le nom de la section', [
      { text: 'Annuler', style: 'cancel' },
      {
        text: 'Créer',
        onPress: async (name?: string) => {
          if (name && name.trim()) {
            await learningService.createSection({ deckId, name: name.trim() });
            loadData();
          }
        },
      },
    ]);
  };

  const handleDuplicateCard = async (cardId: string) => {
    try {
      const duplicatedCard = await learningService.duplicateCard(cardId);
      if (duplicatedCard) {
        Alert.alert('Succès', 'Carte dupliquée avec succès');
        loadData();
      }
    } catch {
      Alert.alert('Erreur', 'Impossible de dupliquer la carte');
    }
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

  const renderCard = ({ item }: { item: Card }) => (
    <View style={styles.cardItem}>
      <TouchableOpacity
        style={styles.cardContent}
        onPress={() => navigation.navigate('CardDetail', { cardId: item.id })}>
        <Text style={styles.question}>{item.question}</Text>
        <View style={styles.statusContainer}>
          <View style={[styles.statusBadge, { backgroundColor: getStatusColor(item.status) }]}>
            <Text style={styles.statusText}>{getStatusLabel(item.status)}</Text>
          </View>
          {item.tags.length > 0 && (
            <View style={styles.tagsPreview}>
              {item.tags.slice(0, 2).map((tag, index) => (
                <View key={index} style={styles.tagPreview}>
                  <Text style={styles.tagPreviewText}>{tag}</Text>
                </View>
              ))}
              {item.tags.length > 2 && <Text style={styles.moreTags}>+{item.tags.length - 2}</Text>}
            </View>
          )}
        </View>
      </TouchableOpacity>
      <View style={styles.cardActions}>
        <TouchableOpacity
          style={styles.duplicateButton}
          onPress={() => handleDuplicateCard(item.id)}>
          <Text style={styles.duplicateText}>Dupliquer</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={styles.editButton}
          onPress={() => navigation.navigate('EditCard', { cardId: item.id })}>
          <Text style={styles.editText}>Éditer</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.deleteButton} onPress={() => handleDeleteCard(item.id)}>
          <Text style={styles.deleteText}>Suppr</Text>
        </TouchableOpacity>
      </View>
    </View>
  );

  return (
    <SafeAreaView style={styles.container} testID="deck-detail-screen">
      <ScrollView style={styles.scrollView}>
        <View style={styles.content}>
          <Text style={styles.title} testID="deck-title">
            {deckName}
          </Text>

          {/* Section Notifications du deck */}
          {deck && (
            <View style={styles.notificationsSection}>
              <Text style={styles.sectionTitle}>Notifications</Text>
              <Text style={styles.sectionDescription}>
                Activez ou désactivez les notifications pour ce deck. Si désactivées, les cartes de
                ce deck ne déclencheront pas de notifications et ne seront pas comptées dans le
                nombre de cartes à revoir.
              </Text>
              <View style={styles.switchContainer}>
                <Text style={styles.switchLabel}>Notifications activées pour ce deck</Text>
                <Switch
                  value={deck.notificationsEnabled}
                  onValueChange={toggleDeckNotifications}
                  trackColor={{ false: '#767577', true: '#34c759' }}
                  thumbColor={deck.notificationsEnabled ? '#fff' : '#f4f3f4'}
                />
              </View>
              {!deck.notificationsEnabled && (
                <Text style={styles.warningText}>
                  ⚠️ Les cartes de ce deck ne seront pas comptées dans les notifications de révision
                </Text>
              )}
            </View>
          )}

          <View style={styles.statsContainer} testID="deck-stats">
            <Text style={styles.statsText} testID="stats-total">
              Total cartes: {stats.total}
            </Text>
            <Text style={styles.statsText} testID="stats-new">
              Nouvelles: {stats.new}
            </Text>
            <Text style={styles.statsText} testID="stats-learning">
              Apprentissage: {stats.learning}
            </Text>
            <Text style={styles.statsText} testID="stats-review">
              Révision: {stats.review}
            </Text>
            <Text style={styles.statsText} testID="stats-leech">
              Leech: {stats.leech}
            </Text>
          </View>

          <FlatList
            data={cards}
            keyExtractor={item => item.id}
            renderItem={renderCard}
            ListEmptyComponent={<Text style={styles.emptyText}>Aucune carte dans ce deck</Text>}
          />

          <View style={styles.buttonRow}>
            <TouchableOpacity
              style={styles.button}
              onPress={() => navigation.navigate('CreateCard', { deckId })}
              testID="create-card-button">
              <Text style={styles.buttonText}>Créer une Carte</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.button}
              onPress={handleCreateSection}
              testID="create-section-button">
              <Text style={styles.buttonText}>Créer une Section</Text>
            </TouchableOpacity>
          </View>

          <TouchableOpacity
            style={styles.importButton}
            onPress={() => navigation.navigate('ImportCSV', { deckId })}
            testID="import-csv-button">
            <Text style={styles.buttonText}>Importer des Cartes (CSV)</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.exportButton}
            onPress={async () => {
              try {
                const csv = await learningService.exportCardsToCSV({ deckId });
                // Sur mobile, on peut utiliser le partage natif
                Alert.alert(
                  'Export réussi',
                  `CSV généré avec ${cards.length} cartes. Le fichier sera disponible via le partage.`
                );
                // Note: Pour un export réel, il faudrait utiliser react-native-share ou react-native-fs
                uiLogger.debug('CSV content:', csv);
              } catch {
                Alert.alert('Erreur', "Impossible d'exporter les cartes");
              }
            }}>
            <Text style={styles.buttonText}>Exporter les Cartes (CSV)</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.backButton}
            onPress={() => navigation.goBack()}
            testID="back-button">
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
    flex: 1,
    padding: 20,
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    textAlign: 'center',
    marginBottom: 20,
    color: '#333',
  },
  cardItem: {
    backgroundColor: '#fff',
    padding: 15,
    marginVertical: 5,
    borderRadius: 10,
    flexDirection: 'row',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  cardContent: {
    flex: 1,
  },
  question: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333',
  },
  status: {
    fontSize: 12,
    color: '#666',
    marginTop: 5,
  },
  deleteButton: {
    backgroundColor: '#ff3b30',
    padding: 10,
    borderRadius: 5,
  },
  deleteText: {
    color: '#fff',
    fontSize: 12,
  },
  emptyText: {
    textAlign: 'center',
    fontSize: 16,
    color: '#666',
    marginVertical: 20,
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
  },
  backText: {
    color: '#007AFF',
    fontSize: 16,
  },
  statsContainer: {
    backgroundColor: '#fff',
    padding: 15,
    marginBottom: 20,
    borderRadius: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  statsText: {
    fontSize: 14,
    color: '#333',
    marginBottom: 5,
  },
  buttonRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 20,
  },
  halfButton: {
    flex: 1,
    backgroundColor: '#007AFF',
    padding: 12,
    borderRadius: 8,
    alignItems: 'center',
    marginHorizontal: 5,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 3,
  },
  halfButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  cardActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  duplicateButton: {
    backgroundColor: '#5856D6',
    padding: 8,
    borderRadius: 5,
  },
  duplicateText: {
    color: '#fff',
    fontSize: 12,
  },
  editButton: {
    backgroundColor: '#34C759',
    padding: 8,
    borderRadius: 5,
  },
  editText: {
    color: '#fff',
    fontSize: 12,
  },
  importButton: {
    backgroundColor: '#5856D6',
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
  exportButton: {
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
  statusContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 8,
    gap: 8,
    flexWrap: 'wrap',
  },
  statusBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  statusText: {
    color: '#fff',
    fontSize: 11,
    fontWeight: 'bold',
  },
  tagsPreview: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    flexWrap: 'wrap',
  },
  tagPreview: {
    backgroundColor: '#e3f2fd',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 10,
  },
  tagPreviewText: {
    color: '#2196F3',
    fontSize: 10,
  },
  moreTags: {
    fontSize: 10,
    color: '#666',
  },
  notificationsSection: {
    backgroundColor: '#fff',
    padding: 20,
    borderRadius: 10,
    marginBottom: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 8,
  },
  sectionDescription: {
    fontSize: 14,
    color: '#666',
    marginBottom: 16,
  },
  switchContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  switchLabel: {
    fontSize: 16,
    color: '#333',
    flex: 1,
    marginRight: 12,
  },
  warningText: {
    fontSize: 12,
    color: '#ff9500',
    marginTop: 12,
    fontStyle: 'italic',
  },
});
