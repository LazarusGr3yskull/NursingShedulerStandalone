#!/usr/bin/env node
/**
 * Build-Doctor für Pflege-Kopilot Standalone
 * Diagnose-Skript für Windows + Electron + Vite + React + TS
 */

import { execSync } from 'child_process';
import { existsSync } from 'fs';
import { createConnection } from 'net';

const PROJECT_PATH = process.cwd();
const ONEDRIVE_WARNING = PROJECT_PATH.includes('OneDrive');

console.log('🔍 Pflege-Kopilot Build-Doctor');
console.log('================================\n');

// 1. System-Versionen prüfen
console.log('📋 System-Versionen:');
try {
  const nodeVersion = execSync('node -v', { encoding: 'utf8' }).trim();
  console.log(`   Node.js: ${nodeVersion}`);
  
  const npmVersion = execSync('npm -v', { encoding: 'utf8' }).trim();
  console.log(`   npm: ${npmVersion}`);
  
  // Node Version Check
  const nodeMajor = parseInt(nodeVersion.slice(1).split('.')[0]);
  if (nodeMajor < 18) {
    console.log('   ⚠️  Node.js Version < 18 - Upgrade empfohlen');
  } else {
    console.log('   ✅ Node.js Version OK');
  }
} catch (error) {
  console.log('   ❌ Node.js/npm nicht gefunden');
  process.exit(1);
}

// 2. Electron Version prüfen
console.log('\n🔌 Electron:');
try {
  const electronVersion = execSync('npx electron --version', { encoding: 'utf8' }).trim();
  console.log(`   Electron: ${electronVersion}`);
  console.log('   ✅ Electron verfügbar');
} catch (error) {
  console.log('   ❌ Electron nicht gefunden - npm install erforderlich');
}

// 3. Port 5173 prüfen
console.log('\n🌐 Port 5173:');
const port5173Free = await new Promise((resolve) => {
  const server = createConnection(5173, () => {
    server.destroy();
    resolve(false); // Port belegt
  });
  
  server.on('error', () => {
    resolve(true); // Port frei
  });
  
  setTimeout(() => {
    server.destroy();
    resolve(true); // Timeout = Port frei
  }, 1000);
});

if (port5173Free) {
  console.log('   ✅ Port 5173 frei');
} else {
  console.log('   ❌ Port 5173 belegt');
  console.log('   💡 Lösung: Prozess beenden oder anderen Port verwenden');
}

// 4. Projekt-Struktur prüfen
console.log('\n📁 Projekt-Struktur:');
const criticalFiles = [
  'package.json',
  'vite.config.ts',
  'tsconfig.json',
  'src/index.html',
  'src/main.tsx',
  'src/app/App.tsx',
  'electron/main.js',
  'electron/preload.js'
];

let structureOK = true;
criticalFiles.forEach(file => {
  if (existsSync(file)) {
    console.log(`   ✅ ${file}`);
  } else {
    console.log(`   ❌ ${file} fehlt`);
    structureOK = false;
  }
});

// 5. node_modules prüfen
console.log('\n📦 Dependencies:');
if (existsSync('node_modules')) {
  console.log('   ✅ node_modules vorhanden');
} else {
  console.log('   ❌ node_modules fehlt - npm install erforderlich');
  structureOK = false;
}

if (existsSync('package-lock.json')) {
  console.log('   ✅ package-lock.json vorhanden');
} else {
  console.log('   ⚠️  package-lock.json fehlt');
}

// 6. OneDrive-Warnung
if (ONEDRIVE_WARNING) {
  console.log('\n⚠️  OneDrive-Warnung:');
  console.log('   Projekt liegt in OneDrive-Ordner!');
  console.log('   💡 Empfehlung: Projekt in lokalen Ordner verschieben');
  console.log(`   💡 Aktueller Pfad: ${PROJECT_PATH}`);
}

// 7. npm Cache prüfen
console.log('\n🗄️  npm Cache:');
try {
  const cachePath = execSync('npm config get cache', { encoding: 'utf8' }).trim();
  console.log(`   Cache-Pfad: ${cachePath}`);
  console.log('   ✅ npm Cache konfiguriert');
} catch (error) {
  console.log('   ⚠️  npm Cache-Info nicht verfügbar');
}

// 8. Zusammenfassung
console.log('\n📊 Diagnose-Zusammenfassung:');
console.log('============================');

if (structureOK && port5173Free) {
  console.log('✅ Status: BEREIT FÜR BUILD');
  console.log('   → npm run dev sollte funktionieren');
} else {
  console.log('❌ Status: PROBLEME GEFUNDEN');
  if (!structureOK) {
    console.log('   → Fehlende Dateien - Struktur reparieren');
  }
  if (!port5173Free) {
    console.log('   → Port 5173 belegt - Prozess beenden oder Port ändern');
  }
}

if (ONEDRIVE_WARNING) {
  console.log('⚠️  OneDrive-Pfad - Performance-Probleme möglich');
}

console.log('\n🚀 Nächste Schritte:');
console.log('   1. npm install (falls node_modules fehlt)');
console.log('   2. npm run dev (App starten)');
console.log('   3. npm run doctor (erneut prüfen)');

process.exit(structureOK && port5173Free ? 0 : 1);




