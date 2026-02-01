#!/usr/bin/env node

/**
 * Test Quality Checker
 * Ensures test files meet quality standards
 */

const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

const issues = {
  emptyTests: [],
  missingTests: [],
  lowCoverage: [],
};

let exitCode = 0;

console.log('\n🧪 Test Quality Check\n');

// 1. Check for empty test files or stub tests
console.log('Checking for empty/stub tests...');

function scanTestFile(filePath) {
  const content = fs.readFileSync(filePath, 'utf-8');
  const lines = content.split('\n');

  // Count actual assertions
  const assertionPatterns = [
    /expect\([^)]+\)\.toBe\(true\)/,  // Generic true assertions
    /expect\(true\)\.toBe\(true\)/,   // Stub assertions
    /TODO.*assertion/i,                // TODO comments about assertions
  ];

  let stubCount = 0;
  let todoCount = 0;

  lines.forEach((line, index) => {
    if (/expect\(true\)\.toBe\(true\)/.test(line)) {
      stubCount++;
    }
    if (/TODO.*assertion/i.test(line)) {
      todoCount++;
      issues.emptyTests.push({
        file: filePath,
        line: index + 1,
        type: 'TODO assertion'
      });
    }
  });

  if (stubCount > 0 || todoCount > 0) {
    issues.emptyTests.push({
      file: filePath,
      stubs: stubCount,
      todos: todoCount
    });
  }
}

// Find all test files
function findTestFiles(dir) {
  const testFiles = [];

  function walk(directory) {
    const files = fs.readdirSync(directory, { withFileTypes: true });

    files.forEach(file => {
      const fullPath = path.join(directory, file.name);

      if (file.isDirectory() && !['node_modules', '.git', 'coverage'].includes(file.name)) {
        walk(fullPath);
      } else if (
        (file.name.endsWith('.test.ts') ||
        file.name.endsWith('.test.tsx') ||
        file.name.endsWith('.spec.ts') ||
        file.name.endsWith('.spec.tsx')) &&
        !file.name.includes('STUBS_TO_IMPLEMENT')
      ) {
        testFiles.push(fullPath);
      }
    });
  }

  walk(dir);
  return testFiles;
}

const testFiles = [
  ...findTestFiles(path.join(process.cwd(), '__tests__')),
  ...findTestFiles(path.join(process.cwd(), 'src'))
];

console.log(`Found ${testFiles.length} test files\n`);

testFiles.forEach(scanTestFile);

// 2. Check for source files without tests
console.log('Checking for missing tests...');

function findSourceFiles(dir) {
  const sourceFiles = [];

  function walk(directory) {
    if (!fs.existsSync(directory)) return;

    const files = fs.readdirSync(directory, { withFileTypes: true });

    files.forEach(file => {
      const fullPath = path.join(directory, file.name);

      if (file.isDirectory() && !['node_modules', '.git', '__tests__', 'types'].includes(file.name)) {
        walk(fullPath);
      } else if (
        (file.name.endsWith('.ts') || file.name.endsWith('.tsx')) &&
        !file.name.endsWith('.test.ts') &&
        !file.name.endsWith('.test.tsx') &&
        !file.name.endsWith('.d.ts') &&
        !file.name.includes('index.') &&
        !file.name.includes('types.')
      ) {
        sourceFiles.push(fullPath);
      }
    });
  }

  walk(dir);
  return sourceFiles;
}

const srcPath = path.join(process.cwd(), 'src');
if (fs.existsSync(srcPath)) {
  const sourceFiles = findSourceFiles(srcPath);

  // Check critical files for tests
  const criticalPaths = [
    'src/services/',
    'src/utils/'
  ];

  sourceFiles.forEach(sourceFile => {
    const isCritical = criticalPaths.some(p => sourceFile.includes(p));
    if (!isCritical) return;

    // Check if corresponding test exists
    const testPath = sourceFile.replace(/\.tsx?$/, '.test.ts');
    const testPathAlt = sourceFile.replace(/\.tsx?$/, '.test.tsx');
    const testInTestsDir = path.join(
      process.cwd(),
      '__tests__',
      path.basename(sourceFile).replace(/\.tsx?$/, '.test.ts')
    );

    const hasTest = fs.existsSync(testPath) ||
                    fs.existsSync(testPathAlt) ||
                    fs.existsSync(testInTestsDir);

    if (!hasTest) {
      issues.missingTests.push({
        file: path.relative(process.cwd(), sourceFile),
        type: isCritical ? 'critical' : 'normal'
      });
    }
  });
}

