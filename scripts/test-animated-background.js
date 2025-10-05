#!/usr/bin/env node

/**
 * Test Script für animierten Hintergrund
 */

const fs = require('fs');
const path = require('path');

console.log('🔍 Teste animierten Hintergrund...');

const checks = [
  {
    name: 'AnimatedBackground Komponente',
    path: 'src/components/AnimatedBackground.tsx',
    check: (content) => content.includes('AnimatedBackground') && content.includes('enabled')
  },
  {
    name: 'CSS Animation Datei',
    path: 'src/animated-background.css',
    check: (content) => content.includes('waveAnimation') && content.includes('@keyframes')
  },
  {
    name: 'App Integration',
    path: 'src/app/App.tsx',
    check: (content) => content.includes('AnimatedBackground') && content.includes('enabled={true}')
  },
  {
    name: 'Transparenter Hintergrund',
    path: 'src/app/App.tsx',
    check: (content) => content.includes("background: 'transparent'")
  }
];

let allPassed = true;

checks.forEach(check => {
  const filePath = path.join(__dirname, '..', check.path);
  
  if (fs.existsSync(filePath)) {
    const content = fs.readFileSync(filePath, 'utf8');
    const passed = check.check(content);
    
    console.log(`${passed ? '✅' : '❌'} ${check.name}`);
    if (!passed) allPassed = false;
  } else {
    console.log(`❌ ${check.name} - Datei nicht gefunden: ${check.path}`);
    allPassed = false;
  }
});

if (allPassed) {
  console.log('\n🎉 Alle Tests bestanden! Der animierte Hintergrund sollte sichtbar sein.');
  console.log('💡 Falls nicht sichtbar: Browser-Cache leeren oder Hard Refresh (Ctrl+F5)');
} else {
  console.log('\n❌ Einige Tests fehlgeschlagen. Überprüfe die Dateien.');
}

console.log('\n🔧 Failsafe verfügbar: npm run restore:background');





