/**
 * Test Patterns - Examples of Good Testing Practices
 *
 * This file demonstrates the testing standards for MyApp.
 * Use these patterns when writing new tests.
 *
 * @example Copy patterns from here when creating new tests
 */

// ============================================================================
// SECTION 1: TEST STRUCTURE (AAA Pattern)
// ============================================================================

describe('ExampleService', () => {
  // Group related tests in describe blocks
  describe('methodName', () => {
    // Use descriptive test names that explain the expected behavior
    it('should return expected result when given valid input', () => {
      // ARRANGE - Set up test data and dependencies
      const input = { value: 10 };
      const expectedOutput = 20;

      // ACT - Execute the code being tested
      const result = doubleValue(input.value);

      // ASSERT - Verify the result
      expect(result).toBe(expectedOutput);
    });

    it('should throw error when input is invalid', () => {
      // ARRANGE
      const invalidInput = null;

      // ACT & ASSERT - For error testing
      expect(() => doubleValue(invalidInput as any)).toThrow('Invalid input');
    });
  });
});

// ============================================================================
// SECTION 2: MOCK EXAMPLES
// ============================================================================

describe('ServiceWithDependencies', () => {
  // Reset mocks before each test
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('fetchUserData', () => {
    it('should return user data from API', async () => {
      // ARRANGE - Mock the dependency
      const mockApiResponse = {
        id: '123',
        name: 'John Doe',
        email: 'john@example.com',
      };

      // Mock the API call
      jest.spyOn(global, 'fetch').mockResolvedValueOnce({
        ok: true,
        json: async () => mockApiResponse,
      } as Response);

      // ACT
      const result = await fetchUserData('123');

      // ASSERT
      expect(result).toEqual(mockApiResponse);
      expect(fetch).toHaveBeenCalledWith('/api/users/123');
      expect(fetch).toHaveBeenCalledTimes(1);
    });

    it('should handle API errors gracefully', async () => {
      // ARRANGE
      jest.spyOn(global, 'fetch').mockRejectedValueOnce(new Error('Network error'));

      // ACT & ASSERT
      await expect(fetchUserData('123')).rejects.toThrow('Network error');
    });
  });
});

// ============================================================================
// SECTION 3: TESTING ASYNC CODE
// ============================================================================

describe('AsyncOperations', () => {
  describe('loadData', () => {
    it('should resolve with data after async operation', async () => {
      // ARRANGE
      const expectedData = [1, 2, 3];

      // ACT - Use await for async operations
      const result = await loadDataAsync();

      // ASSERT
      expect(result).toEqual(expectedData);
      expect(result).toHaveLength(3);
    });

    it('should handle timeout correctly', async () => {
      // ARRANGE
      jest.useFakeTimers();

      // ACT
      const promise = loadDataWithTimeout(1000);

      // Fast-forward time
      jest.advanceTimersByTime(1000);

      // ASSERT
      await expect(promise).resolves.toBeDefined();

      // Cleanup
      jest.useRealTimers();
    });
  });
});

// ============================================================================
// SECTION 4: TESTING EDGE CASES
// ============================================================================

describe('EdgeCases', () => {
  describe('calculateDiscount', () => {
    // Test boundary values
    it('should return 0% discount for amount below threshold', () => {
      expect(calculateDiscount(49)).toBe(0);
    });

    it('should return 10% discount for amount at threshold', () => {
      expect(calculateDiscount(50)).toBe(5); // 10% of 50
    });

    it('should return 10% discount for amount above threshold', () => {
      expect(calculateDiscount(100)).toBe(10); // 10% of 100
    });

    // Test edge cases
    it('should handle zero amount', () => {
      expect(calculateDiscount(0)).toBe(0);
    });

    it('should handle negative amount', () => {
      expect(() => calculateDiscount(-10)).toThrow('Amount cannot be negative');
    });

    it('should handle very large amounts', () => {
      expect(calculateDiscount(1000000)).toBe(100000);
    });

    // Test with decimals
    it('should round discount to 2 decimal places', () => {
      expect(calculateDiscount(55.55)).toBe(5.56);
    });
  });
});

