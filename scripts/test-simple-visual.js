#!/usr/bin/env node

/**
 * Einfacher visueller Test - prüft ob die App läuft
 */

const fs = require('fs');
const path = require('path');

console.log('🔍 Einfacher visueller Test...');

// Prüfe ob App.tsx existiert und den Test-Effekt enthält
const appPath = path.join(__dirname, '..', 'src', 'app', 'App.tsx');
if (fs.existsSync(appPath)) {
  const appContent = fs.readFileSync(appPath, 'utf8');
  
  console.log('✅ App.tsx existiert');
  
  if (appContent.includes('rainbowMove')) {
    console.log('✅ Regenbogen-Animation gefunden');
  } else {
    console.log('❌ Regenbogen-Animation NICHT gefunden');
  }
  
  if (appContent.includes('#ff0000')) {
    console.log('✅ Rote Farbe gefunden');
  } else {
    console.log('❌ Rote Farbe NICHT gefunden');
  }
  
  if (appContent.includes('background: \'linear-gradient')) {
    console.log('✅ Linear-Gradient gefunden');
  } else {
    console.log('❌ Linear-Gradient NICHT gefunden');
  }
  
} else {
  console.log('❌ App.tsx nicht gefunden');
}

console.log('\n🎯 Erwartung: Du solltest einen BUNTEN, sich bewegenden Hintergrund sehen');
console.log('🌈 Falls nicht: Problem liegt in der App-Integration oder Browser-Cache');





