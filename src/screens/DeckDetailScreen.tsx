import React, { useCallback, useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Alert,
  Switch,
  ScrollView,
  Modal,
  TextInput,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import learningService from '../services/learningService';
import { Card, Section, Deck } from '../types/Learning';
import { uiLogger } from '../utils/logger';
import { DeckDetailScreenProps } from '../navigation/types';
import { useTranslation } from 'react-i18next';

export const DeckDetailScreen: React.FC<DeckDetailScreenProps> = ({ navigation, route }) => {
  const { deckId } = route.params;
  const { t } = useTranslation();
  const [cards, setCards] = useState<Card[]>([]);
  const [sections, setSections] = useState<Section[]>([]);
  const [deck, setDeck] = useState<Deck | null>(null);
  const [deckName, setDeckName] = useState('');
  const [stats, setStats] = useState({ total: 0, new: 0, learning: 0, review: 0, leech: 0 });
  const [qualityScore, setQualityScore] = useState<number | null>(null);
  const [avgDifficulty, setAvgDifficulty] = useState(0);
  const [avgStability, setAvgStability] = useState(0);
  const [sectionModalVisible, setSectionModalVisible] = useState(false);
  const [sectionName, setSectionName] = useState('');

  const loadData = useCallback(async () => {
    const loadedDeck = await learningService.getDeckById(deckId);
    if (loadedDeck) {
      setDeck(loadedDeck);
      setDeckName(loadedDeck.name);
      const deckCards = await learningService.getCardsByDeckId(deckId);
      setCards(deckCards);
      const deckSections = await learningService.getSectionsByDeckId(deckId);
      setSections(deckSections.sort((a, b) => (a.order || 0) - (b.order || 0)));
      calculateStats(deckCards);

      // E06-T06 & E06-T08: Load advanced stats
      if (deckCards.length > 0) {
        const totalDiff = deckCards.reduce((sum, c) => sum + c.difficulty, 0);
        const totalStab = deckCards.reduce((sum, c) => sum + c.stability, 0);
        setAvgDifficulty(totalDiff / deckCards.length);
        setAvgStability(totalStab / deckCards.length);

        try {
          const score = await learningService.getDeckQualityScore(deckId);
          setQualityScore(score);
        } catch {
          setQualityScore(null);
        }
      }
    }
  }, [deckId]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  useEffect(() => {
    const unsubscribe = navigation.addListener('focus', () => {
      loadData();
    });
    return unsubscribe;
  }, [navigation, loadData]);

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
    Alert.alert(t('deck.deleteCard'), t('deck.deleteCardConfirm'), [
      { text: t('common.cancel'), style: 'cancel' },
      {
        text: t('common.delete'),
        style: 'destructive',
        onPress: async () => {
          await learningService.deleteCard(cardId);
          loadData();
        },
      },
    ]);
  };

  const handleCreateSection = () => {
    setSectionName('');
    setSectionModalVisible(true);
  };

  const handleConfirmCreateSection = async () => {
    if (sectionName.trim()) {
      await learningService.createSection({ deckId, name: sectionName.trim() });
      setSectionModalVisible(false);
      setSectionName('');
      loadData();
    }
  };

  // E01-T07: Section reordering
  const handleMoveSection = async (sectionId: string, direction: 'up' | 'down') => {
    const idx = sections.findIndex(s => s.id === sectionId);
    if (idx === -1) return;
    if (direction === 'up' && idx === 0) return;
    if (direction === 'down' && idx === sections.length - 1) return;

    const swapIdx = direction === 'up' ? idx - 1 : idx + 1;
    const newSections = [...sections];
    [newSections[idx], newSections[swapIdx]] = [newSections[swapIdx], newSections[idx]];

    // Update order values
    for (let i = 0; i < newSections.length; i++) {
      newSections[i] = { ...newSections[i], order: i };
      await learningService.updateSection(newSections[i].id, { order: i });
    }
    setSections(newSections);
  };

  const handleDuplicateCard = async (cardId: string) => {
    try {
      const duplicatedCard = await learningService.duplicateCard(cardId);
      if (duplicatedCard) {
        Alert.alert(t('common.success'), t('deck.duplicateSuccess'));
        loadData();
      }
    } catch {
      Alert.alert(t('common.error'), t('deck.duplicateError'));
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
          <Text style={styles.duplicateText}>{t('deck.duplicateCard')}</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={styles.editButton}
          onPress={() => navigation.navigate('EditCard', { cardId: item.id })}>
          <Text style={styles.editText}>{t('deck.editCard')}</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.deleteButton} onPress={() => handleDeleteCard(item.id)}>
          <Text style={styles.deleteText}>{t('deck.deleteShort')}</Text>
        </TouchableOpacity>
      </View>
    </View>
  );

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView style={styles.scrollView} testID="deck-detail-screen">
        <View style={styles.content}>
          <Text style={styles.title} testID="deck-title">
            {deckName}
          </Text>

          {/* Section Options du deck */}
          {deck && (
            <View style={styles.deckOptionsSection}>
              <Text style={styles.sectionTitle}>{t('deck.options')}</Text>

              <Text style={styles.optionGroupLabel}>{t('deck.notifications')}</Text>
              <Text style={styles.sectionDescription}>{t('deck.notificationsDesc')}</Text>
              <View style={styles.switchContainer}>
                <Text style={styles.switchLabel}>{t('deck.notificationsEnabled')}</Text>
                <Switch
                  value={deck.notificationsEnabled}
                  onValueChange={toggleDeckNotifications}
                  trackColor={{ false: '#767577', true: '#34c759' }}
                  thumbColor={deck.notificationsEnabled ? '#fff' : '#f4f3f4'}
                />
              </View>
              {!deck.notificationsEnabled && (
                <Text style={styles.warningText}>{t('deck.notificationsWarning')}</Text>
              )}

              <View style={styles.optionsDivider} />

              <Text style={styles.optionGroupLabel}>{t('deck.importExport')}</Text>
              <View style={styles.optionsButtonRow}>
                <TouchableOpacity
                  style={styles.optionButton}
                  onPress={() => navigation.navigate('ImportCSV', { deckId })}
                  testID="import-csv-button">
                  <Text style={styles.optionButtonText}>{t('deck.import')}</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.optionButton}
                  onPress={async () => {
                    try {
                      const csv = await learningService.exportCardsToCSV({ deckId });
                      Alert.alert(
                        t('deck.exportSuccess'),
                        t('deck.exportSuccessDetail', { count: cards.length })
                      );
                      uiLogger.debug('CSV content:', csv);
                    } catch {
                      Alert.alert(t('common.error'), t('deck.exportError'));
                    }
                  }}
                  testID="export-csv-button">
                  <Text style={styles.optionButtonText}>{t('deck.export')}</Text>
                </TouchableOpacity>
              </View>
            </View>
          )}

          <View style={styles.statsContainer} testID="deck-stats">
            <Text style={styles.statsText} testID="stats-total">
              {t('deck.totalCards')}: {stats.total}
            </Text>
            <Text style={styles.statsText} testID="stats-new">
              {t('deck.newCards')}: {stats.new}
            </Text>
            <Text style={styles.statsText} testID="stats-learning">
              {t('deck.learningCards')}: {stats.learning}
            </Text>
            <Text style={styles.statsText} testID="stats-review">
              {t('deck.reviewCards')}: {stats.review}
            </Text>
            <Text style={styles.statsText} testID="stats-leech">
              {t('deck.leechCards')}: {stats.leech}
            </Text>

            {/* E06-T06: Advanced deck stats */}
            {stats.total > 0 && (
              <View style={styles.advancedStats}>
                <View style={styles.advancedStatsDivider} />
                <Text style={styles.statsText}>
                  {t('deck.avgDifficulty')}: {avgDifficulty.toFixed(2)}
                </Text>
                <Text style={styles.statsText}>
                  {t('deck.avgStability')}: {avgStability.toFixed(2)}
                </Text>
                {stats.total > 0 && (
                  <Text style={styles.statsText}>
                    {t('deck.completionRate')}:{' '}
                    {(((stats.review + stats.leech) / stats.total) * 100).toFixed(0)}%
                  </Text>
                )}
              </View>
            )}

            {/* E06-T08: Quality score */}
            {qualityScore !== null && (
              <View style={styles.qualityScoreContainer} testID="quality-score">
                <Text style={styles.qualityScoreLabel}>{t('deck.qualityScore')}</Text>
                <View style={styles.qualityScoreBarBg}>
                  <View
                    style={[
                      styles.qualityScoreBarFill,
                      {
                        width: `${qualityScore}%`,
                        backgroundColor:
                          qualityScore >= 70
                            ? '#34c759'
                            : qualityScore >= 40
                            ? '#ff9500'
                            : '#ff3b30',
                      },
                    ]}
                  />
                </View>
                <Text
                  style={[
                    styles.qualityScoreValue,
                    {
                      color:
                        qualityScore >= 70 ? '#34c759' : qualityScore >= 40 ? '#ff9500' : '#ff3b30',
                    },
                  ]}>
                  {qualityScore}/100
                </Text>
              </View>
            )}
          </View>

          {/* E01-T07: Section list with reorder */}
          {sections.length > 0 && (
            <View style={styles.sectionsContainer} testID="sections-list">
              <Text style={styles.sectionListTitle}>{t('deck.sections')}</Text>
              {sections.map((section, index) => (
                <View key={section.id} style={styles.sectionItem}>
                  <Text style={styles.sectionItemName}>{section.name}</Text>
                  <View style={styles.sectionReorderButtons}>
                    <TouchableOpacity
                      style={[styles.reorderButton, index === 0 && styles.reorderButtonDisabled]}
                      onPress={() => handleMoveSection(section.id, 'up')}
                      disabled={index === 0}
                      testID={`section-up-${section.id}`}>
                      <Text style={styles.reorderButtonText}>▲</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={[
                        styles.reorderButton,
                        index === sections.length - 1 && styles.reorderButtonDisabled,
                      ]}
                      onPress={() => handleMoveSection(section.id, 'down')}
                      disabled={index === sections.length - 1}
                      testID={`section-down-${section.id}`}>
                      <Text style={styles.reorderButtonText}>▼</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              ))}
            </View>
          )}

          {cards.length === 0 ? (
            <Text style={styles.emptyText}>{t('deck.noCards')}</Text>
          ) : (
            cards.map(item => <React.Fragment key={item.id}>{renderCard({ item })}</React.Fragment>)
          )}

          <View style={styles.buttonRow}>
            <TouchableOpacity
              style={styles.button}
              onPress={() => navigation.navigate('CreateCard', { deckId })}
              testID="create-card-button">
              <Text style={styles.buttonText}>{t('deck.createCard')}</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.button}
              onPress={handleCreateSection}
              testID="create-section-button">
              <Text style={styles.buttonText}>{t('deck.createSection')}</Text>
            </TouchableOpacity>
          </View>

          <TouchableOpacity
            style={styles.backButton}
            onPress={() => navigation.goBack()}
            testID="back-button">
            <Text style={styles.backText}>{t('common.back')}</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>

      <Modal
        visible={sectionModalVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setSectionModalVisible(false)}
        testID="section-modal">
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>{t('deck.sectionModalTitle')}</Text>
            <Text style={styles.modalDescription}>{t('deck.sectionModalDesc')}</Text>
            <TextInput
              style={styles.modalInput}
              value={sectionName}
              onChangeText={setSectionName}
              placeholder={t('deck.sectionNamePlaceholder')}
              autoFocus
              testID="section-name-input"
            />
            <View style={styles.modalButtons}>
              <TouchableOpacity
                style={styles.modalCancelButton}
                onPress={() => setSectionModalVisible(false)}
                testID="section-modal-cancel">
                <Text style={styles.modalCancelText}>{t('common.cancel')}</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.modalCreateButton}
                onPress={handleConfirmCreateSection}
                testID="section-modal-create">
                <Text style={styles.modalCreateText}>{t('common.create')}</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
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
  advancedStats: {
    marginTop: 5,
  },
  advancedStatsDivider: {
    height: 1,
    backgroundColor: '#eee',
    marginVertical: 8,
  },
  qualityScoreContainer: {
    marginTop: 12,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#eee',
  },
  qualityScoreLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#333',
    marginBottom: 6,
  },
  qualityScoreBarBg: {
    height: 16,
    backgroundColor: '#f0f0f0',
    borderRadius: 8,
    overflow: 'hidden' as const,
    marginBottom: 4,
  },
  qualityScoreBarFill: {
    height: '100%' as const,
    borderRadius: 8,
  },
  qualityScoreValue: {
    fontSize: 16,
    fontWeight: 'bold',
    textAlign: 'center' as const,
  },
  // E01-T07: Section reorder styles
  sectionsContainer: {
    backgroundColor: '#fff',
    padding: 15,
    borderRadius: 10,
    marginBottom: 15,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  sectionListTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 10,
  },
  sectionItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  sectionItemName: {
    flex: 1,
    fontSize: 14,
    color: '#333',
  },
  sectionReorderButtons: {
    flexDirection: 'row',
    gap: 4,
  },
  reorderButton: {
    width: 30,
    height: 30,
    backgroundColor: '#f0f0f0',
    borderRadius: 6,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
  },
  reorderButtonDisabled: {
    opacity: 0.3,
  },
  reorderButtonText: {
    fontSize: 14,
    color: '#333',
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
  optionsButtonRow: {
    flexDirection: 'row',
    gap: 10,
  },
  optionButton: {
    flex: 1,
    backgroundColor: '#f0f0f0',
    padding: 12,
    borderRadius: 8,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#ddd',
  },
  optionButtonText: {
    color: '#333',
    fontSize: 14,
    fontWeight: '600',
  },
  optionsDivider: {
    height: 1,
    backgroundColor: '#eee',
    marginVertical: 16,
  },
  optionGroupLabel: {
    fontSize: 15,
    fontWeight: '600',
    color: '#555',
    marginBottom: 8,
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
  deckOptionsSection: {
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
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContent: {
    backgroundColor: '#fff',
    borderRadius: 14,
    padding: 20,
    width: '80%',
    maxWidth: 400,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    textAlign: 'center',
    marginBottom: 8,
    color: '#333',
  },
  modalDescription: {
    fontSize: 14,
    color: '#666',
    textAlign: 'center',
    marginBottom: 16,
  },
  modalInput: {
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
    marginBottom: 16,
  },
  modalButtons: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 10,
  },
  modalCancelButton: {
    flex: 1,
    padding: 12,
    borderRadius: 8,
    alignItems: 'center',
    backgroundColor: '#f0f0f0',
  },
  modalCancelText: {
    color: '#333',
    fontSize: 16,
    fontWeight: '600',
  },
  modalCreateButton: {
    flex: 1,
    padding: 12,
    borderRadius: 8,
    alignItems: 'center',
    backgroundColor: '#007AFF',
  },
  modalCreateText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
});
