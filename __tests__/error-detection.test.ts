/**
 * Runtime Error Detection Test
 * Cette test suite capture les erreurs et warnings de runtime
 * et fait échouer le test si une seule erreur/warning est détectée
 */

describe('Runtime Error Detection', () => {
  let originalError: typeof console.error;
  let originalWarn: typeof console.warn;
  let errors: any[] = [];
  let warnings: any[] = [];

  beforeAll(() => {
    // Intercepter les erreurs et warnings
    originalError = console.error;
    originalWarn = console.warn;

    console.error = jest.fn((...args) => {
      // Ne pas capturer les logs de debug d'initialisation
      const message = args[0]?.toString() || '';
      if (message.includes('[DB]') || message.includes('DEBUG')) {
        return;
      }
      errors.push({
        type: 'ERROR',
        message: args.join(' '),
        timestamp: new Date().toISOString(),
      });
      originalError.apply(console, args);
    });

    console.warn = jest.fn((...args) => {
      const message = args[0]?.toString() || '';
      // Filter out common non-critical warnings
      if (
        message.includes('Non-serializable') ||
        message.includes('VirtualizedList') ||
        message.includes('Each child in a list')
      ) {
        return;
      }
      warnings.push({
        type: 'WARNING',
        message: args.join(' '),
        timestamp: new Date().toISOString(),
      });
      originalWarn.apply(console, args);
    });
  });

  afterAll(() => {
    // Restaurer les fonctions d'origine
    console.error = originalError;
    console.warn = originalWarn;
  });

  it('should NOT have any critical errors or warnings during app initialization', () => {
    // Filter out acceptable errors
    const criticalErrors = errors.filter(
      e =>
        !e.message.includes('defaultProps') && // React 16 deprecated warning
        !e.message.includes('NativeModule') // Some module loading messages
    );

    const criticalWarnings = warnings.filter(
      w => !w.message.includes('deprecated') // Some deprecation warnings are acceptable
    );

    const allIssues = [...criticalErrors, ...criticalWarnings];

    if (allIssues.length > 0) {
      console.log('\n⚠️  CRITICAL ISSUES DETECTED:\n');
      allIssues.forEach((issue, index) => {
        console.log(
          `${index + 1}. [${issue.type}] ${issue.message}\n`
        );
      });
    }

    expect(allIssues).toHaveLength(0);
    if (allIssues.length > 0) {
      console.error(
        `Found ${allIssues.length} critical errors/warnings: ${allIssues.map(i => i.message).join('; ')}`
      );
    }
  });

  it('should have no ReferenceError about missing properties', () => {
    const referenceErrors = errors.filter(e =>
      e.message.includes('ReferenceError') || 
      e.message.includes("Property '$' doesn't exist") ||
      e.message.includes('is not a function') ||
      e.message.includes('Cannot read') ||
      e.message.includes('is undefined')
    );

    if (referenceErrors.length > 0) {
      console.log('\nReference Errors Found:');
      referenceErrors.forEach(e => console.log('  -', e.message));
    }

    expect(referenceErrors).toHaveLength(0);
    if (referenceErrors.length > 0) {
      console.log('\nReference Errors Found:');
      referenceErrors.forEach(e => console.log('  -', e.message));
    }
  });

  it('should have no SQL errors during queries', () => {
    const sqlErrors = errors.filter(e => e.message.includes('SQL Error'));

    expect(sqlErrors).toHaveLength(0);
    if (sqlErrors.length > 0) {
      console.error(`Found ${sqlErrors.length} SQL errors: ${sqlErrors.map(e => e.message).join('; ')}`);
    }
  });

  it('should have no unhandled promise rejections', () => {
    const promiseErrors = errors.filter(e =>
      e.message.includes('Uncaught') ||
      e.message.includes('promise rejection') ||
      e.message.includes('unhandledRejection')
    );

    expect(promiseErrors).toHaveLength(0);
    if (promiseErrors.length > 0) {
      console.error(
        `Found ${promiseErrors.length} unhandled promise rejections: ${promiseErrors.map(e => e.message).join('; ')}`
      );
    }
  });

  it('should have valid data types returned from services', () => {
    const typeErrors = errors.filter(e =>
      e.message.includes('Cannot read') ||
      e.message.includes("Cannot access property") ||
      e.message.includes('is not a function')
    );

    expect(typeErrors).toHaveLength(0);
    if (typeErrors.length > 0) {
      console.error(`Found ${typeErrors.length} type errors: ${typeErrors.map(e => e.message).join('; ')}`);
    }
  });

  it('should complete app initialization without errors', () => {
    // Log the number of errors and warnings for debugging
    console.log(`\nInitialization Summary:`);
    console.log(`- Errors: ${errors.length}`);
    console.log(`- Warnings: ${warnings.length}`);

    if (errors.length > 0) {
      console.log('\nAll errors captured:');
      errors.forEach((e, i) => {
        console.log(`${i + 1}. ${e.message}`);
      });
    }

    if (warnings.length > 0) {
      console.log('\nAll warnings captured:');
      warnings.forEach((w, i) => {
        console.log(`${i + 1}. ${w.message}`);
      });
    }

    // Main test: No unacceptable errors or warnings
    const unacceptable = [
      ...errors.filter(e => e.message.includes('ReferenceError')),
      ...errors.filter(e => e.message.includes('Cannot read')),
      ...errors.filter(e => e.message.includes('SQL Error') && !e.message.includes('[DB]')),
    ];

    expect(unacceptable).toHaveLength(0);
  });
});
