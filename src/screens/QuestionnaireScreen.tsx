import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Alert,
  TextInput,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Test, Question, Answer } from '../types/Test';
import { testService } from '../services/testService';
import { QuestionnaireScreenProps } from '../navigation/types';
import { useTranslation } from 'react-i18next';

export const QuestionnaireScreen: React.FC<QuestionnaireScreenProps> = ({ navigation }) => {
  const { t } = useTranslation();
  const [tests, setTests] = useState<Test[]>([]);
  const [selectedTest, setSelectedTest] = useState<Test | null>(null);
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [answers, setAnswers] = useState<Answer[]>([]);
  const [currentAnswer, setCurrentAnswer] = useState<string | string[] | null>(null);
  const [executionId, setExecutionId] = useState<string | null>(null);

  useEffect(() => {
    loadTests();
  }, []);

  const loadTests = async () => {
    const allTests = await testService.getAllTests();
    setTests(allTests);
  };

  const startTest = async (test: Test) => {
    if (test.questions.length === 0) {
      Alert.alert(t('common.error'), t('questionnaire.noQuestions'));
      return;
    }

    try {
      const execution = await testService.createExecution(test.id, test.name);
      setSelectedTest(test);
      setExecutionId(execution.id);
      setCurrentQuestionIndex(0);
      setAnswers([]);
      setCurrentAnswer(null);
    } catch {
      Alert.alert(t('common.error'), t('questionnaire.loadError'));
    }
  };

  const handleAnswerChange = (value: string | string[]) => {
    setCurrentAnswer(value);
  };

  const handleNext = () => {
    if (currentAnswer === null || (Array.isArray(currentAnswer) && currentAnswer.length === 0)) {
      Alert.alert(t('common.error'), t('questionnaire.answerRequired'));
      return;
    }

    const currentQuestion = selectedTest!.questions[currentQuestionIndex];
    const newAnswer: Answer & { id: string } = {
      id: Date.now().toString(),
      questionId: currentQuestion.id,
      answer: currentAnswer,
      isCorrect: false, // Will be determined by evaluation logic
    };

    const newAnswers = [...answers, newAnswer];
    setAnswers(newAnswers);

    if (currentQuestionIndex < selectedTest!.questions.length - 1) {
      setCurrentQuestionIndex(currentQuestionIndex + 1);
      setCurrentAnswer(null);
    } else {
      finishTest(newAnswers);
    }
  };

  const finishTest = async (finalAnswers: Answer[]) => {
    if (executionId) {
      await testService.updateExecution(executionId, finalAnswers);
    }
    Alert.alert(t('questionnaire.completeTitle'), t('questionnaire.completeMessage'), [
      {
        text: 'OK',
        onPress: () => {
          setSelectedTest(null);
          setExecutionId(null);
          setCurrentQuestionIndex(0);
          setAnswers([]);
          setCurrentAnswer(null);
        },
      },
    ]);
  };

  const renderQuestion = (question: Question) => {
    switch (question.type) {
      case 'text':
        return (
          <TextInput
            style={styles.textInput}
            value={typeof currentAnswer === 'string' ? currentAnswer : ''}
            onChangeText={handleAnswerChange}
            placeholder={t('questionnaire.answerPlaceholder')}
            multiline
          />
        );

      case 'yes-no':
        return (
          <View style={styles.yesNoContainer}>
            <TouchableOpacity
              style={[styles.yesNoButton, currentAnswer === 'yes' && styles.yesNoButtonActive]}
              onPress={() => handleAnswerChange('yes')}>
              <Text
                style={[
                  styles.yesNoButtonText,
                  currentAnswer === 'yes' && styles.yesNoButtonTextActive,
                ]}>
                {t('questionnaire.yes')}
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.yesNoButton, currentAnswer === 'no' && styles.yesNoButtonActive]}
              onPress={() => handleAnswerChange('no')}>
              <Text
                style={[
                  styles.yesNoButtonText,
                  currentAnswer === 'no' && styles.yesNoButtonTextActive,
                ]}>
                {t('questionnaire.no')}
              </Text>
            </TouchableOpacity>
          </View>
        );

      case 'multiple-choice':
        return (
          <View style={styles.optionsContainer}>
            {question.options?.map((option, index) => {
              const isSelected = Array.isArray(currentAnswer) && currentAnswer.includes(option);
              return (
                <TouchableOpacity
                  key={index}
                  style={[styles.optionButton, isSelected && styles.optionButtonActive]}
                  onPress={() => {
                    const current = Array.isArray(currentAnswer) ? currentAnswer : [];
                    if (isSelected) {
                      handleAnswerChange(current.filter(a => a !== option));
                    } else {
                      handleAnswerChange([...current, option]);
                    }
                  }}>
                  <Text
                    style={[styles.optionButtonText, isSelected && styles.optionButtonTextActive]}>
                    {option}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        );

      default:
        return null;
    }
  };

  if (selectedTest) {
    const currentQuestion = selectedTest.questions[currentQuestionIndex];
    const progress = ((currentQuestionIndex + 1) / selectedTest.questions.length) * 100;

    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.header}>
          <TouchableOpacity
            style={styles.backButton}
            onPress={() => {
              Alert.alert(t('questionnaire.cancelTitle'), t('questionnaire.cancelConfirm'), [
                { text: t('common.no'), style: 'cancel' },
                {
                  text: t('common.yes'),
                  style: 'destructive',
                  onPress: () => {
                    setSelectedTest(null);
                    setExecutionId(null);
                    setCurrentQuestionIndex(0);
                    setAnswers([]);
                    setCurrentAnswer(null);
                  },
                },
              ]);
            }}>
            <Text style={styles.backButtonText}>{t('questionnaire.cancelButton')}</Text>
          </TouchableOpacity>
          <Text style={styles.title}>{selectedTest.name}</Text>
        </View>

        <View style={styles.progressContainer}>
          <View style={styles.progressBar}>
            <View style={[styles.progressFill, { width: `${progress}%` }]} />
          </View>
          <Text style={styles.progressText}>
            {t('questionnaire.questionProgress', {
              current: currentQuestionIndex + 1,
              total: selectedTest.questions.length,
            })}
          </Text>
        </View>

        <ScrollView style={styles.content}>
          <View style={styles.questionContainer}>
            <Text style={styles.questionText}>{currentQuestion.question}</Text>
            {renderQuestion(currentQuestion)}
          </View>
        </ScrollView>

        <View style={styles.footer}>
          <TouchableOpacity style={styles.nextButton} onPress={handleNext}>
            <Text style={styles.nextButtonText}>
              {currentQuestionIndex < selectedTest.questions.length - 1
                ? t('questionnaire.next')
                : t('questionnaire.finish')}
            </Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity style={styles.backButton} onPress={() => navigation.goBack()}>
          <Text style={styles.backButtonText}>{'← ' + t('common.back')}</Text>
        </TouchableOpacity>
        <Text style={styles.title}>{t('questionnaire.title')}</Text>
      </View>

      {tests.length === 0 ? (
        <View style={styles.emptyContainer}>
          <Text style={styles.emptyText}>{t('questionnaire.empty')}</Text>
          <Text style={styles.emptySubtext}>{t('questionnaire.emptySubtext')}</Text>
        </View>
      ) : (
        <ScrollView style={styles.content}>
          {tests.map(test => (
            <TouchableOpacity key={test.id} style={styles.testCard} onPress={() => startTest(test)}>
              <Text style={styles.testCardName}>{test.name}</Text>
              <Text style={styles.testCardDetails}>
                {t('test.questionCount', { count: test.questions.length })}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      )}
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
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  emptyText: {
    fontSize: 20,
    fontWeight: '600',
    color: '#666',
    marginBottom: 10,
  },
  emptySubtext: {
    fontSize: 16,
    color: '#999',
    textAlign: 'center',
  },
  testCard: {
    backgroundColor: '#fff',
    padding: 20,
    borderRadius: 10,
    marginBottom: 15,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  testCardName: {
    fontSize: 18,
    fontWeight: '600',
    color: '#333',
    marginBottom: 5,
  },
  testCardDetails: {
    fontSize: 14,
    color: '#666',
  },
  progressContainer: {
    backgroundColor: '#fff',
    padding: 15,
    borderBottomWidth: 1,
    borderBottomColor: '#e0e0e0',
  },
  progressBar: {
    height: 8,
    backgroundColor: '#e0e0e0',
    borderRadius: 4,
    marginBottom: 10,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    backgroundColor: '#007AFF',
    borderRadius: 4,
  },
  progressText: {
    fontSize: 14,
    color: '#666',
    textAlign: 'center',
  },
  questionContainer: {
    backgroundColor: '#fff',
    padding: 20,
    borderRadius: 10,
    marginBottom: 20,
  },
  questionText: {
    fontSize: 20,
    fontWeight: '600',
    color: '#333',
    marginBottom: 20,
  },
  textInput: {
    backgroundColor: '#f9f9f9',
    padding: 15,
    borderRadius: 8,
    fontSize: 16,
    minHeight: 100,
    textAlignVertical: 'top',
    borderWidth: 1,
    borderColor: '#e0e0e0',
  },
  yesNoContainer: {
    flexDirection: 'row',
    gap: 15,
  },
  yesNoButton: {
    flex: 1,
    padding: 15,
    borderRadius: 8,
    backgroundColor: '#f0f0f0',
    alignItems: 'center',
  },
  yesNoButtonActive: {
    backgroundColor: '#007AFF',
  },
  yesNoButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#666',
  },
  yesNoButtonTextActive: {
    color: '#fff',
  },
  optionsContainer: {
    gap: 10,
  },
  optionButton: {
    padding: 15,
    borderRadius: 8,
    backgroundColor: '#f0f0f0',
    borderWidth: 2,
    borderColor: 'transparent',
  },
  optionButtonActive: {
    backgroundColor: '#E3F2FD',
    borderColor: '#007AFF',
  },
  optionButtonText: {
    fontSize: 16,
    color: '#666',
  },
  optionButtonTextActive: {
    color: '#007AFF',
    fontWeight: '600',
  },
  footer: {
    padding: 20,
    backgroundColor: '#fff',
    borderTopWidth: 1,
    borderTopColor: '#e0e0e0',
  },
  nextButton: {
    backgroundColor: '#007AFF',
    padding: 18,
    borderRadius: 10,
    alignItems: 'center',
  },
  nextButtonText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '600',
  },
});
