import React from 'react';
import { render, fireEvent } from '@testing-library/react-native';
import { Text, View } from 'react-native';
import { ErrorBoundary } from '../../src/components/ErrorBoundary';

// Mock the logger
jest.mock('../../src/utils/logger', () => ({
  uiLogger: {
    info: jest.fn(),
    error: jest.fn(),
    debug: jest.fn(),
    warn: jest.fn(),
  },
}));

// Component that always throws
const AlwaysThrowingComponent = () => {
  throw new Error('Always throws');
};

describe('ErrorBoundary', () => {
  // Suppress console.error for cleaner test output
  const originalError = console.error;
  beforeAll(() => {
    console.error = jest.fn();
  });
  afterAll(() => {
    console.error = originalError;
  });

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('should render children when there is no error', () => {
    const { getByText } = render(
      <ErrorBoundary>
        <Text>Child content</Text>
      </ErrorBoundary>
    );

    expect(getByText('Child content')).toBeTruthy();
  });

  it('should render error UI when child throws an error', () => {
    const { getByText } = render(
      <ErrorBoundary>
        <AlwaysThrowingComponent />
      </ErrorBoundary>
    );

    expect(getByText('Oups !')).toBeTruthy();
    expect(getByText("Une erreur inattendue s'est produite")).toBeTruthy();
    expect(getByText('Always throws')).toBeTruthy();
    expect(getByText('Réessayer')).toBeTruthy();
  });

  it('should render custom fallback when provided', () => {
    const customFallback = <Text>Custom error message</Text>;

    const { getByText } = render(
      <ErrorBoundary fallback={customFallback}>
        <AlwaysThrowingComponent />
      </ErrorBoundary>
    );

    expect(getByText('Custom error message')).toBeTruthy();
  });

  it('should log error when catching an exception', () => {
    const { uiLogger } = require('../../src/utils/logger');

    render(
      <ErrorBoundary>
        <AlwaysThrowingComponent />
      </ErrorBoundary>
    );

    expect(uiLogger.error).toHaveBeenCalledWith(
      'ErrorBoundary caught an error',
      expect.objectContaining({
        error: 'Always throws',
      })
    );
  });

  it('should reset error state when retry button is pressed', () => {
    let shouldThrow = true;

    const ConditionalThrow = () => {
      if (shouldThrow) {
        throw new Error('Conditional error');
      }
      return <Text>Recovered content</Text>;
    };

    const { getByText, rerender } = render(
      <ErrorBoundary>
        <ConditionalThrow />
      </ErrorBoundary>
    );

    // Verify error state
    expect(getByText('Oups !')).toBeTruthy();
    expect(getByText('Conditional error')).toBeTruthy();

    // Fix the error condition
    shouldThrow = false;

    // Press retry
    fireEvent.press(getByText('Réessayer'));

    // Rerender to trigger the fixed component
    rerender(
      <ErrorBoundary>
        <ConditionalThrow />
      </ErrorBoundary>
    );

    // Should show recovered content
    expect(getByText('Recovered content')).toBeTruthy();
  });

  it('should handle error with no message', () => {
    const NoMessageError = () => {
      const error = new Error();
      error.message = '';
      throw error;
    };

    const { getByText } = render(
      <ErrorBoundary>
        <NoMessageError />
      </ErrorBoundary>
    );

    expect(getByText('Oups !')).toBeTruthy();
    // Should show default message or empty string
    expect(getByText("Une erreur inattendue s'est produite")).toBeTruthy();
  });

  it('should render multiple children correctly', () => {
    const { getByText } = render(
      <ErrorBoundary>
        <View>
          <Text>First child</Text>
          <Text>Second child</Text>
        </View>
      </ErrorBoundary>
    );

    expect(getByText('First child')).toBeTruthy();
    expect(getByText('Second child')).toBeTruthy();
  });

  it('should not affect siblings when one child throws', () => {
    const { getByText } = render(
      <View>
        <ErrorBoundary>
          <AlwaysThrowingComponent />
        </ErrorBoundary>
        <Text>Sibling content</Text>
      </View>
    );

    // Error boundary shows error
    expect(getByText('Oups !')).toBeTruthy();
    // Sibling is unaffected
    expect(getByText('Sibling content')).toBeTruthy();
  });
});
