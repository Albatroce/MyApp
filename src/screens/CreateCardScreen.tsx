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
import { Section } from '../types/Learning';
import { uiLogger } from '../utils/logger';
import { CreateCardScreenProps } from '../navigation/types';
import { useTranslation } from 'react-i18next';

export const CreateCardScreen: React.FC<CreateCardScreenProps> = ({ navigation, route }) => {
  const { deckId } = route.params;
  const { t } = useTranslation();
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

  useEffect(() => {
    loadSections();
    loadAllTags();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (tagInput.length > 0) {
      filterSuggestedTags(tagInput);
    } else {
      setSuggestedTags([]);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tagInput]);

  const loadSections = async () => {
    try {
      const sectionsData = await learningService.getSectionsByDeckId(deckId);
      setSections(sectionsData);
      // Si une seule section, la sélectionner automatiquement
      if (sectionsData.length === 1) {
        setSelectedSectionId(sectionsData[0].id);
      }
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
    setSuggestedTags(filtered.slice(0, 5)); // Limiter à 5 suggestions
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
    // Si l'utilisateur appuie sur virgule ou Entrée, ajouter le tag
    if (text.endsWith(',') || text.endsWith(' ')) {
      const tag = text.slice(0, -1).trim();
      if (tag) {
        addTag(tag);
      }
    }
  };

  const handleCreateCard = async () => {
    if (!question.trim() || !answer.trim()) {
      Alert.alert(t('common.error'), t('card.emptyFields'));
      return;
    }

    // US: Sélection de la section obligatoire si plusieurs présentes
    if (sections.length > 1 && !selectedSectionId) {
      Alert.alert(t('common.error'), t('card.selectSection'));
      return;
    }

    try {
      // Combiner les tags saisis et ceux sélectionnés
      const tagArray = [...selectedTags];
      if (tagInput.trim()) {
        tagArray.push(tagInput.trim());
      }
      // Ajouter aussi les tags de la chaîne selectedTags si présents
      const tagsFromString = selectedTags
        .filter((t: string) => t)
        .map((t: string) => t.trim())
        .filter((t: string) => t);
      tagsFromString.forEach((tag: string) => {
        if (!tagArray.includes(tag)) {
          tagArray.push(tag);
        }
      });

      // Pour l'image, on stocke l'URL (dans un MVP, on pourrait stocker l'URL de l'image question et réponse séparément)
      // Pour simplifier, on stocke l'image de la question dans le champ image
      const imageUrl = imageQuestion || imageAnswer || undefined;

      await learningService.createCard({
        deckId,
        sectionId: selectedSectionId || undefined,
        question: question.trim(),
        answer: answer.trim(),
        image: imageUrl,
        tags: tagArray,
        direction,
      });
      Alert.alert(t('common.success'), t('card.createSuccess'));
      navigation.goBack();
    } catch {
      Alert.alert(t('common.error'), t('card.createError'));
    }
  };

  const isValid = question.trim().length > 0 && answer.trim().length > 0;

  return (
    <SafeAreaView style={styles.container}>
      <KeyboardAvoidingView
        style={styles.keyboardAvoid}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 20}>
        <ScrollView style={styles.scrollView}>
          <View style={styles.content}>
            <Text style={styles.title}>{t('card.createTitle')}</Text>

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

            {/* US: Gérer la direction recto-verso manuellement */}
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

            {/* US: Ajouter des tags avec suggestions */}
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

            {/* Suggestions de tags */}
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

            {/* Affichage des tags sélectionnés en badges */}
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

            {/* US: Attribuer une carte à un deck et à une section */}
            <View style={styles.pickerContainer}>
              <Text style={styles.pickerLabel}>
                {sections.length > 1 ? t('card.sectionRequired') : t('card.sectionOptional')}
              </Text>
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

            {/* US: Bouton enregistrer actif uniquement si champs remplis */}
            <TouchableOpacity
              style={[styles.button, !isValid && styles.buttonDisabled]}
              onPress={handleCreateCard}
              disabled={!isValid}>
              <Text style={styles.buttonText}>{t('card.createButton')}</Text>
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
    marginBottom: 20,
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
  cancelButton: {
    alignItems: 'center',
    marginBottom: 20,
  },
  cancelText: {
    color: '#007AFF',
    fontSize: 16,
  },
});
