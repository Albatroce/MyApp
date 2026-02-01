/**
 * Tests for Test Service
 */

import AsyncStorage from '@react-native-async-storage/async-storage';
import { testService } from './testService';

// Mock AsyncStorage
jest.mock('@react-native-async-storage/async-storage');

const mockAsyncStorage = AsyncStorage as jest.Mocked<typeof AsyncStorage>;

describe('testService', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('getAllTests', () => {
    it('should return empty array when no tests exist', async () => {
      mockAsyncStorage.getItem.mockResolvedValue(null);

      const result = await testService.getAllTests();

      expect(result).toEqual([]);
      expect(mockAsyncStorage.getItem).toHaveBeenCalledWith('@tests');
    });

    it('should return parsed tests from storage', async () => {
      const mockTests = [
        { id: '1', name: 'Test 1', createdAt: '2024-01-01' },
        { id: '2', name: 'Test 2', createdAt: '2024-01-02' },
      ];
      mockAsyncStorage.getItem.mockResolvedValue(JSON.stringify(mockTests));

      const result = await testService.getAllTests();

      expect(result).toEqual(mockTests);
    });

    it('should return empty array on error', async () => {
      mockAsyncStorage.getItem.mockRejectedValue(new Error('Storage error'));

      const result = await testService.getAllTests();

      expect(result).toEqual([]);
    });
  });

  describe('getTestById', () => {
    it('should return test when found', async () => {
      const mockTests = [
        { id: '1', name: 'Test 1', createdAt: '2024-01-01' },
        { id: '2', name: 'Test 2', createdAt: '2024-01-02' },
      ];
      mockAsyncStorage.getItem.mockResolvedValue(JSON.stringify(mockTests));

      const result = await testService.getTestById('1');

      expect(result).toEqual(mockTests[0]);
    });

    it('should return null when test not found', async () => {
      const mockTests = [{ id: '1', name: 'Test 1', createdAt: '2024-01-01' }];
      mockAsyncStorage.getItem.mockResolvedValue(JSON.stringify(mockTests));

      const result = await testService.getTestById('999');

      expect(result).toBeNull();
    });

    it('should return null on error', async () => {
      mockAsyncStorage.getItem.mockRejectedValue(new Error('Storage error'));

      const result = await testService.getTestById('1');

      expect(result).toBeNull();
    });
  });

  describe('createTest', () => {
    it('should create a new test with generated id and timestamp', async () => {
      mockAsyncStorage.getItem.mockResolvedValue(JSON.stringify([]));
      mockAsyncStorage.setItem.mockResolvedValue(undefined);

      const testData = {
        name: 'New Test',
        questions: [
          {
            id: '1',
            testId: '',
            question: 'Question 1',
            type: 'single-choice' as const,
            options: ['A', 'B'],
            correctAnswer: 0,
          },
        ],
      };

      const result = await testService.createTest(testData);

      expect(result).toMatchObject({
        name: 'New Test',
      });
      expect(result.questions).toHaveLength(1);
      expect(result.id).toBeDefined();
      expect(result.createdAt).toBeDefined();
      expect(mockAsyncStorage.setItem).toHaveBeenCalledWith(
        '@tests',
        expect.stringContaining('New Test')
      );
    });

    it('should add test to existing tests', async () => {
      const existingTests = [{ id: '1', name: 'Existing', createdAt: '2024-01-01' }];
      mockAsyncStorage.getItem.mockResolvedValue(JSON.stringify(existingTests));
      mockAsyncStorage.setItem.mockResolvedValue(undefined);

      await testService.createTest({ name: 'New Test', questions: [] });

      expect(mockAsyncStorage.setItem).toHaveBeenCalled();
      const savedData = JSON.parse(mockAsyncStorage.setItem.mock.calls[0][1]);
      expect(savedData).toHaveLength(2);
    });

    it('should throw error on storage failure', async () => {
      mockAsyncStorage.getItem.mockResolvedValue(JSON.stringify([]));
      mockAsyncStorage.setItem.mockRejectedValue(new Error('Storage full'));

      await expect(testService.createTest({ name: 'Test', questions: [] })).rejects.toThrow(
        'Storage full'
      );
    });
  });

  describe('deleteTest', () => {
    it('should delete test by id', async () => {
      const mockTests = [
        { id: '1', name: 'Test 1', createdAt: '2024-01-01' },
        { id: '2', name: 'Test 2', createdAt: '2024-01-02' },
      ];
      mockAsyncStorage.getItem.mockResolvedValue(JSON.stringify(mockTests));
      mockAsyncStorage.setItem.mockResolvedValue(undefined);

      const result = await testService.deleteTest('1');

      expect(result).toBe(true);
      const savedData = JSON.parse(mockAsyncStorage.setItem.mock.calls[0][1]);
      expect(savedData).toHaveLength(1);
      expect(savedData[0].id).toBe('2');
    });

    it('should return true even if test not found', async () => {
      mockAsyncStorage.getItem.mockResolvedValue(JSON.stringify([]));
      mockAsyncStorage.setItem.mockResolvedValue(undefined);

      const result = await testService.deleteTest('999');

      expect(result).toBe(true);
    });

    it('should return false on error', async () => {
      // getAllTests catches errors and returns [], so we need setItem to fail
      mockAsyncStorage.getItem.mockResolvedValue(JSON.stringify([]));
      mockAsyncStorage.setItem.mockRejectedValue(new Error('Storage error'));

      const result = await testService.deleteTest('1');

      expect(result).toBe(false);
    });
  });

  describe('getAllExecutions', () => {
    it('should return empty array when no executions exist', async () => {
      mockAsyncStorage.getItem.mockResolvedValue(null);

      const result = await testService.getAllExecutions();

      expect(result).toEqual([]);
      expect(mockAsyncStorage.getItem).toHaveBeenCalledWith('@test_executions');
    });

    it('should return parsed executions from storage', async () => {
      const mockExecutions = [
        { id: '1', testId: 'test1', testName: 'Test', startedAt: '2024-01-01' },
      ];
      mockAsyncStorage.getItem.mockResolvedValue(JSON.stringify(mockExecutions));

      const result = await testService.getAllExecutions();

      expect(result).toEqual(mockExecutions);
    });

    it('should return empty array on error', async () => {
      mockAsyncStorage.getItem.mockRejectedValue(new Error('Storage error'));

      const result = await testService.getAllExecutions();

      expect(result).toEqual([]);
    });
  });

  describe('createExecution', () => {
    it('should create a new execution', async () => {
      mockAsyncStorage.getItem.mockResolvedValue(JSON.stringify([]));
      mockAsyncStorage.setItem.mockResolvedValue(undefined);

      const result = await testService.createExecution('test1', 'My Test');

      expect(result).toMatchObject({
        testId: 'test1',
        testName: 'My Test',
        answers: [],
      });
      expect(result.id).toBeDefined();
      expect(result.startedAt).toBeDefined();
    });

    it('should add execution to existing executions', async () => {
      const existing = [{ id: '1', testId: 't1', testName: 'T1', startedAt: '2024-01-01' }];
      mockAsyncStorage.getItem.mockResolvedValue(JSON.stringify(existing));
      mockAsyncStorage.setItem.mockResolvedValue(undefined);

      await testService.createExecution('test2', 'Test 2');

      const savedData = JSON.parse(mockAsyncStorage.setItem.mock.calls[0][1]);
      expect(savedData).toHaveLength(2);
    });

    it('should throw error on storage failure', async () => {
      mockAsyncStorage.getItem.mockResolvedValue(JSON.stringify([]));
      mockAsyncStorage.setItem.mockRejectedValue(new Error('Storage full'));

      await expect(testService.createExecution('test1', 'Test')).rejects.toThrow('Storage full');
    });
  });

  describe('updateExecution', () => {
    it('should update execution answers and set completedAt', async () => {
      const executions = [
        { id: '1', testId: 't1', testName: 'T1', startedAt: '2024-01-01', answers: [] },
      ];
      mockAsyncStorage.getItem.mockResolvedValue(JSON.stringify(executions));
      mockAsyncStorage.setItem.mockResolvedValue(undefined);

      const answers = [{ questionId: 'q1', answer: 'A' }];
      const result = await testService.updateExecution('1', answers);

      expect(result).toBe(true);
      const savedData = JSON.parse(mockAsyncStorage.setItem.mock.calls[0][1]);
      expect(savedData[0].answers).toEqual(answers);
      expect(savedData[0].completedAt).toBeDefined();
    });

    it('should return false if execution not found', async () => {
      mockAsyncStorage.getItem.mockResolvedValue(JSON.stringify([]));

      const result = await testService.updateExecution('999', []);

      expect(result).toBe(false);
    });

    it('should return false on error', async () => {
      mockAsyncStorage.getItem.mockRejectedValue(new Error('Storage error'));

      const result = await testService.updateExecution('1', []);

      expect(result).toBe(false);
    });
  });

  describe('getExecutionsCountLast7Days', () => {
    it('should return count of executions in last 7 days', async () => {
      const now = new Date();
      const threeDaysAgo = new Date(now);
      threeDaysAgo.setDate(now.getDate() - 3);
      const tenDaysAgo = new Date(now);
      tenDaysAgo.setDate(now.getDate() - 10);

      const executions = [
        { id: '1', startedAt: now.toISOString() },
        { id: '2', startedAt: threeDaysAgo.toISOString() },
        { id: '3', startedAt: tenDaysAgo.toISOString() }, // Should not count
      ];
      mockAsyncStorage.getItem.mockResolvedValue(JSON.stringify(executions));

      const result = await testService.getExecutionsCountLast7Days();

      expect(result).toBe(2);
    });

    it('should return 0 when no executions', async () => {
      mockAsyncStorage.getItem.mockResolvedValue(JSON.stringify([]));

      const result = await testService.getExecutionsCountLast7Days();

      expect(result).toBe(0);
    });

    it('should return 0 on error', async () => {
      mockAsyncStorage.getItem.mockRejectedValue(new Error('Storage error'));

      const result = await testService.getExecutionsCountLast7Days();

      expect(result).toBe(0);
    });
  });
});
