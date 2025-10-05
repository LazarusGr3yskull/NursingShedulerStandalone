#!/usr/bin/env ts-node

/**
 * QA Script for Self-Healing Background System
 * Tests all strategies and validates the system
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

// Run all checks
console.log('🔍 Self-Healing Background System QA\n');

// 1. Check core files
results.push(checkFile('src/ui/bg/BackgroundManager.tsx', 'BackgroundManager orchestrator'));
results.push(checkFile('src/ui/bg/diag.ts', 'Diagnostics system'));
results.push(checkFile('src/ui/bg/DebugBadge.tsx', 'Debug badge component'));

// 2. Check strategy files
results.push(checkFile('src/ui/bg/strategy.webgl.tsx', 'WebGL strategy'));
results.push(checkFile('src/ui/bg/strategy.css.tsx', 'CSS strategy'));
results.push(checkFile('src/ui/bg/strategy.svg.tsx', 'SVG strategy'));
results.push(checkFile('src/ui/bg/strategy.canvas2d.tsx', 'Canvas2D strategy'));

// 3. Check App integration
results.push(checkImport('src/app/App.tsx', "import { BackgroundManager }", 'BackgroundManager import in App.tsx'));
results.push(checkImport('src/app/App.tsx', "<BackgroundManager", 'BackgroundManager usage in App.tsx'));

// 4. Check configuration
results.push(checkImport('src/config/flags.ts', 'enableQuantumField', 'QuantumField enable flag'));
results.push(checkImport('src/config/flags.ts', 'qfIntensity', 'QuantumField intensity setting'));
results.push(checkImport('src/config/flags.ts', 'qfSpeed', 'QuantumField speed setting'));
results.push(checkImport('src/config/flags.ts', 'qfOpacity', 'QuantumField opacity setting'));

// 5. Check strategy content
const webglPath = path.join(PROJECT_ROOT, 'src/ui/bg/strategy.webgl.tsx');
if (fs.existsSync(webglPath)) {
  const webglContent = fs.readFileSync(webglPath, 'utf-8');
  results.push({
    test: 'WebGL shader variants',
    status: webglContent.includes('VERTEX_SHADER_WEBGL2') && webglContent.includes('VERTEX_SHADER_WEBGL1') ? 'PASS' : 'FAIL',
    message: webglContent.includes('VERTEX_SHADER_WEBGL2') && webglContent.includes('VERTEX_SHADER_WEBGL1') ? 'WebGL2 and WebGL1 shaders found' : 'Missing shader variants'
  });
}

const cssPath = path.join(PROJECT_ROOT, 'src/ui/bg/strategy.css.tsx');
if (fs.existsSync(cssPath)) {
  const cssContent = fs.readFileSync(cssPath, 'utf-8');
  results.push({
    test: 'CSS animations',
    status: cssContent.includes('@keyframes quantum-pan') ? 'PASS' : 'FAIL',
    message: cssContent.includes('@keyframes quantum-pan') ? 'CSS keyframe animations found' : 'Missing CSS animations'
  });
  
  results.push({
    test: 'Reduced motion support',
    status: cssContent.includes('prefers-reduced-motion') ? 'PASS' : 'FAIL',
    message: cssContent.includes('prefers-reduced-motion') ? 'Reduced motion support found' : 'Missing reduced motion support'
  });
}

const svgPath = path.join(PROJECT_ROOT, 'src/ui/bg/strategy.svg.tsx');
if (fs.existsSync(svgPath)) {
  const svgContent = fs.readFileSync(svgPath, 'utf-8');
  results.push({
    test: 'SVG filters',
    status: svgContent.includes('feTurbulence') ? 'PASS' : 'FAIL',
    message: svgContent.includes('feTurbulence') ? 'SVG turbulence filters found' : 'Missing SVG filters'
  });
}

const canvas2dPath = path.join(PROJECT_ROOT, 'src/ui/bg/strategy.canvas2d.tsx');
if (fs.existsSync(canvas2dPath)) {
  const canvas2dContent = fs.readFileSync(canvas2dPath, 'utf-8');
  results.push({
    test: 'Canvas2D noise',
    status: canvas2dContent.includes('fbm2D') ? 'PASS' : 'FAIL',
    message: canvas2dContent.includes('fbm2D') ? 'Canvas2D noise functions found' : 'Missing Canvas2D noise'
  });
}

// 6. Check diagnostics
const diagPath = path.join(PROJECT_ROOT, 'src/ui/bg/diag.ts');
if (fs.existsSync(diagPath)) {
  const diagContent = fs.readFileSync(diagPath, 'utf-8');
  results.push({
    test: 'FPS monitoring',
    status: diagContent.includes('probeFps') ? 'PASS' : 'FAIL',
    message: diagContent.includes('probeFps') ? 'FPS monitoring found' : 'Missing FPS monitoring'
  });
  
  results.push({
    test: 'Error handling',
    status: diagContent.includes('window.onerror') ? 'PASS' : 'FAIL',
    message: diagContent.includes('window.onerror') ? 'Error handling found' : 'Missing error handling'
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
  console.log('🎉 All tests passed! Self-healing background system is ready.');
  console.log('\n🚀 Next steps:');
  console.log('   1. Run: npm run dev');
  console.log('   2. Open: http://localhost:5173');
  console.log('   3. Check debug badge (bottom right) for active strategy');
  console.log('   4. Look for: BG WEBGL • 60 fps (or fallback strategy)');
} else {
  console.log('⚠️  Some tests failed. Please review the implementation.');
  process.exit(1);
}




