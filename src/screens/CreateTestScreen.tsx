import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  ScrollView,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { testService } from '../services/testService';
import { Test } from '../types/Test';
import { CreateTestScreenProps } from '../navigation/types';
import { useTranslation } from 'react-i18next';

interface QuestionFormState {
  id?: string;
  text: string;
  type: 'text' | 'multiple-choice' | 'yes-no';
  options: string[];
  correctAnswer?: number;
}

export const CreateTestScreen: React.FC<CreateTestScreenProps> = ({ navigation, route }) => {
  const { t } = useTranslation();
  const deckId = route.params?.deckId;
  const [testName, setTestName] = useState('');
  const [questions, setQuestions] = useState<QuestionFormState[]>([]);
  const [currentQuestion, setCurrentQuestion] = useState<QuestionFormState>({
    text: '',
    type: 'text',
    options: [],
  });
  const [newOption, setNewOption] = useState('');

  const addQuestion = () => {
    if (!currentQuestion.text.trim()) {
      Alert.alert(t('common.error'), t('test.emptyQuestion'));
      return;
    }

    if (currentQuestion.type === 'multiple-choice' && currentQuestion.options.length < 2) {
      Alert.alert(t('common.error'), t('test.needOptions'));
      return;
    }

    // Note: These are temporary question forms until saved with a testId
    setQuestions([...questions, currentQuestion as any]);
    setCurrentQuestion({ text: '', type: 'text', options: [] });
    setNewOption('');
  };

  const addOption = () => {
    if (newOption.trim()) {
      setCurrentQuestion({
        ...currentQuestion,
        options: [...currentQuestion.options, newOption.trim()],
      });
      setNewOption('');
    }
  };

  const removeOption = (index: number) => {
    setCurrentQuestion({
      ...currentQuestion,
      options: currentQuestion.options.filter((_, i) => i !== index),
    });
  };

  const removeQuestion = (index: number) => {
    setQuestions(questions.filter((_, i) => i !== index));
  };

  const saveTest = async () => {
    if (!testName.trim()) {
      Alert.alert(t('common.error'), t('test.emptyName'));
      return;
    }

    if (questions.length === 0) {
      Alert.alert(t('common.error'), t('test.noQuestions'));
      return;
    }

    try {
      // Transform QuestionFormState to Question format
      const formattedQuestions: Test['questions'] = questions.map((q, index) => ({
        id: q.id || `q-${Date.now()}-${index}`,
        testId: '', // Will be set by the service
        question: q.text,
        type: 'single-choice' as const,
        options: q.options,
        correctAnswer: q.correctAnswer ?? 0,
      }));
      await testService.createTest({
        name: testName,
        deckId,
        questions: formattedQuestions,
      });
      Alert.alert(t('common.success'), t('test.createSuccess'), [
        { text: 'OK', onPress: () => navigation.goBack() },
      ]);
    } catch {
      Alert.alert(t('common.error'), t('test.createError'));
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity style={styles.backButton} onPress={() => navigation.goBack()}>
          <Text style={styles.backButtonText}>{'← ' + t('common.back')}</Text>
        </TouchableOpacity>
        <Text style={styles.title}>{t('test.createTitle')}</Text>
      </View>

      <ScrollView style={styles.content}>
        <View style={styles.section}>
          <Text style={styles.label}>{t('test.testName')}</Text>
          <TextInput
            style={styles.input}
            value={testName}
            onChangeText={setTestName}
            placeholder={t('test.testNamePlaceholder')}
          />
        </View>

        <View style={styles.section}>
          <Text style={styles.label}>{t('test.questions', { count: questions.length })}</Text>

          {questions.map((q, index) => (
            <View key={q.id} style={styles.questionItem}>
              <Text style={styles.questionText}>
                {index + 1}. {q.text} ({q.type})
              </Text>
              <TouchableOpacity
                style={styles.removeQuestionButton}
                onPress={() => removeQuestion(index)}>
                <Text style={styles.removeQuestionText}>{t('test.removeQuestion')}</Text>
              </TouchableOpacity>
            </View>
          ))}

          <View style={styles.addQuestionContainer}>
            <Text style={styles.label}>{t('test.newQuestion')}</Text>
            <TextInput
              style={styles.input}
              value={currentQuestion.text}
              onChangeText={text => setCurrentQuestion({ ...currentQuestion, text })}
              placeholder={t('test.questionPlaceholder')}
            />

            <View style={styles.typeSelector}>
              <TouchableOpacity
                style={[
                  styles.typeButton,
                  currentQuestion.type === 'text' && styles.typeButtonActive,
                ]}
                onPress={() =>
                  setCurrentQuestion({ ...currentQuestion, type: 'text', options: [] })
                }>
                <Text
                  style={[
                    styles.typeButtonText,
                    currentQuestion.type === 'text' && styles.typeButtonTextActive,
                  ]}>
                  {t('test.typeText')}
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[
                  styles.typeButton,
                  currentQuestion.type === 'yes-no' && styles.typeButtonActive,
                ]}
                onPress={() =>
                  setCurrentQuestion({ ...currentQuestion, type: 'yes-no', options: [] })
                }>
                <Text
                  style={[
                    styles.typeButtonText,
                    currentQuestion.type === 'yes-no' && styles.typeButtonTextActive,
                  ]}>
                  {t('test.typeYesNo')}
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[
                  styles.typeButton,
                  currentQuestion.type === 'multiple-choice' && styles.typeButtonActive,
                ]}
                onPress={() => setCurrentQuestion({ ...currentQuestion, type: 'multiple-choice' })}>
                <Text
                  style={[
                    styles.typeButtonText,
                    currentQuestion.type === 'multiple-choice' && styles.typeButtonTextActive,
                  ]}>
                  {t('test.typeMultiple')}
                </Text>
              </TouchableOpacity>
            </View>

            {currentQuestion.type === 'multiple-choice' && (
              <View style={styles.optionsContainer}>
                <Text style={styles.label}>{t('test.options')}</Text>
                {currentQuestion.options.map((opt, index) => (
                  <View key={index} style={styles.optionItem}>
                    <Text style={styles.optionText}>{opt}</Text>
                    <TouchableOpacity
                      style={styles.removeOptionButton}
                      onPress={() => removeOption(index)}>
                      <Text style={styles.removeOptionText}>×</Text>
                    </TouchableOpacity>
                  </View>
                ))}
                <View style={styles.addOptionContainer}>
                  <TextInput
                    style={[styles.input, styles.optionInput]}
                    value={newOption}
                    onChangeText={setNewOption}
                    placeholder={t('test.addOptionPlaceholder')}
                  />
                  <TouchableOpacity style={styles.addOptionButton} onPress={addOption}>
                    <Text style={styles.addOptionText}>+</Text>
                  </TouchableOpacity>
                </View>
              </View>
            )}

            <TouchableOpacity style={styles.addQuestionButton} onPress={addQuestion}>
              <Text style={styles.addQuestionButtonText}>{t('test.addQuestion')}</Text>
            </TouchableOpacity>
          </View>
        </View>
      </ScrollView>

      <TouchableOpacity style={styles.saveButton} onPress={saveTest}>
        <Text style={styles.saveButtonText}>{t('test.saveTest')}</Text>
      </TouchableOpacity>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 20,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#e0e0e0',
  },
  backButton: {
    marginRight: 15,
  },
  backButtonText: {
    fontSize: 16,
    color: '#007AFF',
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#333',
  },
  content: {
    flex: 1,
    padding: 20,
  },
  section: {
    marginBottom: 30,
  },
  label: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
    marginBottom: 10,
  },
  input: {
    backgroundColor: '#fff',
    padding: 15,
    borderRadius: 8,
    fontSize: 16,
    borderWidth: 1,
    borderColor: '#e0e0e0',
  },
  questionItem: {
    backgroundColor: '#fff',
    padding: 15,
    borderRadius: 8,
    marginBottom: 10,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  questionText: {
    flex: 1,
    fontSize: 14,
    color: '#333',
  },
  removeQuestionButton: {
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  removeQuestionText: {
    color: '#FF3B30',
    fontSize: 14,
  },
  addQuestionContainer: {
    backgroundColor: '#fff',
    padding: 15,
    borderRadius: 8,
    marginTop: 15,
  },
  typeSelector: {
    flexDirection: 'row',
    marginTop: 15,
    gap: 10,
  },
  typeButton: {
    flex: 1,
    padding: 10,
    borderRadius: 8,
    backgroundColor: '#f0f0f0',
    alignItems: 'center',
  },
  typeButtonActive: {
    backgroundColor: '#007AFF',
  },
  typeButtonText: {
    color: '#666',
    fontSize: 14,
    fontWeight: '600',
  },
  typeButtonTextActive: {
    color: '#fff',
  },
  optionsContainer: {
    marginTop: 15,
  },
  optionItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#f9f9f9',
    padding: 10,
    borderRadius: 5,
    marginBottom: 5,
  },
  optionText: {
    flex: 1,
    fontSize: 14,
    color: '#333',
  },
  removeOptionButton: {
    padding: 5,
  },
  removeOptionText: {
    color: '#FF3B30',
    fontSize: 20,
    fontWeight: 'bold',
  },
  addOptionContainer: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 10,
  },
  optionInput: {
    flex: 1,
    marginBottom: 0,
  },
  addOptionButton: {
    backgroundColor: '#007AFF',
    width: 50,
    height: 50,
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
  },
  addOptionText: {
    color: '#fff',
    fontSize: 24,
    fontWeight: 'bold',
  },
  addQuestionButton: {
    backgroundColor: '#34C759',
    padding: 15,
    borderRadius: 8,
    alignItems: 'center',
    marginTop: 15,
  },
  addQuestionButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  saveButton: {
    backgroundColor: '#007AFF',
    padding: 20,
    margin: 20,
    borderRadius: 10,
    alignItems: 'center',
  },
  saveButtonText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '600',
  },
});