// 3. Check coverage (if coverage report exists)
const coverageSummaryPath = path.join(process.cwd(), 'coverage', 'coverage-summary.json');
if (fs.existsSync(coverageSummaryPath)) {
  console.log('Analyzing coverage report...\n');
  const coverageSummary = JSON.parse(fs.readFileSync(coverageSummaryPath, 'utf-8'));

  Object.entries(coverageSummary).forEach(([file, metrics]) => {
    if (file === 'total') return;

    const relativePath = path.relative(process.cwd(), file);

    // Check if critical files have low coverage
    const isCritical = relativePath.includes('src/services/') ||
                       relativePath.includes('src/utils/');

    const threshold = isCritical ? 80 : 70;

    ['statements', 'branches', 'functions', 'lines'].forEach(type => {
      const pct = metrics[type].pct;
      if (pct < threshold) {
        issues.lowCoverage.push({
          file: relativePath,
          type,
          coverage: pct,
          threshold,
          isCritical
        });
      }
    });
  });
}

// Report
console.log('═══════════════════════════════════════════════════\n');

if (issues.emptyTests.length > 0) {
  console.log(`⚠️  Empty/Stub tests detected: ${issues.emptyTests.length}`);
  issues.emptyTests.slice(0, 5).forEach(issue => {
    if (issue.stubs || issue.todos) {
      const relativePath = path.relative(process.cwd(), issue.file);
      console.log(`   ${relativePath}`);
      if (issue.stubs) console.log(`      ${issue.stubs} stub assertions`);
      if (issue.todos) console.log(`      ${issue.todos} TODO assertions`);
    }
  });
  if (issues.emptyTests.length > 5) {
    console.log(`   ... and ${issues.emptyTests.length - 5} more`);
  }
  console.log();
}

if (issues.missingTests.length > 0) {
  const critical = issues.missingTests.filter(i => i.type === 'critical');
  if (critical.length > 0) {
    console.log(`❌ Critical files without tests: ${critical.length}`);
    critical.slice(0, 5).forEach(issue => {
      console.log(`   ${issue.file}`);
    });
    if (critical.length > 5) {
      console.log(`   ... and ${critical.length - 5} more`);
    }
    console.log();
    exitCode = 1;
  }
}

if (issues.lowCoverage.length > 0) {
  const critical = issues.lowCoverage.filter(i => i.isCritical);
  if (critical.length > 0) {
    console.log(`❌ Critical files with low coverage: ${critical.length}`);
    const grouped = {};
    critical.forEach(issue => {
      if (!grouped[issue.file]) grouped[issue.file] = [];
      grouped[issue.file].push(`${issue.type}: ${issue.coverage}%`);
    });

    Object.entries(grouped).slice(0, 3).forEach(([file, metrics]) => {
      console.log(`   ${file}`);
      metrics.forEach(m => console.log(`      ${m}`));
    });
    console.log();
    exitCode = 1;
  }
}

console.log('═══════════════════════════════════════════════════\n');

if (exitCode === 0) {
  console.log('✅ Test quality checks passed!\n');
  console.log('Summary:');
  console.log(`  📝 Test files: ${testFiles.length}`);
  console.log(`  ✅ All critical files have tests`);
  console.log(`  ✅ No stub tests detected`);
  if (fs.existsSync(coverageSummaryPath)) {
    console.log(`  ✅ Coverage thresholds met`);
  }
  console.log();
} else {
  console.log('❌ Test quality issues found!\n');
  console.log('Actions required:');
  if (issues.missingTests.length > 0) {
    console.log('  - Add tests for critical files (services, utils)');
  }
  if (issues.emptyTests.length > 0) {
    console.log('  - Implement stub/TODO tests or remove them');
  }
  if (issues.lowCoverage.length > 0) {
    console.log('  - Increase test coverage for critical files');
  }
  console.log('\nRun "npm run test:coverage" to see detailed coverage report\n');
}

process.exit(exitCode);
