#!/usr/bin/env node

/**
 * Failsafe Script - Stellt den ursprünglichen Hintergrund wieder her
 */

const fs = require('fs');
const path = require('path');

console.log('🔄 Stelle ursprünglichen Hintergrund wieder her...');

try {
  // Backup-Datei lesen
  const backupPath = path.join(__dirname, '..', 'src', 'app', 'App.backup.tsx');
  const currentPath = path.join(__dirname, '..', 'src', 'app', 'App.tsx');
  
  if (fs.existsSync(backupPath)) {
    // Backup in aktuelle Datei kopieren
    const backupContent = fs.readFileSync(backupPath, 'utf8');
    fs.writeFileSync(currentPath, backupContent);
    
    console.log('✅ Ursprünglicher Hintergrund wiederhergestellt!');
    console.log('📁 Backup-Datei: src/app/App.backup.tsx');
    console.log('🔄 Starte die App neu mit: npm run dev');
  } else {
    console.log('❌ Backup-Datei nicht gefunden: src/app/App.backup.tsx');
  }
} catch (error) {
  console.error('❌ Fehler beim Wiederherstellen:', error.message);
  process.exit(1);
}





