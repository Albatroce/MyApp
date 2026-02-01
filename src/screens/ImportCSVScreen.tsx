import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  SafeAreaView,
  Alert,
  ScrollView,
} from 'react-native';
import { Picker } from '@react-native-picker/picker';
import learningService from '../services/learningService';
import { Deck } from '../types/Learning';

interface ImportCSVScreenProps {
  navigation: any;
  route?: { params?: { deckId?: string } };
}

export const ImportCSVScreen: React.FC<ImportCSVScreenProps> = ({ navigation, route }) => {
  const [csvContent, setCsvContent] = useState('');
  const [decks, setDecks] = useState<Deck[]>([]);
  const [selectedDeckId, setSelectedDeckId] = useState<string>(route?.params?.deckId || '');
  const [importResults, setImportResults] = useState<{ success: number; errors: string[] } | null>(
    null
  );

  const loadDecks = async () => {
    try {
      const allDecks = await learningService.getAllDecks();
      setDecks(allDecks);
      if (allDecks.length > 0 && !selectedDeckId) {
        setSelectedDeckId(allDecks[0].id);
      }
    } catch {
      // Error loading decks
    }
  };

  React.useEffect(() => {
    loadDecks();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const parseCSV = (csv: string): Array<Record<string, string>> => {
    const lines = csv.trim().split('\n');
    if (lines.length === 0) return [];

    // Détecter le séparateur (virgule ou point-virgule)
    const firstLine = lines[0];
    const separator = firstLine.includes(';') ? ';' : ',';

    // Parser la première ligne comme en-têtes
    const headers = lines[0].split(separator).map(h => h.trim().toLowerCase());

    // Parser les lignes de données
    const data: Array<Record<string, string>> = [];
    for (let i = 1; i < lines.length; i++) {
      const values = lines[i].split(separator).map(v => v.trim());
      if (values.length === headers.length) {
        const row: Record<string, string> = {};
        headers.forEach((header, index) => {
          row[header] = values[index] || '';
        });
        data.push(row);
      }
    }

    return data;
  };

  const handleImport = async () => {
    if (!csvContent.trim()) {
      Alert.alert('Erreur', 'Veuillez coller le contenu CSV');
      return;
    }

    if (!selectedDeckId) {
      Alert.alert('Erreur', 'Veuillez sélectionner un deck');
      return;
    }

    try {
      const data = parseCSV(csvContent);
      const errors: string[] = [];
      let successCount = 0;

      // Limitation à 200 cartes
      if (data.length > 200) {
        Alert.alert(
          'Limite dépassée',
          `Le fichier contient ${data.length} cartes, ce qui dépasse la limite de 200 cartes par import.\n\nPour éviter les problèmes de performance, veuillez diviser votre fichier en plusieurs lots de 200 cartes maximum.\n\nSuggestion : Importez les 200 premières lignes, puis les suivantes dans un deuxième import.`,
          [{ text: 'OK' }]
        );
        return;
      }

      for (let i = 0; i < data.length; i++) {
        const row = data[i];
        const lineNumber = i + 2; // +2 car ligne 1 = en-têtes, et index commence à 0

        // Mapping des colonnes (flexible)
        const question = row.question || row.q || row.question || '';
        const answer = row.answer || row.r || row['réponse'] || row.reponse || '';
        const tags = (row.tags || row.tag || row.tag || '')
          .split(',')
          .map(t => t.trim())
          .filter(t => t);
        const sectionName = row.section || row.section || '';
        const direction = (row.direction || row.direction || 'both').toLowerCase();

        // Validation
        if (!question.trim() || !answer.trim()) {
          errors.push(`Ligne ${lineNumber}: Question ou réponse manquante`);
          continue;
        }

        try {
          // Récupérer ou créer la section si nécessaire
          let sectionId: string | undefined;
          if (sectionName) {
            const sections = await learningService.getSectionsByDeckId(selectedDeckId);
            let section = sections.find(s => s.name.toLowerCase() === sectionName.toLowerCase());
            if (!section) {
              section = await learningService.createSection({
                deckId: selectedDeckId,
                name: sectionName,
              });
            }
            sectionId = section.id;
          }

          await learningService.createCard({
            deckId: selectedDeckId,
            sectionId,
            question: question.trim(),
            answer: answer.trim(),
            tags,
            direction:
              direction === 'recto' || direction === 'verso' || direction === 'both'
                ? (direction as 'recto' | 'verso' | 'both')
                : 'both',
          });

          successCount++;
        } catch {
          errors.push(`Ligne ${lineNumber}: Erreur lors de la création`);
        }
      }

      setImportResults({ success: successCount, errors });

      if (errors.length === 0) {
        Alert.alert('Succès', `${successCount} carte(s) importée(s) avec succès`);
        navigation.goBack();
      } else {
        Alert.alert(
          'Import terminé',
          `${successCount} carte(s) importée(s), ${errors.length} erreur(s)`
        );
      }
    } catch {
      Alert.alert('Erreur', 'Impossible de parser le fichier CSV');
    }
  };

  const csvTemplate = `question,answer,tags,section,direction
Qu'est-ce que React?,Une bibliothèque JavaScript pour créer des interfaces utilisateur,react,javascript,both
Qu'est-ce que TypeScript?,Un sur-ensemble typé de JavaScript,typescript,javascript,both`;

  return (
    <SafeAreaView style={styles.container} testID="import-csv-screen">
      <ScrollView style={styles.scrollView}>
        <View style={styles.content}>
          <Text style={styles.title}>Importer des Cartes (CSV)</Text>

          <Text style={styles.helpText} testID="csv-format-help">
            Format CSV attendu: question, answer, tags (séparés par virgules), section (optionnel),
            direction (recto/verso/both)
          </Text>

          <View style={styles.pickerContainer}>
            <Text style={styles.pickerLabel}>Deck de destination *</Text>
            <View style={styles.pickerWrapper}>
              <Picker
                selectedValue={selectedDeckId}
                onValueChange={(itemValue: string) => setSelectedDeckId(itemValue)}
                style={styles.picker}>
                {decks.map(deck => (
                  <Picker.Item key={deck.id} label={deck.name} value={deck.id} />
                ))}
              </Picker>
            </View>
          </View>

          <Text style={styles.label}>Contenu CSV *</Text>
          <TextInput
            style={[styles.input, styles.textArea]}
            placeholder="Collez ici le contenu de votre fichier CSV..."
            value={csvContent}
            onChangeText={setCsvContent}
            multiline
            numberOfLines={10}
            testID="csv-input"
          />

          <TouchableOpacity
            style={styles.templateButton}
            onPress={() => setCsvContent(csvTemplate)}>
            <Text style={styles.templateButtonText}>Charger un exemple</Text>
          </TouchableOpacity>

          {importResults && (
            <View style={styles.resultsContainer} testID="import-results">
              <Text style={styles.resultsTitle}>Résultats de l'import:</Text>
              <Text style={styles.resultsText}>✓ {importResults.success} carte(s) importée(s)</Text>
              {importResults.errors.length > 0 && (
                <View style={styles.errorsContainer}>
                  <Text style={styles.errorsTitle}>Erreurs:</Text>
                  {importResults.errors.slice(0, 10).map((error, index) => (
                    <Text key={index} style={styles.errorText}>
                      {error}
                    </Text>
                  ))}
                  {importResults.errors.length > 10 && (
                    <Text style={styles.moreErrors}>
                      ... et {importResults.errors.length - 10} autre(s) erreur(s)
                    </Text>
                  )}
                </View>
              )}
            </View>
          )}

          <TouchableOpacity
            style={[
              styles.button,
              (!csvContent.trim() || !selectedDeckId) && styles.buttonDisabled,
            ]}
            onPress={handleImport}
            disabled={!csvContent.trim() || !selectedDeckId}
            testID="import-button">
            <Text style={styles.buttonText}>Importer</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.cancelButton}
            onPress={() => navigation.goBack()}
            testID="cancel-button">
            <Text style={styles.cancelText}>Annuler</Text>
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
    fontSize: 32,
    fontWeight: 'bold',
    textAlign: 'center',
    marginBottom: 20,
    color: '#333',
  },
  helpText: {
    fontSize: 14,
    color: '#666',
    marginBottom: 20,
    fontStyle: 'italic',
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
    fontSize: 14,
    marginBottom: 15,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  textArea: {
    height: 200,
    textAlignVertical: 'top',
    fontFamily: 'monospace',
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
  templateButton: {
    backgroundColor: '#e3f2fd',
    padding: 12,
    borderRadius: 8,
    alignItems: 'center',
    marginBottom: 20,
    borderWidth: 1,
    borderColor: '#2196F3',
  },
  templateButtonText: {
    color: '#2196F3',
    fontSize: 14,
    fontWeight: '600',
  },
  resultsContainer: {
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
  resultsTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 10,
  },
  resultsText: {
    fontSize: 14,
    color: '#34C759',
    marginBottom: 10,
  },
  errorsContainer: {
    marginTop: 10,
  },
  errorsTitle: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#FF3B30',
    marginBottom: 5,
  },
  errorText: {
    fontSize: 12,
    color: '#FF3B30',
    marginBottom: 3,
  },
  moreErrors: {
    fontSize: 12,
    color: '#666',
    fontStyle: 'italic',
    marginTop: 5,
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