// ============================================================================
// SECTION 5: TESTING WITH TEST DATA BUILDERS
// ============================================================================

// Test data builder pattern
const createTestUser = (overrides: Partial<User> = {}): User => ({
  id: 'test-user-id',
  name: 'Test User',
  email: 'test@example.com',
  createdAt: new Date('2024-01-01'),
  ...overrides,
});

const createTestCard = (overrides: Partial<Card> = {}): Card => ({
  id: 'test-card-id',
  question: 'What is 2 + 2?',
  answer: '4',
  deckId: 'test-deck-id',
  difficulty: 0.3,
  interval: 1,
  repetitions: 0,
  easeFactor: 2.5,
  nextReviewDate: new Date(),
  ...overrides,
});

describe('UserService', () => {
  describe('updateUser', () => {
    it('should update user name', async () => {
      // ARRANGE - Use builder for clean test data
      const user = createTestUser({ name: 'Original Name' });
      const updatedName = 'New Name';

      // ACT
      const result = await updateUser(user.id, { name: updatedName });

      // ASSERT
      expect(result.name).toBe(updatedName);
      expect(result.id).toBe(user.id); // Other fields unchanged
    });
  });
});

// ============================================================================
// SECTION 6: SNAPSHOT TESTING (Use Sparingly)
// ============================================================================

describe('ComponentRendering', () => {
  it('should match snapshot for default props', () => {
    const component = renderComponent({ title: 'Test' });

    // Use snapshots for complex output that's hard to assert
    expect(component).toMatchSnapshot();
  });

  // Prefer explicit assertions over snapshots when possible
  it('should render title correctly', () => {
    const component = renderComponent({ title: 'Hello World' });

    // Explicit assertion is better than snapshot
    expect(component.title).toBe('Hello World');
    expect(component.hasTitle).toBe(true);
  });
});

// ============================================================================
// SECTION 7: PARAMETERIZED TESTS
// ============================================================================

describe('Validation', () => {
  describe('isValidEmail', () => {
    // Test multiple cases with test.each
    const validEmails = [
      'test@example.com',
      'user.name@domain.org',
      'user+tag@example.co.uk',
    ];

    const invalidEmails = [
      'invalid-email',
      '@nodomain.com',
      'no@domain',
      '',
      null,
    ];

    test.each(validEmails)('should return true for valid email: %s', email => {
      expect(isValidEmail(email)).toBe(true);
    });

    test.each(invalidEmails)('should return false for invalid email: %s', email => {
      expect(isValidEmail(email as string)).toBe(false);
    });
  });

  describe('calculateGrade', () => {
    // Table-driven tests
    const testCases = [
      { score: 95, expected: 'A' },
      { score: 85, expected: 'B' },
      { score: 75, expected: 'C' },
      { score: 65, expected: 'D' },
      { score: 55, expected: 'F' },
    ];

    test.each(testCases)(
      'should return grade $expected for score $score',
      ({ score, expected }) => {
        expect(calculateGrade(score)).toBe(expected);
      }
    );
  });
});

// ============================================================================
// SECTION 8: TESTING REACT COMPONENTS
// ============================================================================

import React from 'react';
import { render, fireEvent, waitFor } from '@testing-library/react-native';

