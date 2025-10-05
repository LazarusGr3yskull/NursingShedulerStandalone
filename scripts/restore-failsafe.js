#!/usr/bin/env node

/**
 * Failsafe Script - Stellt die App aus dem Failsafe wieder her
 */

const fs = require('fs');
const path = require('path');

console.log('🔄 Stelle App aus Failsafe wieder her...');

try {
  // Failsafe-Datei lesen
  const failsafePath = path.join(__dirname, '..', 'src', 'app', 'App.failsafe.tsx');
  const currentPath = path.join(__dirname, '..', 'src', 'app', 'App.tsx');
  
  if (fs.existsSync(failsafePath)) {
    // Failsafe in aktuelle Datei kopieren
    const failsafeContent = fs.readFileSync(failsafePath, 'utf8');
    fs.writeFileSync(currentPath, failsafeContent);
    
    console.log('✅ App aus Failsafe wiederhergestellt!');
    console.log('📁 Failsafe-Datei: src/app/App.failsafe.tsx');
    console.log('🔄 Starte die App neu mit: npm run dev');
  } else {
    console.log('❌ Failsafe-Datei nicht gefunden: src/app/App.failsafe.tsx');
  }
} catch (error) {
  console.error('❌ Fehler beim Wiederherstellen:', error.message);
  process.exit(1);
}





