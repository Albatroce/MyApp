import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  Alert,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';
import learningService from '../services/learningService';
import { uiLogger } from '../utils/logger';
import { CreateDeckScreenProps } from '../navigation/types';

export const CreateDeckScreen: React.FC<CreateDeckScreenProps> = ({ navigation }) => {
  const { t } = useTranslation();
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [tags, setTags] = useState('');

  const handleCreateDeck = async () => {
    if (!name.trim()) {
      Alert.alert(t('common.error'), t('deck.emptyNameError'));
      return;
    }

    try {
      // E01-T08: Check for duplicate deck name
      const existingDecks = await learningService.getAllDecks();
      const duplicate = existingDecks.find(d => d.name.toLowerCase() === name.trim().toLowerCase());
      if (duplicate) {
        Alert.alert(t('common.error'), t('deck.duplicateError', { name: duplicate.name }));
        return;
      }

      const tagArray = tags
        .split(',')
        .map(tag => tag.trim())
        .filter(tag => tag);
      const deck = await learningService.createDeck({
        name: name.trim(),
        description: description.trim(),
        tags: tagArray,
        notificationsEnabled: true,
      });
      uiLogger.info('Deck créé avec succès:', deck);
      Alert.alert(t('common.success'), t('deck.createSuccess'));
      navigation.goBack();
    } catch (error) {
      uiLogger.error('Erreur lors de la création du deck:', error);
      Alert.alert(
        t('common.error'),
        t('deck.createError', { error: error instanceof Error ? error.message : String(error) })
      );
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <KeyboardAvoidingView
        style={styles.keyboardAvoid}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 20}>
        <View style={styles.content}>
          <Text style={styles.title}>{t('deck.createTitle')}</Text>

          <TextInput
            style={styles.input}
            placeholder={t('deck.namePlaceholder')}
            value={name}
            onChangeText={setName}
            testID="deck-name-input"
          />

          <TextInput
            style={[styles.input, styles.textArea]}
            placeholder={t('deck.descriptionPlaceholder')}
            value={description}
            onChangeText={setDescription}
            multiline
            numberOfLines={3}
            testID="deck-description-input"
          />

          <TextInput
            style={styles.input}
            placeholder={t('deck.tagsPlaceholder')}
            value={tags}
            onChangeText={setTags}
            testID="deck-tags-input"
          />

          <TouchableOpacity
            style={styles.button}
            onPress={handleCreateDeck}
            testID="create-deck-button">
            <Text style={styles.buttonText}>{t('deck.createButton')}</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.cancelButton}
            onPress={() => navigation.goBack()}
            testID="cancel-button">
            <Text style={styles.cancelText}>{t('common.cancel')}</Text>
          </TouchableOpacity>
        </View>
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
  content: {
    flex: 1,
    padding: 20,
  },
  title: {
    fontSize: 32,
    fontWeight: 'bold',
    textAlign: 'center',
    marginBottom: 40,
    color: '#333',
  },
  input: {
    backgroundColor: '#fff',
    padding: 15,
    borderRadius: 10,
    fontSize: 16,
    marginBottom: 20,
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
  buttonText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '600',
  },
  cancelButton: {
    alignItems: 'center',
  },
  cancelText: {
    color: '#007AFF',
    fontSize: 16,
  },
});
