import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  SafeAreaView,
  Alert,
} from 'react-native';
import learningService from '../services/learningService';
import { uiLogger } from '../utils/logger';
import { CreateDeckScreenProps } from '../navigation/types';

export const CreateDeckScreen: React.FC<CreateDeckScreenProps> = ({ navigation }) => {
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [tags, setTags] = useState('');

  const handleCreateDeck = async () => {
    if (!name.trim()) {
      Alert.alert('Erreur', 'Veuillez saisir un nom pour le deck');
      return;
    }

    try {
      const tagArray = tags
        .split(',')
        .map(t => t.trim())
        .filter(t => t);
      const deck = await learningService.createDeck({
        name: name.trim(),
        description: description.trim(),
        tags: tagArray,
        notificationsEnabled: true,
      });
      uiLogger.info('Deck créé avec succès:', deck);
      Alert.alert('Succès', 'Deck créé avec succès');
      navigation.goBack();
    } catch (error) {
      uiLogger.error('Erreur lors de la création du deck:', error);
      Alert.alert(
        'Erreur',
        `Impossible de créer le deck: ${error instanceof Error ? error.message : String(error)}`
      );
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.content}>
        <Text style={styles.title}>Créer un Deck</Text>

        <TextInput
          style={styles.input}
          placeholder="Nom du deck"
          value={name}
          onChangeText={setName}
          testID="deck-name-input"
        />

        <TextInput
          style={[styles.input, styles.textArea]}
          placeholder="Description (optionnel)"
          value={description}
          onChangeText={setDescription}
          multiline
          numberOfLines={3}
          testID="deck-description-input"
        />

        <TextInput
          style={styles.input}
          placeholder="Tags (séparés par des virgules)"
          value={tags}
          onChangeText={setTags}
          testID="deck-tags-input"
        />

        <TouchableOpacity
          style={styles.button}
          onPress={handleCreateDeck}
          testID="create-deck-button">
          <Text style={styles.buttonText}>Créer le Deck</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.cancelButton}
          onPress={() => navigation.goBack()}
          testID="cancel-button">
          <Text style={styles.cancelText}>Annuler</Text>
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
