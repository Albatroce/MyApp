#!/usr/bin/env node

/**
 * Code Quality Checker
 * Scans the codebase for common code quality issues
 */

const fs = require('fs');
const path = require('path');

const issues = {
  tsIgnore: [],
  todos: [],
  consoleLogs: [],
  longFiles: [],
  longFunctions: []
};

let exitCode = 0;

function scanFile(filePath) {
  if (!filePath.endsWith('.ts') && !filePath.endsWith('.tsx')) {
    return;
  }

  try {
    const content = fs.readFileSync(filePath, 'utf-8');
    const lines = content.split('\n');

    // Check for long files
    if (lines.length > 500) {
      issues.longFiles.push({
        file: filePath,
        lines: lines.length
      });
    }

    // Scan each line
    lines.forEach((line, index) => {
      const lineNumber = index + 1;
      const trimmedLine = line.trim();

      // Check for @ts-ignore or @ts-nocheck
      if (/@ts-ignore|@ts-nocheck/.test(trimmedLine)) {
        issues.tsIgnore.push({
          file: filePath,
          line: lineNumber,
          content: trimmedLine
        });
      }

      // Check for TODO/FIXME
      if (/TODO:|FIXME:/i.test(trimmedLine)) {
        issues.todos.push({
          file: filePath,
          line: lineNumber,
          content: trimmedLine
        });
      }

      // Check for console.log (but allow console.warn and console.error)
      if (/console\.(log|debug|info)/.test(trimmedLine) && !trimmedLine.startsWith('//')) {
        issues.consoleLogs.push({
          file: filePath,
          line: lineNumber,
          content: trimmedLine
        });
      }
    });

    // Check for long functions (naive approach: count lines between function declaration and closing brace)
    let inFunction = false;
    let functionStart = 0;
    let functionName = '';
    let braceCount = 0;

    lines.forEach((line, index) => {
      const functionMatch = line.match(/(function\s+(\w+)|(\w+)\s*[=:]\s*(?:async\s+)?\(.*?\)\s*=>|(?:async\s+)?(\w+)\s*\(.*?\)\s*{)/);

      if (functionMatch && !inFunction) {
        inFunction = true;
        functionStart = index + 1;
        functionName = functionMatch[2] || functionMatch[3] || functionMatch[4] || 'anonymous';
        braceCount = (line.match(/{/g) || []).length - (line.match(/}/g) || []).length;
      } else if (inFunction) {
        braceCount += (line.match(/{/g) || []).length;
        braceCount -= (line.match(/}/g) || []).length;

        if (braceCount === 0) {
          const functionLength = index + 1 - functionStart;
          if (functionLength > 150) {
            issues.longFunctions.push({
              file: filePath,
              line: functionStart,
              name: functionName,
              length: functionLength
            });
          }
          inFunction = false;
        }
      }
    });
  } catch (error) {
    console.error(`Error scanning ${filePath}:`, error.message);
  }
}

function scanDirectory(dir) {
  try {
    const files = fs.readdirSync(dir, { withFileTypes: true });

    files.forEach(file => {
      const fullPath = path.join(dir, file.name);

      if (file.isDirectory()) {
        // Skip node_modules, .git, build directories
        if (!['node_modules', '.git', 'build', 'android', 'ios', '__tests__', 'dist'].includes(file.name)) {
          scanDirectory(fullPath);
        }
      } else {
        scanFile(fullPath);
      }
    });
  } catch (error) {
    console.error(`Error reading directory ${dir}:`, error.message);
  }
}

// Main execution
console.log('\n📊 Code Quality Check\n');
console.log('Scanning src/ directory...\n');

const srcPath = path.join(process.cwd(), 'src');
if (fs.existsSync(srcPath)) {
  scanDirectory(srcPath);
} else {
  console.error('❌ src/ directory not found');
  process.exit(1);
}

// Report results
console.log('═══════════════════════════════════════════════════\n');

if (issues.tsIgnore.length > 0) {
  console.log(`❌ @ts-ignore/@ts-nocheck detected: ${issues.tsIgnore.length}`);
  issues.tsIgnore.slice(0, 10).forEach(issue => {
    const relativePath = path.relative(process.cwd(), issue.file);
    console.log(`   ${relativePath}:${issue.line}`);
    console.log(`      ${issue.content}`);
  });
  if (issues.tsIgnore.length > 10) {
    console.log(`   ... and ${issues.tsIgnore.length - 10} more`);
  }
  console.log();
  exitCode = 1;
}

if (issues.consoleLogs.length > 0) {
  console.log(`⚠️  console.log/debug/info detected: ${issues.consoleLogs.length}`);
  if (issues.consoleLogs.length <= 5) {
    issues.consoleLogs.forEach(issue => {
      const relativePath = path.relative(process.cwd(), issue.file);
      console.log(`   ${relativePath}:${issue.line}`);
    });
  } else {
    console.log(`   Use 'npm run lint:fix' to see all locations`);
  }
  console.log();
  exitCode = 1;
}

if (issues.todos.length > 0) {
  console.log(`📝 TODOs/FIXMEs detected: ${issues.todos.length}`);
  if (issues.todos.length <= 5) {
    issues.todos.forEach(issue => {
      const relativePath = path.relative(process.cwd(), issue.file);
      console.log(`   ${relativePath}:${issue.line}`);
      console.log(`      ${issue.content}`);
    });
  } else {
    console.log(`   Run 'npm run check-todos' for full list`);
  }
  console.log();
}

if (issues.longFiles.length > 0) {
  console.log(`📏 Files too long (>500 lines): ${issues.longFiles.length}`);
  issues.longFiles.forEach(issue => {
    const relativePath = path.relative(process.cwd(), issue.file);
    console.log(`   ${relativePath}: ${issue.lines} lines`);
  });
  console.log();
}

if (issues.longFunctions.length > 0) {
  console.log(`🔧 Functions too long (>150 lines): ${issues.longFunctions.length}`);
  issues.longFunctions.slice(0, 5).forEach(issue => {
    const relativePath = path.relative(process.cwd(), issue.file);
    console.log(`   ${relativePath}:${issue.line} - ${issue.name}() (${issue.length} lines)`);
  });
  if (issues.longFunctions.length > 5) {
    console.log(`   ... and ${issues.longFunctions.length - 5} more`);
  }
  console.log();
}

console.log('═══════════════════════════════════════════════════\n');

if (exitCode === 0) {
  console.log('✅ No critical quality issues detected!\n');
} else {
  console.log('❌ Quality issues found. Please fix them before committing.\n');
  console.log('Tips:');
  console.log('  - Run "npm run lint:fix" to auto-fix some issues');
  console.log('  - Replace @ts-ignore with proper type fixes');
  console.log('  - Replace console.log with a proper logger');
  console.log('  - Implement or remove TODO comments\n');
}

process.exit(exitCode);
