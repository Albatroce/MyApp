import React, { useState } from 'react';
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
import { Deck } from '../types/Learning';
import { ImportCSVScreenProps } from '../navigation/types';
import { useTranslation } from 'react-i18next';

// E08-T07: Expected app field names
const EXPECTED_FIELDS = ['question', 'answer', 'tags', 'section', 'direction'] as const;

export const ImportCSVScreen: React.FC<ImportCSVScreenProps> = ({ navigation, route }) => {
  const { t } = useTranslation();
  const [csvContent, setCsvContent] = useState('');
  const [decks, setDecks] = useState<Deck[]>([]);
  const [selectedDeckId, setSelectedDeckId] = useState<string>(route?.params?.deckId || '');
  const [importResults, setImportResults] = useState<{ success: number; errors: string[] } | null>(
    null
  );
  // E08-T07: Encoding warning
  const [encodingWarning, setEncodingWarning] = useState<string | null>(null);
  // E08-T08: Column mapping
  const [csvHeaders, setCsvHeaders] = useState<string[]>([]);
  const [columnMapping, setColumnMapping] = useState<Record<string, string>>({});
  const [showMapping, setShowMapping] = useState(false);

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

  // E08-T07: Check for common encoding issues (mojibake)
  const checkEncoding = (csv: string): string | null => {
    const mojibakePatterns = [
      /Ã©/g,
      /Ã¨/g,
      /Ã /g,
      /Ã¢/g,
      /Ã®/g,
      /Ã´/g,
      /Ã»/g,
      /Ã§/g,
      /Ã¹/g,
      /Ã¼/g,
      /Ã«/g,
      /Ã¯/g,
    ];
    for (const pattern of mojibakePatterns) {
      if (pattern.test(csv)) {
        return t('import.encodingWarning');
      }
    }
    return null;
  };

  const parseCSV = (csv: string): Array<Record<string, string>> => {
    const lines = csv.trim().split('\n');
    if (lines.length === 0) return [];

    // E08-T07: Check encoding
    const warning = checkEncoding(csv);
    setEncodingWarning(warning);

    // Détecter le séparateur (virgule ou point-virgule)
    const firstLine = lines[0];
    const separator = firstLine.includes(';') ? ';' : ',';

    // Parser la première ligne comme en-têtes
    const headers = lines[0].split(separator).map(h => h.trim().toLowerCase());
    setCsvHeaders(headers);

    // E08-T08: Check if headers match expected fields
    const knownHeaders = [
      'question',
      'q',
      'answer',
      'r',
      'réponse',
      'reponse',
      'tags',
      'tag',
      'section',
      'direction',
    ];
    const hasUnknownHeaders = headers.some(h => !knownHeaders.includes(h));
    const missingRequired =
      !headers.some(h => ['question', 'q'].includes(h)) ||
      !headers.some(h => ['answer', 'r', 'réponse', 'reponse'].includes(h));

    if (hasUnknownHeaders || missingRequired) {
      // Initialize default mapping
      const defaultMapping: Record<string, string> = {};
      for (const field of EXPECTED_FIELDS) {
        const matchingHeader = headers.find(h => {
          if (field === 'question') return ['question', 'q'].includes(h);
          if (field === 'answer') return ['answer', 'r', 'réponse', 'reponse'].includes(h);
          if (field === 'tags') return ['tags', 'tag'].includes(h);
          return h === field;
        });
        defaultMapping[field] = matchingHeader || '';
      }
      setColumnMapping(defaultMapping);
      setShowMapping(true);
    } else {
      setShowMapping(false);
    }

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
      Alert.alert(t('common.error'), t('import.emptyCSV'));
      return;
    }

    if (!selectedDeckId) {
      Alert.alert(t('common.error'), t('import.noDeck'));
      return;
    }

    try {
      const data = parseCSV(csvContent);
      const errors: string[] = [];
      let successCount = 0;

      // Limitation à 200 cartes
      if (data.length > 200) {
        Alert.alert(t('common.error'), t('import.limitExceeded', { count: data.length }), [
          { text: 'OK' },
        ]);
        return;
      }

      for (let i = 0; i < data.length; i++) {
        const row = data[i];
        const lineNumber = i + 2; // +2 car ligne 1 = en-têtes, et index commence à 0

        // E08-T08: Use column mapping if active, else use default flexible mapping
        let question: string;
        let answer: string;
        let rawTags: string;
        let sectionName: string;
        let direction: string;

        if (showMapping && Object.values(columnMapping).some(v => v)) {
          question = columnMapping.question ? row[columnMapping.question] || '' : '';
          answer = columnMapping.answer ? row[columnMapping.answer] || '' : '';
          rawTags = columnMapping.tags ? row[columnMapping.tags] || '' : '';
          sectionName = columnMapping.section ? row[columnMapping.section] || '' : '';
          direction = columnMapping.direction
            ? (row[columnMapping.direction] || 'both').toLowerCase()
            : 'both';
        } else {
          question = row.question || row.q || '';
          answer = row.answer || row.r || row['réponse'] || row.reponse || '';
          rawTags = row.tags || row.tag || '';
          sectionName = row.section || '';
          direction = (row.direction || 'both').toLowerCase();
        }

        const tags = rawTags
          .split(',')
          .map(tagStr => tagStr.trim())
          .filter(tagStr => tagStr);

        // Validation
        if (!question.trim() || !answer.trim()) {
          errors.push(t('import.lineError', { line: lineNumber }));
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
          errors.push(t('import.lineCreateError', { line: lineNumber }));
        }
      }

      setImportResults({ success: successCount, errors });

      if (errors.length === 0) {
        Alert.alert(t('import.importSuccess'), t('import.importedCards', { count: successCount }));
        navigation.goBack();
      } else {
        Alert.alert(
          t('import.importComplete'),
          t('import.importCompleteDetail', { success: successCount, errors: errors.length })
        );
      }
    } catch {
      Alert.alert(t('common.error'), t('import.parseError'));
    }
  };

  const csvTemplate = `question,answer,tags,section,direction
Qu'est-ce que React?,Une bibliothèque JavaScript pour créer des interfaces utilisateur,react,javascript,both
Qu'est-ce que TypeScript?,Un sur-ensemble typé de JavaScript,typescript,javascript,both`;

  return (
    <SafeAreaView style={styles.container}>
      <KeyboardAvoidingView
        testID="import-csv-screen"
        style={styles.keyboardAvoid}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 20}>
        <ScrollView style={styles.scrollView}>
          <View style={styles.content}>
            <Text style={styles.title}>{t('import.title')}</Text>

            <Text style={styles.helpText} testID="csv-format-help">
              {t('import.formatHelp')}
            </Text>

            <View style={styles.pickerContainer}>
              <Text style={styles.pickerLabel}>{t('import.deckLabel')}</Text>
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

            <Text style={styles.label}>{t('import.contentLabel')}</Text>
            <TextInput
              style={[styles.input, styles.textArea]}
              placeholder={t('import.placeholder')}
              value={csvContent}
              onChangeText={text => {
                setCsvContent(text);
                // E08-T07 & T08: Parse headers on content change for encoding/mapping detection
                if (text.trim()) {
                  parseCSV(text);
                } else {
                  setEncodingWarning(null);
                  setShowMapping(false);
                  setCsvHeaders([]);
                }
              }}
              multiline
              numberOfLines={10}
              testID="csv-input"
            />

            <TouchableOpacity
              style={styles.templateButton}
              onPress={() => setCsvContent(csvTemplate)}>
              <Text style={styles.templateButtonText}>{t('import.loadExample')}</Text>
            </TouchableOpacity>

            {/* E08-T07: Encoding warning */}
            {encodingWarning && (
              <View style={styles.warningContainer} testID="encoding-warning">
                <Text style={styles.warningText}>{encodingWarning}</Text>
              </View>
            )}

            {/* E08-T08: Column mapping UI */}
            {showMapping && csvHeaders.length > 0 && (
              <View style={styles.mappingContainer} testID="column-mapping">
                <Text style={styles.mappingTitle}>{t('import.columnMapping')}</Text>
                <Text style={styles.mappingHelp}>{t('import.columnMappingHelp')}</Text>
                {EXPECTED_FIELDS.map(field => (
                  <View key={field} style={styles.mappingRow}>
                    <Text style={styles.mappingLabel}>
                      {field === 'question'
                        ? t('import.mappingQuestion')
                        : field === 'answer'
                        ? t('import.mappingAnswer')
                        : field === 'tags'
                        ? t('import.mappingTags')
                        : field === 'section'
                        ? t('import.mappingSection')
                        : t('import.mappingDirection')}
                    </Text>
                    <View style={styles.mappingPickerWrapper}>
                      <Picker
                        selectedValue={columnMapping[field] || ''}
                        onValueChange={(value: string) =>
                          setColumnMapping(prev => ({ ...prev, [field]: value }))
                        }
                        style={styles.mappingPicker}>
                        <Picker.Item label={t('import.notMapped')} value="" />
                        {csvHeaders.map(header => (
                          <Picker.Item key={header} label={header} value={header} />
                        ))}
                      </Picker>
                    </View>
                  </View>
                ))}
              </View>
            )}

            {importResults && (
              <View style={styles.resultsContainer} testID="import-results">
                <Text style={styles.resultsTitle}>{t('import.resultsTitle')}</Text>
                <Text style={styles.resultsText}>
                  {t('import.importedCount', { count: importResults.success })}
                </Text>
                {importResults.errors.length > 0 && (
                  <View style={styles.errorsContainer}>
                    <Text style={styles.errorsTitle}>{t('import.errorsTitle')}</Text>
                    {importResults.errors.slice(0, 10).map((error, index) => (
                      <Text key={index} style={styles.errorText}>
                        {error}
                      </Text>
                    ))}
                    {importResults.errors.length > 10 && (
                      <Text style={styles.moreErrors}>
                        {t('import.moreErrors', { count: importResults.errors.length - 10 })}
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
              <Text style={styles.buttonText}>{t('import.importButton')}</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.cancelButton}
              onPress={() => navigation.goBack()}
              testID="cancel-button">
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
  // E08-T07: Encoding warning styles
  warningContainer: {
    backgroundColor: '#fff3e0',
    padding: 12,
    borderRadius: 8,
    marginBottom: 15,
    borderLeftWidth: 3,
    borderLeftColor: '#ff9500',
  },
  warningText: {
    fontSize: 13,
    color: '#e65100',
  },
  // E08-T08: Column mapping styles
  mappingContainer: {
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
  mappingTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 6,
  },
  mappingHelp: {
    fontSize: 12,
    color: '#666',
    marginBottom: 12,
  },
  mappingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  mappingLabel: {
    width: 90,
    fontSize: 13,
    fontWeight: '600',
    color: '#333',
  },
  mappingPickerWrapper: {
    flex: 1,
    backgroundColor: '#f9f9f9',
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#ddd',
  },
  mappingPicker: {
    height: 40,
  },
});
