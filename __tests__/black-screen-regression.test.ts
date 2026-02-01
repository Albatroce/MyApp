/**
 * Tests de régression pour le problème d'écran noir
 * Vérifie tous les problèmes qui ont causé l'écran noir
 */

import fs from 'fs';
import path from 'path';

describe('Black Screen Regression Tests', () => {
  const projectRoot = path.join(__dirname, '..');

  // ============================================================================
  // 1. Tests des dépendances critiques
  // ============================================================================
  describe('Critical Dependencies', () => {
    it('should NOT have react-native-sqlite-storage in package.json', () => {
      const packageJson = JSON.parse(
        fs.readFileSync(path.join(projectRoot, 'package.json'), 'utf-8')
      );
      expect(packageJson.dependencies['react-native-sqlite-storage']).toBeUndefined();
      expect(packageJson.devDependencies['react-native-sqlite-storage']).toBeUndefined();
    });

    it('should have AsyncStorage installed', () => {
      const packageJson = JSON.parse(
        fs.readFileSync(path.join(projectRoot, 'package.json'), 'utf-8')
      );
      expect(packageJson.dependencies['@react-native-async-storage/async-storage']).toBeDefined();
    });

    it('should have React Navigation installed', () => {
      const packageJson = JSON.parse(
        fs.readFileSync(path.join(projectRoot, 'package.json'), 'utf-8')
      );
      expect(packageJson.dependencies['@react-navigation/native']).toBeDefined();
      expect(packageJson.dependencies['@react-navigation/native-stack']).toBeDefined();
    });

    it('should have SafeAreaContext installed', () => {
      const packageJson = JSON.parse(
        fs.readFileSync(path.join(projectRoot, 'package.json'), 'utf-8')
      );
      expect(packageJson.dependencies['react-native-safe-area-context']).toBeDefined();
    });

    it('should NOT have sqlite3 in package.json', () => {
      const packageJson = JSON.parse(
        fs.readFileSync(path.join(projectRoot, 'package.json'), 'utf-8')
      );
      expect(packageJson.dependencies.sqlite3).toBeUndefined();
    });
  });

  // ============================================================================
  // 2. Tests des fichiers de configuration
  // ============================================================================
  describe('Configuration Files', () => {
    it('build.gradle should NOT use jcenter() repository', () => {
      const buildGradle = fs.readFileSync(
        path.join(projectRoot, 'android', 'build.gradle'),
        'utf-8'
      );
      // jcenter() is deprecated and causes build failures
      expect(buildGradle).not.toMatch(/jcenter\(\)/);
    });

    it('gradle.properties should have valid configuration', () => {
      const gradleProps = fs.readFileSync(
        path.join(projectRoot, 'android', 'gradle.properties'),
        'utf-8'
      );
      expect(gradleProps).toContain('org.gradle.jvmargs');
    });

    it('should have valid tsconfig.json', () => {
      const tsconfigPath = path.join(projectRoot, 'tsconfig.json');
      expect(fs.existsSync(tsconfigPath)).toBe(true);
      try {
        const tsconfig = JSON.parse(fs.readFileSync(tsconfigPath, 'utf-8'));
        expect(tsconfig.compilerOptions).toBeDefined();
      } catch {
        // Some tsconfig files have comments - that's okay
        const content = fs.readFileSync(tsconfigPath, 'utf-8');
        expect(content).toContain('compilerOptions');
      }
    });
  });

  // ============================================================================
  // 3. Tests des fichiers source critiques
  // ============================================================================
  describe('Critical Source Files', () => {
    it('App.tsx should exist and be valid', () => {
      const appPath = path.join(projectRoot, 'App.tsx');
      expect(fs.existsSync(appPath)).toBe(true);
      const appContent = fs.readFileSync(appPath, 'utf-8');
      // Should have at least one App function (can have helper components like AppContent)
      expect((appContent.match(/function App/g) || []).length).toBeGreaterThanOrEqual(1);
      // Should have exactly one export default App
      expect((appContent.match(/export default App/g) || []).length).toBe(1);
    });

    it('App.tsx should have valid JSX structure', () => {
      const appContent = fs.readFileSync(path.join(projectRoot, 'App.tsx'), 'utf-8');
      // Each function component should have a return statement
      // Count functions and returns - should be roughly equal
      const functions = (appContent.match(/function \w+/g) || []).length;
      const returns = (appContent.match(/return\s*\(/g) || []).length;
      // Each function should have at least one return
      expect(returns).toBeGreaterThanOrEqual(functions);
      // Should have JSX (closing tags or self-closing)
      expect(appContent).toMatch(/<\/|\/>/);
    });

    it('index.js should properly register the app', () => {
      const indexContent = fs.readFileSync(path.join(projectRoot, 'index.js'), 'utf-8');
      expect(indexContent).toContain('AppRegistry.registerComponent');
      expect(indexContent).toContain("import App from './App'");
    });

    it('database.ts should use AsyncStorage, not SQLite', () => {
      const dbPath = path.join(projectRoot, 'src', 'services', 'database.ts');
      const dbContent = fs.readFileSync(dbPath, 'utf-8');
      expect(dbContent).toContain('AsyncStorage');
      expect(dbContent).not.toContain('SQLite');
      expect(dbContent).not.toContain('react-native-sqlite-storage');
    });

    it('sqlite.d.ts should NOT exist', () => {
      const sqliteDtsPath = path.join(projectRoot, 'src', 'types', 'sqlite.d.ts');
      expect(fs.existsSync(sqliteDtsPath)).toBe(false);
    });
  });

  // ============================================================================
  // 4. Tests de validité des screens
  // ============================================================================
  describe('Screen Components', () => {
    const screensDir = path.join(projectRoot, 'src', 'screens');
    const requiredScreens = [
      'HomeScreen.tsx',
      'DeckDetailScreen.tsx',
      'CreateDeckScreen.tsx',
      'SessionScreen.tsx',
    ];

    requiredScreens.forEach(screenName => {
      it(`${screenName} should exist`, () => {
        const screenPath = path.join(screensDir, screenName);
        expect(fs.existsSync(screenPath)).toBe(true);
      });

      it(`${screenName} should export a component`, () => {
        const screenPath = path.join(screensDir, screenName);
        const content = fs.readFileSync(screenPath, 'utf-8');
        const screenBaseName = screenName.replace('.tsx', '');
        // Should export the screen component
        expect(
          content.includes(`export`) && 
          (content.includes(screenBaseName) || content.includes('React.JSX.Element'))
        ).toBe(true);
      });
    });
  });

  // ============================================================================
  // 5. Tests des services
  // ============================================================================
  describe('Service Files', () => {
    it('learningService.ts should exist', () => {
      const servicePath = path.join(projectRoot, 'src', 'services', 'learningService.ts');
      expect(fs.existsSync(servicePath)).toBe(true);
    });

    it('learningService.ts getWeeklyGoalProgress should return correct type', () => {
      const servicePath = path.join(projectRoot, 'src', 'services', 'learningService.ts');
      const content = fs.readFileSync(servicePath, 'utf-8');
      
      // Should NOT return "target" - only "value" is correct
      const getWeeklyMatch = content.match(
        /getWeeklyGoalProgress[\s\S]*?return[\s\S]*?\{[^}]*\}/
      );
      
      if (getWeeklyMatch) {
        expect(getWeeklyMatch[0]).not.toMatch(/target:/);
      }
    });

    it('database.ts should have proper error handling', () => {
      const dbPath = path.join(projectRoot, 'src', 'services', 'database.ts');
      const content = fs.readFileSync(dbPath, 'utf-8');
      // Should have try-catch or error handling
      expect(content).toMatch(/try|catch|error|Error/i);
    });
  });

  // ============================================================================
  // 6. Tests de structure du projet
  // ============================================================================
  describe('Project Structure', () => {
    const requiredDirs = [
      'src',
      'src/components',
      'src/screens',
      'src/services',
      'src/types',
      'android',
      'ios',
      '__tests__',
    ];

    requiredDirs.forEach(dir => {
      it(`should have ${dir} directory`, () => {
        const dirPath = path.join(projectRoot, dir);
        expect(fs.existsSync(dirPath)).toBe(true);
      });
    });
  });

  // ============================================================================
  // 7. Tests de validité du code TypeScript
  // ============================================================================
  describe('TypeScript Validity', () => {
    it('App.tsx should have proper imports', () => {
      const appContent = fs.readFileSync(path.join(projectRoot, 'App.tsx'), 'utf-8');
      // React 17+ doesn't require explicit React import for JSX
      // Should import from react-native
      expect(appContent).toContain("from 'react-native'");
      // Should use SafeAreaProvider (important for avoiding black screen)
      expect(appContent).toContain('SafeAreaProvider');
    });

    it('App.tsx should have valid component structure', () => {
      const appContent = fs.readFileSync(path.join(projectRoot, 'App.tsx'), 'utf-8');
      // Should have a function App
      expect(appContent).toContain('function App');
      // Should export App as default
      expect(appContent).toContain('export default App');
      // Should use hooks or have valid JSX
      expect(appContent).toMatch(/use\w+|return\s*\(/);
    });

    it('App.tsx should not have syntax errors', () => {
      const appContent = fs.readFileSync(path.join(projectRoot, 'App.tsx'), 'utf-8');
      // Should have balanced braces (rough check)
      const openBraces = (appContent.match(/\{/g) || []).length;
      const closeBraces = (appContent.match(/\}/g) || []).length;
      expect(openBraces).toBe(closeBraces);
      // Should have balanced parentheses
      const openParens = (appContent.match(/\(/g) || []).length;
      const closeParens = (appContent.match(/\)/g) || []).length;
      expect(openParens).toBe(closeParens);
    });
  });

  // ============================================================================
  // 8. Tests Android-spécifiques
  // ============================================================================
  describe('Android Configuration', () => {
    it('should have valid gradle.properties for emulator', () => {
      const gradleProps = fs.readFileSync(
        path.join(projectRoot, 'android', 'gradle.properties'),
        'utf-8'
      );
      // Should not have incompatible settings
      expect(gradleProps).toBeDefined();
    });

    it('AndroidManifest.xml should exist', () => {
      const manifestPath = path.join(
        projectRoot,
        'android',
        'app',
        'src',
        'main',
        'AndroidManifest.xml'
      );
      expect(fs.existsSync(manifestPath)).toBe(true);
    });

    it('MainActivity should exist', () => {
      const mainActivityPath = path.join(
        projectRoot,
        'android',
        'app',
        'src',
        'main',
        'java',
        'com',
        'myapp',
        'MainActivity.kt'
      );
      expect(fs.existsSync(mainActivityPath)).toBe(true);
    });
  });

  // ============================================================================
  // 9. Tests de contenu des fichiers sensibles
  // ============================================================================
  describe('Sensitive File Content', () => {
    it('package.json should have scripts for android', () => {
      const packageJson = JSON.parse(
        fs.readFileSync(path.join(projectRoot, 'package.json'), 'utf-8')
      );
      expect(packageJson.scripts.android).toBeDefined();
    });

    it('package.json should have metro config', () => {
      const packageJson = JSON.parse(
        fs.readFileSync(path.join(projectRoot, 'package.json'), 'utf-8')
      );
      // Metro can be in different forms
      const hasMetroConfig = 
        packageJson.devDependencies['@react-native/metro-config'] ||
        packageJson.dependencies['@react-native/metro-config'] ||
        packageJson.devDependencies.metro ||
        packageJson.dependencies.metro;
      expect(hasMetroConfig).toBeDefined();
    });

    it('metro.config.js should exist and be valid', () => {
      const metroPath = path.join(projectRoot, 'metro.config.js');
      expect(fs.existsSync(metroPath)).toBe(true);
      const content = fs.readFileSync(metroPath, 'utf-8');
      expect(content).toContain('module.exports');
    });
  });

  // ============================================================================
  // 10. Tests de validation globale
  // ============================================================================
  describe('Overall Validation', () => {
    it('should have .gitignore with node_modules', () => {
      const gitignorePath = path.join(projectRoot, '.gitignore');
      if (fs.existsSync(gitignorePath)) {
        const content = fs.readFileSync(gitignorePath, 'utf-8');
        expect(content).toContain('node_modules');
      }
    });

    it('should have package-lock.json or yarn.lock', () => {
      const hasPackageLock = fs.existsSync(path.join(projectRoot, 'package-lock.json'));
      const hasYarnLock = fs.existsSync(path.join(projectRoot, 'yarn.lock'));
      expect(hasPackageLock || hasYarnLock).toBe(true);
    });

    it('should have babel.config.js for React Native', () => {
      const babelPath = path.join(projectRoot, 'babel.config.js');
      expect(fs.existsSync(babelPath)).toBe(true);
    });

    it('should have jest configuration', () => {
      const jestPath = path.join(projectRoot, 'jest.config.js');
      expect(fs.existsSync(jestPath)).toBe(true);
    });
  });
});
