#!/usr/bin/env ts-node

/**
 * QA Script for QuantumField UI Implementation
 * Verifies file existence, imports, and flag functionality
 */

import * as fs from 'fs';
import * as path from 'path';

const PROJECT_ROOT = path.join(__dirname, '..');
const SRC_DIR = path.join(PROJECT_ROOT, 'src');

interface QAResult {
  test: string;
  status: 'PASS' | 'FAIL';
  message: string;
}

const results: QAResult[] = [];

function checkFile(filePath: string, description: string): QAResult {
  const fullPath = path.join(PROJECT_ROOT, filePath);
  const exists = fs.existsSync(fullPath);
  
  return {
    test: description,
    status: exists ? 'PASS' : 'FAIL',
    message: exists ? `File exists: ${filePath}` : `Missing file: ${filePath}`
  };
}

function checkImport(filePath: string, importPattern: string, description: string): QAResult {
  const fullPath = path.join(PROJECT_ROOT, filePath);
  
  if (!fs.existsSync(fullPath)) {
    return {
      test: description,
      status: 'FAIL',
      message: `Cannot check import - file missing: ${filePath}`
    };
  }
  
  const content = fs.readFileSync(fullPath, 'utf-8');
  const hasImport = content.includes(importPattern);
  
  return {
    test: description,
    status: hasImport ? 'PASS' : 'FAIL',
    message: hasImport ? `Import found: ${importPattern}` : `Missing import: ${importPattern}`
  };
}

function checkConfigFlag(filePath: string, flagName: string, description: string): QAResult {
  const fullPath = path.join(PROJECT_ROOT, filePath);
  
  if (!fs.existsSync(fullPath)) {
    return {
      test: description,
      status: 'FAIL',
      message: `Cannot check flag - file missing: ${filePath}`
    };
  }
  
  const content = fs.readFileSync(fullPath, 'utf-8');
  const hasFlag = content.includes(flagName);
  
  return {
    test: description,
    status: hasFlag ? 'PASS' : 'FAIL',
    message: hasFlag ? `Flag found: ${flagName}` : `Missing flag: ${flagName}`
  };
}

// Run all checks
console.log('🔍 QuantumField UI Implementation QA\n');

// 1. Check file existence
results.push(checkFile('src/ui/design.css', 'Design tokens CSS file'));
results.push(checkFile('src/ui/quantum.css', 'QuantumField fallback CSS'));
results.push(checkFile('src/ui/QuantumField.tsx', 'QuantumField React component'));

// 2. Check imports in App.tsx
results.push(checkImport('src/app/App.tsx', "import QuantumField from '../ui/QuantumField'", 'QuantumField import in App.tsx'));
results.push(checkImport('src/app/App.tsx', "import { flags } from '../config/flags'", 'Flags import in App.tsx'));

// 3. Check configuration flags
results.push(checkConfigFlag('src/config/flags.ts', 'enableQuantumField', 'QuantumField enable flag'));
results.push(checkConfigFlag('src/config/flags.ts', 'qfIntensity', 'QuantumField intensity setting'));
results.push(checkConfigFlag('src/config/flags.ts', 'qfSpeed', 'QuantumField speed setting'));
results.push(checkConfigFlag('src/config/flags.ts', 'qfOpacity', 'QuantumField opacity setting'));

// 4. Check CSS content
const quantumCssPath = path.join(PROJECT_ROOT, 'src/ui/quantum.css');
if (fs.existsSync(quantumCssPath)) {
  const quantumCss = fs.readFileSync(quantumCssPath, 'utf-8');
  results.push({
    test: 'CSS fallback animations',
    status: quantumCss.includes('@keyframes qf-pan') ? 'PASS' : 'FAIL',
    message: quantumCss.includes('@keyframes qf-pan') ? 'Keyframe animations found' : 'Missing keyframe animations'
  });
  
  results.push({
    test: 'Reduced motion support',
    status: quantumCss.includes('prefers-reduced-motion') ? 'PASS' : 'FAIL',
    message: quantumCss.includes('prefers-reduced-motion') ? 'Reduced motion support found' : 'Missing reduced motion support'
  });
}

// 5. Check component usage in App.tsx
const appTsxPath = path.join(PROJECT_ROOT, 'src/app/App.tsx');
if (fs.existsSync(appTsxPath)) {
  const appContent = fs.readFileSync(appTsxPath, 'utf-8');
  results.push({
    test: 'QuantumField component usage',
    status: appContent.includes('<QuantumField') ? 'PASS' : 'FAIL',
    message: appContent.includes('<QuantumField') ? 'QuantumField component used' : 'QuantumField component not used'
  });
  
  results.push({
    test: 'Conditional background',
    status: appContent.includes('flags.enableQuantumField') ? 'PASS' : 'FAIL',
    message: appContent.includes('flags.enableQuantumField') ? 'Conditional background logic found' : 'Missing conditional background logic'
  });
}

// Display results
let passCount = 0;
let failCount = 0;

console.log('📋 Test Results:\n');

results.forEach(result => {
  const icon = result.status === 'PASS' ? '✅' : '❌';
  console.log(`${icon} ${result.test}: ${result.status}`);
  console.log(`   ${result.message}\n`);
  
  if (result.status === 'PASS') passCount++;
  else failCount++;
});

console.log('📊 Summary:');
console.log(`   ✅ Passed: ${passCount}`);
console.log(`   ❌ Failed: ${failCount}`);
console.log(`   📈 Success Rate: ${Math.round((passCount / results.length) * 100)}%\n`);

if (failCount === 0) {
  console.log('🎉 All tests passed! QuantumField implementation is ready.');
} else {
  console.log('⚠️  Some tests failed. Please review the implementation.');
  process.exit(1);
}




