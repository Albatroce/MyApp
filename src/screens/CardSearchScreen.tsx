import React, { useEffect, useState, useCallback, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  TextInput,
  ScrollView,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import learningService from '../services/learningService';
import { Card, Deck, Section } from '../types/Learning';
import { CardSearchScreenProps } from '../navigation/types';
import { fsrs } from '../utils/scheduler';
import { useTranslation } from 'react-i18next';

type CardStatus = Card['status'];

interface CardWithMeta extends Card {
  deckName: string;
  sectionName?: string;
  recallProbability: number;
}

interface Filters {
  deckId: string | null;
  sectionId: string | null;
  status: CardStatus | null;
  tags: string[];
}

export const CardSearchScreen: React.FC<CardSearchScreenProps> = ({ navigation, route }) => {
  const { t } = useTranslation();
  const initialDeckId = route.params?.deckId || null;

  const [searchQuery, setSearchQuery] = useState('');
  const [allCards, setAllCards] = useState<CardWithMeta[]>([]);
  const [decks, setDecks] = useState<Deck[]>([]);
  const [sections, setSections] = useState<Section[]>([]);
  const [allTags, setAllTags] = useState<string[]>([]);
  const [filters, setFilters] = useState<Filters>({
    deckId: initialDeckId,
    sectionId: null,
    status: null,
    tags: [],
  });
  const [showFilters, setShowFilters] = useState(false);
  const [sortBy, setSortBy] = useState<'default' | 'stability' | 'recall'>('default');
  // E01-T04: Saved filters
  const [savedFilters, setSavedFilters] = useState<
    Array<{ name: string; filters: Filters; createdAt: string }>
  >([]);
  const [_showSavedFilters, setShowSavedFilters] = useState(false);

  const loadData = useCallback(async () => {
    try {
      const [allDecks, tags] = await Promise.all([
        learningService.getAllDecks(),
        learningService.getAllTags(),
      ]);
      setDecks(allDecks);
      setAllTags(tags);

      // Load all cards with metadata
      const cardsWithMeta: CardWithMeta[] = [];
      const deckMap = new Map<string, string>();
      allDecks.forEach(deck => deckMap.set(deck.id, deck.name));

      for (const deck of allDecks) {
        const [cards, deckSections] = await Promise.all([
          learningService.getCardsByDeckId(deck.id),
          learningService.getSectionsByDeckId(deck.id),
        ]);

        const sectionMap = new Map<string, string>();
        deckSections.forEach(s => sectionMap.set(s.id, s.name));

        if (deck.id === filters.deckId) {
          setSections(deckSections);
        }

        cards.forEach(card => {
          cardsWithMeta.push({
            ...card,
            deckName: deck.name,
            sectionName: card.sectionId ? sectionMap.get(card.sectionId) : undefined,
            recallProbability: fsrs.calculateRecallProbability(card.stability, card.nextDue),
          });
        });
      }

      setAllCards(cardsWithMeta);
    } catch {
      // Error loading data
    }
  }, [filters.deckId]);

  useEffect(() => {
    loadData();
    loadSavedFilters();
  }, [loadData]);

  const loadSavedFilters = async () => {
    const saved = await learningService.getSavedFilters();
    setSavedFilters(saved as Array<{ name: string; filters: Filters; createdAt: string }>);
  };

  const handleSaveFilter = useCallback(() => {
    if (!filters.deckId && !filters.sectionId && !filters.status && filters.tags.length === 0) {
      Alert.alert(t('common.error'), t('search.saveFilterEmpty'));
      return;
    }
    Alert.prompt
      ? Alert.prompt(
          t('search.saveFilterPrompt'),
          t('search.saveFilterName'),
          async (name: string) => {
            if (name?.trim()) {
              await learningService.saveSearchFilter(name.trim(), filters);
              await loadSavedFilters();
              Alert.alert(t('common.success'), t('search.saveFilterSuccess'));
            }
          }
        )
      : Alert.alert(t('search.saveFilterPrompt'), 'Fonctionnalité disponible sur iOS');
  }, [filters, t]);

  const handleLoadFilter = useCallback((saved: { name: string; filters: Filters }) => {
    setFilters(saved.filters);
    setShowSavedFilters(false);
    setShowFilters(true);
  }, []);

  const handleDeleteFilter = useCallback(async (name: string) => {
    await learningService.deleteSavedFilter(name);
    await loadSavedFilters();
  }, []);

  // Update sections when deck filter changes
  useEffect(() => {
    const loadSections = async () => {
      if (filters.deckId) {
        const deckSections = await learningService.getSectionsByDeckId(filters.deckId);
        setSections(deckSections);
      } else {
        setSections([]);
      }
      // Reset section filter when deck changes
      setFilters(prev => ({ ...prev, sectionId: null }));
    };
    loadSections();
  }, [filters.deckId]);

  /**
   * Filter cards based on search query and filters
   */
  const filteredCards = useMemo(() => {
    const filtered = allCards.filter(card => {
      // Text search (question, answer, tags)
      if (searchQuery.trim()) {
        const query = searchQuery.toLowerCase();
        const matchesQuestion = card.question.toLowerCase().includes(query);
        const matchesAnswer = card.answer.toLowerCase().includes(query);
        const matchesTags = card.tags.some(tag => tag.toLowerCase().includes(query));
        if (!matchesQuestion && !matchesAnswer && !matchesTags) {
          return false;
        }
      }

      // Deck filter
      if (filters.deckId && card.deckId !== filters.deckId) {
        return false;
      }

      // Section filter
      if (filters.sectionId && card.sectionId !== filters.sectionId) {
        return false;
      }

      // Status filter
      if (filters.status && card.status !== filters.status) {
        return false;
      }

      // Tags filter (AND logic - card must have ALL selected tags)
      if (filters.tags.length > 0) {
        const hasAllTags = filters.tags.every(tag => card.tags.includes(tag));
        if (!hasAllTags) {
          return false;
        }
      }

      return true;
    });

    // E06-T07: Sort cards
    if (sortBy === 'stability') {
      filtered.sort((a, b) => a.stability - b.stability);
    } else if (sortBy === 'recall') {
      filtered.sort((a, b) => a.recallProbability - b.recallProbability);
    }

    return filtered;
  }, [allCards, searchQuery, filters, sortBy]);

  /**
   * Toggle tag in filter
   */
  const toggleTagFilter = useCallback((tag: string) => {
    setFilters(prev => ({
      ...prev,
      tags: prev.tags.includes(tag)
        ? prev.tags.filter(tagItem => tagItem !== tag)
        : [...prev.tags, tag],
    }));
  }, []);

  /**
   * Clear all filters
   */
  const clearFilters = useCallback(() => {
    setFilters({
      deckId: null,
      sectionId: null,
      status: null,
      tags: [],
    });
    setSearchQuery('');
  }, []);

  const getStatusColor = (status: CardStatus): string => {
    switch (status) {
      case 'new':
        return '#007AFF';
      case 'learning':
        return '#ff9500';
      case 'review':
        return '#34c759';
      case 'leech':
        return '#ff3b30';
      default:
        return '#666';
    }
  };

  const getStatusLabel = (status: CardStatus): string => {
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

  const renderCard = ({ item: card }: { item: CardWithMeta }) => (
    <TouchableOpacity
      style={styles.cardContainer}
      onPress={() => navigation.navigate('CardDetail', { cardId: card.id })}
      testID={`search-result-${card.id}`}>
      <View style={styles.cardHeader}>
        <Text style={styles.deckName}>{card.deckName}</Text>
        <View style={[styles.statusBadge, { backgroundColor: getStatusColor(card.status) }]}>
          <Text style={styles.statusText}>{getStatusLabel(card.status)}</Text>
        </View>
      </View>
      <Text style={styles.question} numberOfLines={2}>
        {card.question}
      </Text>
      <Text style={styles.answer} numberOfLines={1}>
        {card.answer}
      </Text>
      {card.tags.length > 0 && (
        <View style={styles.tagsContainer}>
          {card.tags.slice(0, 3).map(tag => (
            <Text key={tag} style={styles.tag}>
              {tag}
            </Text>
          ))}
          {card.tags.length > 3 && <Text style={styles.moreTags}>+{card.tags.length - 3}</Text>}
        </View>
      )}
    </TouchableOpacity>
  );

  const activeFiltersCount =
    (filters.deckId ? 1 : 0) +
    (filters.sectionId ? 1 : 0) +
    (filters.status ? 1 : 0) +
    filters.tags.length;

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.content} testID="card-search-screen">
        <Text style={styles.title}>{t('search.title')}</Text>

        {/* Search input */}
        <View style={styles.searchContainer}>
          <TextInput
            style={styles.searchInput}
            placeholder={t('search.placeholder')}
            value={searchQuery}
            onChangeText={setSearchQuery}
            testID="search-input"
            autoCapitalize="none"
            autoCorrect={false}
          />
          {searchQuery.length > 0 && (
            <TouchableOpacity
              style={styles.clearSearch}
              onPress={() => setSearchQuery('')}
              testID="clear-search">
              <Text style={styles.clearSearchText}>✕</Text>
            </TouchableOpacity>
          )}
        </View>

        {/* Filter toggle */}
        <TouchableOpacity
          style={styles.filterToggle}
          onPress={() => setShowFilters(!showFilters)}
          testID="toggle-filters">
          <Text style={styles.filterToggleText}>
            {t('search.filters')} {activeFiltersCount > 0 && `(${activeFiltersCount})`}
          </Text>
          <Text style={styles.filterArrow}>{showFilters ? '▲' : '▼'}</Text>
        </TouchableOpacity>

        {/* Filter panel */}
        {showFilters && (
          <ScrollView style={styles.filterPanel} testID="filter-panel">
            {/* Deck filter */}
            <Text style={styles.filterLabel}>{t('search.deck')}</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false}>
              <View style={styles.filterRow}>
                <TouchableOpacity
                  style={[styles.filterChip, !filters.deckId && styles.filterChipActive]}
                  onPress={() => setFilters(prev => ({ ...prev, deckId: null }))}>
                  <Text
                    style={[styles.filterChipText, !filters.deckId && styles.filterChipTextActive]}>
                    {t('search.all')}
                  </Text>
                </TouchableOpacity>
                {decks.map(deck => (
                  <TouchableOpacity
                    key={deck.id}
                    style={[
                      styles.filterChip,
                      filters.deckId === deck.id && styles.filterChipActive,
                    ]}
                    onPress={() => setFilters(prev => ({ ...prev, deckId: deck.id }))}>
                    <Text
                      style={[
                        styles.filterChipText,
                        filters.deckId === deck.id && styles.filterChipTextActive,
                      ]}>
                      {deck.name}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </ScrollView>

            {/* Section filter (only if deck selected) */}
            {filters.deckId && sections.length > 0 && (
              <>
                <Text style={styles.filterLabel}>{t('search.section')}</Text>
                <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                  <View style={styles.filterRow}>
                    <TouchableOpacity
                      style={[styles.filterChip, !filters.sectionId && styles.filterChipActive]}
                      onPress={() => setFilters(prev => ({ ...prev, sectionId: null }))}>
                      <Text
                        style={[
                          styles.filterChipText,
                          !filters.sectionId && styles.filterChipTextActive,
                        ]}>
                        {t('search.allSections')}
                      </Text>
                    </TouchableOpacity>
                    {sections.map(section => (
                      <TouchableOpacity
                        key={section.id}
                        style={[
                          styles.filterChip,
                          filters.sectionId === section.id && styles.filterChipActive,
                        ]}
                        onPress={() => setFilters(prev => ({ ...prev, sectionId: section.id }))}>
                        <Text
                          style={[
                            styles.filterChipText,
                            filters.sectionId === section.id && styles.filterChipTextActive,
                          ]}>
                          {section.name}
                        </Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                </ScrollView>
              </>
            )}

            {/* Status filter */}
            <Text style={styles.filterLabel}>{t('search.status')}</Text>
            <View style={styles.filterRow}>
              <TouchableOpacity
                style={[styles.filterChip, !filters.status && styles.filterChipActive]}
                onPress={() => setFilters(prev => ({ ...prev, status: null }))}>
                <Text
                  style={[styles.filterChipText, !filters.status && styles.filterChipTextActive]}>
                  {t('search.all')}
                </Text>
              </TouchableOpacity>
              {(['new', 'learning', 'review', 'leech'] as CardStatus[]).map(status => (
                <TouchableOpacity
                  key={status}
                  style={[
                    styles.filterChip,
                    filters.status === status && styles.filterChipActive,
                    { borderColor: getStatusColor(status) },
                  ]}
                  onPress={() => setFilters(prev => ({ ...prev, status }))}>
                  <Text
                    style={[
                      styles.filterChipText,
                      filters.status === status && styles.filterChipTextActive,
                    ]}>
                    {getStatusLabel(status)}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            {/* Tags filter */}
            {allTags.length > 0 && (
              <>
                <Text style={styles.filterLabel}>{t('card.tags')}</Text>
                <View style={styles.tagsFilterContainer}>
                  {allTags.map(tag => (
                    <TouchableOpacity
                      key={tag}
                      style={[
                        styles.filterChip,
                        filters.tags.includes(tag) && styles.filterChipActive,
                      ]}
                      onPress={() => toggleTagFilter(tag)}>
                      <Text
                        style={[
                          styles.filterChipText,
                          filters.tags.includes(tag) && styles.filterChipTextActive,
                        ]}>
                        {tag}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </>
            )}

            {/* Clear filters button */}
            {activeFiltersCount > 0 && (
              <View style={styles.filterActionsRow}>
                <TouchableOpacity
                  style={styles.clearFiltersButton}
                  onPress={clearFilters}
                  testID="clear-filters">
                  <Text style={styles.clearFiltersText}>{t('search.clearFilters')}</Text>
                </TouchableOpacity>
                {/* E01-T04: Save current filter */}
                <TouchableOpacity
                  style={styles.saveFilterButton}
                  onPress={handleSaveFilter}
                  testID="save-filter-button">
                  <Text style={styles.saveFilterText}>{t('search.saveFilter')}</Text>
                </TouchableOpacity>
              </View>
            )}

            {/* E01-T04: Saved filters list */}
            {savedFilters.length > 0 && (
              <>
                <Text style={[styles.filterLabel, { marginTop: 15 }]}>
                  {t('search.savedFilters')}
                </Text>
                {savedFilters.map(sf => (
                  <View key={sf.name} style={styles.savedFilterItem}>
                    <TouchableOpacity
                      style={styles.savedFilterContent}
                      onPress={() => handleLoadFilter(sf as { name: string; filters: Filters })}
                      testID={`saved-filter-${sf.name}`}>
                      <Text style={styles.savedFilterName}>{sf.name}</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={styles.savedFilterDelete}
                      onPress={() => handleDeleteFilter(sf.name)}>
                      <Text style={styles.savedFilterDeleteText}>✕</Text>
                    </TouchableOpacity>
                  </View>
                ))}
              </>
            )}
          </ScrollView>
        )}

        {/* E06-T07: Sort options */}
        <View style={styles.sortContainer} testID="sort-options">
          <Text style={styles.sortLabel}>{t('search.sortBy')}</Text>
          {[
            { key: 'default' as const, label: t('search.sortDefault') },
            { key: 'stability' as const, label: t('search.sortStability') },
            { key: 'recall' as const, label: t('search.sortRecall') },
          ].map(opt => (
            <TouchableOpacity
              key={opt.key}
              style={[styles.sortChip, sortBy === opt.key && styles.sortChipActive]}
              onPress={() => setSortBy(opt.key)}
              testID={`sort-${opt.key}`}>
              <Text style={[styles.sortChipText, sortBy === opt.key && styles.sortChipTextActive]}>
                {opt.label}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* Results count */}
        <Text style={styles.resultsCount}>
          {t('search.results', { count: filteredCards.length })}
        </Text>

        {/* Results list */}
        <FlatList
          data={filteredCards}
          renderItem={renderCard}
          keyExtractor={item => item.id}
          style={styles.list}
          testID="search-results"
          ListEmptyComponent={
            <View style={styles.emptyContainer}>
              <Text style={styles.emptyText}>{t('search.noResults')}</Text>
              <Text style={styles.emptySubtext}>{t('search.noResultsHint')}</Text>
            </View>
          }
        />

        <TouchableOpacity
          style={styles.backButton}
          onPress={() => navigation.goBack()}
          testID="back-button">
          <Text style={styles.backButtonText}>{t('common.back')}</Text>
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
    fontSize: 28,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 15,
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff',
    borderRadius: 10,
    paddingHorizontal: 15,
    marginBottom: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  searchInput: {
    flex: 1,
    paddingVertical: 12,
    fontSize: 16,
  },
  clearSearch: {
    padding: 5,
  },
  clearSearchText: {
    fontSize: 18,
    color: '#999',
  },
  filterToggle: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 10,
  },
  filterToggleText: {
    fontSize: 14,
    color: '#007AFF',
    fontWeight: '600',
  },
  filterArrow: {
    fontSize: 12,
    color: '#007AFF',
  },
  filterPanel: {
    maxHeight: 250,
    backgroundColor: '#fff',
    borderRadius: 10,
    padding: 15,
    marginBottom: 10,
  },
  filterLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: '#666',
    marginBottom: 8,
    marginTop: 10,
  },
  filterRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  filterChip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 15,
    backgroundColor: '#f0f0f0',
    borderWidth: 1,
    borderColor: '#e0e0e0',
  },
  filterChipActive: {
    backgroundColor: '#007AFF',
    borderColor: '#007AFF',
  },
  filterChipText: {
    fontSize: 12,
    color: '#666',
  },
  filterChipTextActive: {
    color: '#fff',
    fontWeight: '600',
  },
  tagsFilterContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  filterActionsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 15,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: '#eee',
  },
  clearFiltersButton: {
    padding: 10,
    alignItems: 'center',
  },
  clearFiltersText: {
    color: '#ff3b30',
    fontSize: 14,
  },
  saveFilterButton: {
    padding: 10,
    alignItems: 'center',
  },
  saveFilterText: {
    color: '#007AFF',
    fontSize: 14,
    fontWeight: '600',
  },
  savedFilterItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  savedFilterContent: {
    flex: 1,
  },
  savedFilterName: {
    fontSize: 14,
    color: '#333',
  },
  savedFilterDelete: {
    padding: 4,
  },
  savedFilterDeleteText: {
    fontSize: 16,
    color: '#999',
  },
  // E06-T07: Sort styles
  sortContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 10,
    gap: 6,
  },
  sortLabel: {
    fontSize: 12,
    color: '#666',
    marginRight: 4,
  },
  sortChip: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
    backgroundColor: '#f0f0f0',
  },
  sortChipActive: {
    backgroundColor: '#007AFF',
  },
  sortChipText: {
    fontSize: 12,
    color: '#666',
  },
  sortChipTextActive: {
    color: '#fff',
    fontWeight: '600',
  },
  resultsCount: {
    fontSize: 12,
    color: '#666',
    marginBottom: 10,
  },
  list: {
    flex: 1,
  },
  cardContainer: {
    backgroundColor: '#fff',
    borderRadius: 10,
    padding: 15,
    marginBottom: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  deckName: {
    fontSize: 12,
    color: '#666',
  },
  statusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 10,
  },
  statusText: {
    fontSize: 10,
    color: '#fff',
    fontWeight: '600',
  },
  question: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
    marginBottom: 4,
  },
  answer: {
    fontSize: 14,
    color: '#666',
    marginBottom: 8,
  },
  tagsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 4,
  },
  tag: {
    fontSize: 10,
    color: '#007AFF',
    backgroundColor: '#e3f2fd',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  moreTags: {
    fontSize: 10,
    color: '#666',
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 40,
  },
  emptyText: {
    fontSize: 16,
    color: '#666',
    marginBottom: 8,
  },
  emptySubtext: {
    fontSize: 14,
    color: '#999',
  },
  backButton: {
    marginTop: 15,
    padding: 15,
    alignItems: 'center',
  },
  backButtonText: {
    color: '#007AFF',
    fontSize: 16,
  },
});
