import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  Alert,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Picker } from '@react-native-picker/picker';
import learningService from '../services/learningService';
import { Card, Section } from '../types/Learning';
import { uiLogger } from '../utils/logger';
import { EditCardScreenProps } from '../navigation/types';
import { useTranslation } from 'react-i18next';

export const EditCardScreen: React.FC<EditCardScreenProps> = ({ navigation, route }) => {
  const { cardId } = route.params;
  const { t } = useTranslation();
  const [card, setCard] = useState<Card | null>(null);
  const [question, setQuestion] = useState('');
  const [answer, setAnswer] = useState('');
  const [tagInput, setTagInput] = useState('');
  const [selectedTags, setSelectedTags] = useState<string[]>([]);
  const [suggestedTags, setSuggestedTags] = useState<string[]>([]);
  const [sections, setSections] = useState<Section[]>([]);
  const [selectedSectionId, setSelectedSectionId] = useState<string>('');
  const [imageQuestion, setImageQuestion] = useState('');
  const [imageAnswer, setImageAnswer] = useState('');
  const [direction, setDirection] = useState<'recto' | 'verso' | 'both'>('both');
  const [loading, setLoading] = useState(true);

  const loadCard = async () => {
    try {
      const cardData = await learningService.getCardById(cardId);
      if (cardData) {
        setCard(cardData);
        setQuestion(cardData.question);
        setAnswer(cardData.answer);
        setSelectedTags(cardData.tags);
        setSelectedSectionId(cardData.sectionId || '');
        setImageQuestion(cardData.image || '');
        setImageAnswer(''); // Pour simplifier, on utilise un seul champ image
        setDirection(cardData.direction || 'both');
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
    loadAllTags();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (card) {
      loadSections();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [card]);

  useEffect(() => {
    if (tagInput.length > 0) {
      filterSuggestedTags(tagInput);
    } else {
      setSuggestedTags([]);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tagInput]);

  const loadSections = async () => {
    if (!card) return;
    try {
      const sectionsData = await learningService.getSectionsByDeckId(card.deckId);
      setSections(sectionsData);
    } catch (_error) {
      uiLogger.error('Error loading sections:', _error);
    }
  };

  const loadAllTags = async () => {
    try {
      const allTags = await learningService.getAllTags();
      setSuggestedTags(allTags);
    } catch (_error) {
      uiLogger.error('Error loading tags:', _error);
    }
  };

  const filterSuggestedTags = (input: string) => {
    const allTags = suggestedTags;
    const filtered = allTags.filter(
      tag => tag.toLowerCase().includes(input.toLowerCase()) && !selectedTags.includes(tag)
    );
    setSuggestedTags(filtered.slice(0, 5));
  };

  const addTag = (tag: string) => {
    const trimmedTag = tag.trim();
    if (trimmedTag && !selectedTags.includes(trimmedTag)) {
      setSelectedTags([...selectedTags, trimmedTag]);
      setTagInput('');
      setSuggestedTags([]);
    }
  };

  const removeTag = (tagToRemove: string) => {
    setSelectedTags(selectedTags.filter(tag => tag !== tagToRemove));
  };

  const handleTagInputChange = (text: string) => {
    setTagInput(text);
    if (text.endsWith(',') || text.endsWith(' ')) {
      const tag = text.slice(0, -1).trim();
      if (tag) {
        addTag(tag);
      }
    }
  };

  const handleUpdateCard = async () => {
    if (!question.trim() || !answer.trim()) {
      Alert.alert(t('common.error'), t('card.emptyFields'));
      return;
    }

    if (!card) return;

    try {
      const tagArray = [...selectedTags];
      if (tagInput.trim()) {
        tagArray.push(tagInput.trim());
      }

      const imageUrl = imageQuestion || imageAnswer || undefined;

      await learningService.updateCard(cardId, {
        question: question.trim(),
        answer: answer.trim(),
        tags: tagArray,
        image: imageUrl,
        sectionId: selectedSectionId || undefined,
        direction,
      });
      Alert.alert(t('common.success'), t('card.updateSuccess'));
      navigation.goBack();
    } catch {
      Alert.alert(t('common.error'), t('card.updateError'));
    }
  };

  const handleDeleteCard = () => {
    Alert.alert(t('card.deleteTitle'), t('card.deleteConfirm'), [
      { text: t('common.cancel'), style: 'cancel' },
      {
        text: t('common.delete'),
        style: 'destructive',
        onPress: async () => {
          await learningService.deleteCard(cardId);
          Alert.alert(t('common.success'), t('card.deleteSuccess'));
          navigation.goBack();
        },
      },
    ]);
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

  const isValid = question.trim().length > 0 && answer.trim().length > 0;

  return (
    <SafeAreaView style={styles.container}>
      <KeyboardAvoidingView
        style={styles.keyboardAvoid}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 20}>
        <ScrollView style={styles.scrollView}>
          <View style={styles.content}>
            <Text style={styles.title}>{t('card.editTitle')}</Text>

            <Text style={styles.label}>{t('card.questionLabel')}</Text>
            <TextInput
              style={[styles.input, styles.textArea]}
              placeholder={t('card.questionPlaceholder')}
              value={question}
              onChangeText={setQuestion}
              multiline
              numberOfLines={3}
            />

            <Text style={styles.label}>{t('card.imageQuestionLabel')}</Text>
            <TextInput
              style={styles.input}
              placeholder="https://..."
              value={imageQuestion}
              onChangeText={setImageQuestion}
              keyboardType="url"
            />

            <Text style={styles.label}>{t('card.answerLabel')}</Text>
            <TextInput
              style={[styles.input, styles.textArea]}
              placeholder={t('card.answerPlaceholder')}
              value={answer}
              onChangeText={setAnswer}
              multiline
              numberOfLines={3}
            />

            <Text style={styles.label}>{t('card.imageAnswerLabel')}</Text>
            <TextInput
              style={styles.input}
              placeholder="https://..."
              value={imageAnswer}
              onChangeText={setImageAnswer}
              keyboardType="url"
            />

            <Text style={styles.label}>{t('card.directionLabel')}</Text>
            <View style={styles.directionContainer}>
              <TouchableOpacity
                style={[
                  styles.directionButton,
                  direction === 'recto' && styles.directionButtonActive,
                ]}
                onPress={() => setDirection('recto')}>
                <Text
                  style={[
                    styles.directionText,
                    direction === 'recto' && styles.directionTextActive,
                  ]}>
                  {t('card.direction.recto')}
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[
                  styles.directionButton,
                  direction === 'verso' && styles.directionButtonActive,
                ]}
                onPress={() => setDirection('verso')}>
                <Text
                  style={[
                    styles.directionText,
                    direction === 'verso' && styles.directionTextActive,
                  ]}>
                  {t('card.direction.verso')}
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[
                  styles.directionButton,
                  direction === 'both' && styles.directionButtonActive,
                ]}
                onPress={() => setDirection('both')}>
                <Text
                  style={[
                    styles.directionText,
                    direction === 'both' && styles.directionTextActive,
                  ]}>
                  {t('card.direction.both')}
                </Text>
              </TouchableOpacity>
            </View>

            <Text style={styles.label}>{t('card.tagsLabel')}</Text>
            <TextInput
              style={styles.input}
              placeholder={t('card.tagsPlaceholder')}
              value={tagInput}
              onChangeText={handleTagInputChange}
              onSubmitEditing={() => {
                if (tagInput.trim()) {
                  addTag(tagInput.trim());
                }
              }}
            />

            {suggestedTags.length > 0 && (
              <View style={styles.suggestionsContainer}>
                <Text style={styles.suggestionsLabel}>{t('card.suggestions')}</Text>
                <View style={styles.suggestionsRow}>
                  {suggestedTags.map(tag => (
                    <TouchableOpacity
                      key={tag}
                      style={styles.suggestionTag}
                      onPress={() => addTag(tag)}>
                      <Text style={styles.suggestionText}>{tag}</Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>
            )}

            {selectedTags.length > 0 && (
              <View style={styles.tagsContainer}>
                <Text style={styles.tagsLabel}>{t('card.selectedTags')}</Text>
                <View style={styles.tagsRow}>
                  {selectedTags.map(tag => (
                    <View key={tag} style={styles.tagBadge}>
                      <Text style={styles.tagText}>{tag}</Text>
                      <TouchableOpacity onPress={() => removeTag(tag)}>
                        <Text style={styles.tagRemove}>×</Text>
                      </TouchableOpacity>
                    </View>
                  ))}
                </View>
              </View>
            )}

            {card && sections.length > 0 && (
              <View style={styles.pickerContainer}>
                <Text style={styles.pickerLabel}>{t('card.section')}</Text>
                <View style={styles.pickerWrapper}>
                  <Picker
                    selectedValue={selectedSectionId}
                    onValueChange={(itemValue: string) => setSelectedSectionId(itemValue)}
                    style={styles.picker}>
                    <Picker.Item label={t('card.noSection')} value="" />
                    {sections.map(section => (
                      <Picker.Item key={section.id} label={section.name} value={section.id} />
                    ))}
                  </Picker>
                </View>
              </View>
            )}

            <TouchableOpacity
              style={[styles.button, !isValid && styles.buttonDisabled]}
              onPress={handleUpdateCard}
              disabled={!isValid}>
              <Text style={styles.buttonText}>{t('card.updateButton')}</Text>
            </TouchableOpacity>

            <TouchableOpacity style={styles.deleteButton} onPress={handleDeleteCard}>
              <Text style={styles.deleteButtonText}>{t('card.deleteButton')}</Text>
            </TouchableOpacity>

            <TouchableOpacity style={styles.cancelButton} onPress={() => navigation.goBack()}>
              <Text style={styles.cancelText}>{t('common.cancel')}</Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  keyboardAvoid: {
    flex: 1,
  },
  scrollView: {
    flex: 1,
  },
  content: {
    padding: 20,
  },
  title: {
    fontSize: 32,
    fontWeight: 'bold',
    textAlign: 'center',
    marginBottom: 30,
    color: '#333',
  },
  label: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 8,
    marginTop: 10,
  },
  input: {
    backgroundColor: '#fff',
    padding: 15,
    borderRadius: 10,
    fontSize: 16,
    marginBottom: 15,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  textArea: {
    height: 80,
    textAlignVertical: 'top',
  },
  directionContainer: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 20,
  },
  directionButton: {
    flex: 1,
    padding: 12,
    borderRadius: 8,
    backgroundColor: '#f5f5f5',
    borderWidth: 2,
    borderColor: '#ddd',
    alignItems: 'center',
  },
  directionButtonActive: {
    backgroundColor: '#007AFF',
    borderColor: '#007AFF',
  },
  directionText: {
    fontSize: 14,
    color: '#666',
    fontWeight: '600',
  },
  directionTextActive: {
    color: '#fff',
  },
  suggestionsContainer: {
    marginBottom: 15,
  },
  suggestionsLabel: {
    fontSize: 14,
    color: '#666',
    marginBottom: 8,
  },
  suggestionsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  suggestionTag: {
    backgroundColor: '#e3f2fd',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 15,
    borderWidth: 1,
    borderColor: '#2196F3',
  },
  suggestionText: {
    color: '#2196F3',
    fontSize: 14,
  },
  tagsContainer: {
    marginBottom: 20,
  },
  tagsLabel: {
    fontSize: 14,
    color: '#666',
    marginBottom: 8,
  },
  tagsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  tagBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#007AFF',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 15,
  },
  tagText: {
    color: '#fff',
    fontSize: 14,
    marginRight: 6,
  },
  tagRemove: {
    color: '#fff',
    fontSize: 18,
    fontWeight: 'bold',
  },
  pickerContainer: {
    marginBottom: 20,
  },
  pickerLabel: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 10,
  },
  pickerWrapper: {
    backgroundColor: '#fff',
    borderRadius: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  picker: {
    height: 50,
  },
  button: {
    backgroundColor: '#007AFF',
    padding: 15,
    borderRadius: 10,
    alignItems: 'center',
    marginBottom: 15,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 3,
  },
  buttonDisabled: {
    backgroundColor: '#ccc',
    opacity: 0.6,
  },
  buttonText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '600',
  },
  deleteButton: {
    backgroundColor: '#ff3b30',
    padding: 15,
    borderRadius: 10,
    alignItems: 'center',
    marginBottom: 15,
  },
  deleteButtonText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '600',
  },
  cancelButton: {
    alignItems: 'center',
    marginBottom: 20,
  },
  cancelText: {
    color: '#007AFF',
    fontSize: 16,
  },
});
