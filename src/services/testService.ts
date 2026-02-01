import AsyncStorage from '@react-native-async-storage/async-storage';
import { Test, TestExecution } from '../types/Test';
import { logger } from '../utils/logger';

const testLogger = logger.createContext('TestService');

const TESTS_KEY = '@tests';
const EXECUTIONS_KEY = '@test_executions';

export const testService = {
  // Gestion des tests
  async getAllTests(): Promise<Test[]> {
    try {
      const data = await AsyncStorage.getItem(TESTS_KEY);
      return data ? JSON.parse(data) : [];
    } catch (error) {
      testLogger.error('Error getting tests', error);
      return [];
    }
  },

  async getTestById(id: string): Promise<Test | null> {
    try {
      const tests = await this.getAllTests();
      return tests.find(test => test.id === id) || null;
    } catch (error) {
      testLogger.error('Error getting test', error);
      return null;
    }
  },

  async createTest(test: {
    name: string;
    questions: Test['questions'];
    deckId?: string;
  }): Promise<Test> {
    try {
      const tests = await this.getAllTests();
      const now = new Date().toISOString();
      const newTest: Test = {
        id: Date.now().toString(),
        name: test.name,
        questions: test.questions,
        deckId: test.deckId ?? '',
        createdAt: now,
        updatedAt: now,
      };
      tests.push(newTest);
      await AsyncStorage.setItem(TESTS_KEY, JSON.stringify(tests));
      return newTest;
    } catch (error) {
      testLogger.error('Error creating test', error);
      throw error;
    }
  },

  async deleteTest(id: string): Promise<boolean> {
    try {
      const tests = await this.getAllTests();
      const filtered = tests.filter(test => test.id !== id);
      await AsyncStorage.setItem(TESTS_KEY, JSON.stringify(filtered));
      return true;
    } catch (error) {
      testLogger.error('Error deleting test', error);
      return false;
    }
  },

  // Gestion des exécutions de tests
  async getAllExecutions(): Promise<TestExecution[]> {
    try {
      const data = await AsyncStorage.getItem(EXECUTIONS_KEY);
      return data ? JSON.parse(data) : [];
    } catch (error) {
      testLogger.error('Error getting executions', error);
      return [];
    }
  },

  async createExecution(testId: string, testName: string): Promise<TestExecution> {
    try {
      const executions = await this.getAllExecutions();
      const newExecution: TestExecution = {
        id: Date.now().toString(),
        testId,
        testName,
        startedAt: new Date().toISOString(),
        answers: [],
      };
      executions.push(newExecution);
      await AsyncStorage.setItem(EXECUTIONS_KEY, JSON.stringify(executions));
      return newExecution;
    } catch (error) {
      testLogger.error('Error creating execution', error);
      throw error;
    }
  },

  async updateExecution(executionId: string, answers: unknown[]): Promise<boolean> {
    try {
      const executions = await this.getAllExecutions();
      const index = executions.findIndex(e => e.id === executionId);
      if (index !== -1) {
        executions[index].answers = answers;
        executions[index].completedAt = new Date().toISOString();
        await AsyncStorage.setItem(EXECUTIONS_KEY, JSON.stringify(executions));
        return true;
      }
      return false;
    } catch (error) {
      testLogger.error('Error updating execution', error);
      return false;
    }
  },

  async getExecutionsCountLast7Days(): Promise<number> {
    try {
      const executions = await this.getAllExecutions();
      const sevenDaysAgo = new Date();
      sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);

      return executions.filter(execution => {
        const startedAt = new Date(execution.startedAt);
        return startedAt >= sevenDaysAgo;
      }).length;
    } catch (error) {
      testLogger.error('Error counting executions', error);
      return 0;
    }
  },
};
