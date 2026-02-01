/**
 * Tests de vérification des dépendances
 * Assure que les problèmes de modules manquants ne se reproduisent pas
 */
import fs from 'fs';
import path from 'path';

describe('Dependencies Verification', () => {
  it('should not have react-native-sqlite-storage in package.json', () => {
    const packageJsonPath = path.join(__dirname, '..', 'package.json');
    const packageJson = JSON.parse(fs.readFileSync(packageJsonPath, 'utf-8'));
    
    expect(packageJson.dependencies).not.toHaveProperty('react-native-sqlite-storage');
    expect(packageJson.devDependencies).not.toHaveProperty('react-native-sqlite-storage');
  });

  it('should not have imports of react-native-sqlite-storage in source files', () => {
    const srcDir = path.join(__dirname, '..', 'src');
    const files: string[] = [];
    
    // Recursively find all TypeScript/TSX files
    const findFiles = (dir: string) => {
      const items = fs.readdirSync(dir);
      items.forEach(item => {
        const fullPath = path.join(dir, item);
        const stat = fs.statSync(fullPath);
        if (stat.isDirectory() && !item.startsWith('.')) {
          findFiles(fullPath);
        } else if (item.endsWith('.ts') || item.endsWith('.tsx')) {
          files.push(fullPath);
        }
      });
    };
    
    findFiles(srcDir);
    
    files.forEach(file => {
      const content = fs.readFileSync(file, 'utf-8');
      expect(content).not.toContain('react-native-sqlite-storage');
      expect(content).not.toContain("import SQLite from 'react-native-sqlite-storage'");
    });
  });

  it('database.ts should use AsyncStorage, not SQLite', () => {
    const databasePath = path.join(__dirname, '..', 'src', 'services', 'database.ts');
    const content = fs.readFileSync(databasePath, 'utf-8');
    
    // Should import AsyncStorage
    expect(content).toContain("import AsyncStorage from '@react-native-async-storage/async-storage'");
    
    // Should NOT import SQLite
    expect(content).not.toContain('react-native-sqlite-storage');
    expect(content).not.toContain('SQLite.enablePromise');
    expect(content).not.toContain('SQLite.openDatabase');
  });

  it('should not have sqlite.d.ts type declaration file', () => {
    const sqliteTypesPath = path.join(__dirname, '..', 'src', 'types', 'sqlite.d.ts');
    expect(fs.existsSync(sqliteTypesPath)).toBe(false);
  });

  it('node_modules should not contain sqlite-storage folder', () => {
    const sqliteModulePath = path.join(__dirname, '..', 'node_modules', 'react-native-sqlite-storage');
    // This test will pass if the module is not installed
    expect(fs.existsSync(sqliteModulePath)).toBe(false);
  });
});