describe('Button Component', () => {
  it('should render with correct text', () => {
    const { getByText } = render(<Button title="Click me" onPress={() => {}} />);

    expect(getByText('Click me')).toBeTruthy();
  });

  it('should call onPress when pressed', () => {
    const mockOnPress = jest.fn();
    const { getByText } = render(<Button title="Click me" onPress={mockOnPress} />);

    fireEvent.press(getByText('Click me'));

    expect(mockOnPress).toHaveBeenCalledTimes(1);
  });

  it('should be disabled when disabled prop is true', () => {
    const mockOnPress = jest.fn();
    const { getByText } = render(
      <Button title="Click me" onPress={mockOnPress} disabled />
    );

    fireEvent.press(getByText('Click me'));

    expect(mockOnPress).not.toHaveBeenCalled();
  });

  it('should show loading indicator when loading', () => {
    const { getByTestId, queryByText } = render(
      <Button title="Click me" onPress={() => {}} loading />
    );

    expect(getByTestId('loading-indicator')).toBeTruthy();
    expect(queryByText('Click me')).toBeNull();
  });
});

// ============================================================================
// SECTION 9: TESTING HOOKS
// ============================================================================

import { renderHook, act } from '@testing-library/react-native';

describe('useCounter Hook', () => {
  it('should initialize with default value', () => {
    const { result } = renderHook(() => useCounter());

    expect(result.current.count).toBe(0);
  });

  it('should initialize with custom value', () => {
    const { result } = renderHook(() => useCounter(10));

    expect(result.current.count).toBe(10);
  });

  it('should increment counter', () => {
    const { result } = renderHook(() => useCounter());

    act(() => {
      result.current.increment();
    });

    expect(result.current.count).toBe(1);
  });

  it('should decrement counter', () => {
    const { result } = renderHook(() => useCounter(5));

    act(() => {
      result.current.decrement();
    });

    expect(result.current.count).toBe(4);
  });
});

// ============================================================================
// SECTION 10: ANTI-PATTERNS TO AVOID
// ============================================================================

/*
❌ DON'T: Empty tests
it('should work', () => {});

❌ DON'T: Trivial assertions
it('should be true', () => {
  expect(true).toBe(true);
});

❌ DON'T: No assertions
it('should do something', () => {
  const result = doSomething();
  // No expect!
});

❌ DON'T: Testing implementation details
it('should call private method', () => {
  expect(service._privateMethod).toHaveBeenCalled();
});

❌ DON'T: Too many assertions (test one thing)
it('should validate user', () => {
  expect(user.name).toBe('John');
  expect(user.email).toBe('john@example.com');
  expect(user.age).toBe(30);
  expect(user.address).toBeDefined();
  expect(user.phone).toMatch(/\d+/);
  // ... 20 more assertions
});

❌ DON'T: Magic numbers/strings without explanation
it('should return 42', () => {
  expect(calculate()).toBe(42);
});

✅ DO: Use constants with meaningful names
const EXPECTED_DISCOUNT_RATE = 42;
it('should return expected discount rate', () => {
  expect(calculate()).toBe(EXPECTED_DISCOUNT_RATE);
});
*/

// ============================================================================
// HELPER TYPES (for this example file)
// ============================================================================

interface User {
  id: string;
  name: string;
  email: string;
  createdAt: Date;
}

interface Card {
  id: string;
  question: string;
  answer: string;
  deckId: string;
  difficulty: number;
  interval: number;
  repetitions: number;
  easeFactor: number;
  nextReviewDate: Date;
}

// Mock functions (for example purposes)
const doubleValue = (n: number) => n * 2;
const fetchUserData = async (id: string) => ({ id, name: 'Test' });
const loadDataAsync = async () => [1, 2, 3];
const loadDataWithTimeout = async (ms: number) => new Promise(r => setTimeout(r, ms));
const calculateDiscount = (amount: number) => (amount >= 50 ? amount * 0.1 : 0);
const updateUser = async (id: string, data: Partial<User>) => ({ id, ...data });
const renderComponent = (props: { title: string }) => ({ title: props.title, hasTitle: true });
const isValidEmail = (email: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email || '');
const calculateGrade = (score: number) =>
  score >= 90 ? 'A' : score >= 80 ? 'B' : score >= 70 ? 'C' : score >= 60 ? 'D' : 'F';
const Button = (_props: any) => null;
const useCounter = (initial = 0) => ({
  count: initial,
  increment: () => {},
  decrement: () => {},
});
