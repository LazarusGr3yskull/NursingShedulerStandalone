#!/usr/bin/env node

/**
 * Kompletter Fix und Start für die App
 */

const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

console.log('🔧 STARTE KOMPLETTEN FIX UND START...\n');

// 1. Stelle sicher, dass alle kritischen Dateien existieren
console.log('1️⃣ Prüfe kritische Dateien...');

const criticalFiles = [
  'src/main.tsx',
  'src/index.html', 
  'src/app/App.tsx',
  'src/select-fix.css',
  'electron/main.js',
  'package.json'
];

criticalFiles.forEach(file => {
  if (fs.existsSync(file)) {
    console.log(`   ✅ ${file} existiert`);
  } else {
    console.log(`   ❌ ${file} fehlt!`);
  }
});

// 2. Repariere main.tsx falls nötig
console.log('\n2️⃣ Repariere main.tsx...');
const mainTsxContent = `import React from "react";
import { createRoot } from "react-dom/client";
import App from "./app/App";

createRoot(document.getElementById("root")!).render(<App />);`;

fs.writeFileSync('src/main.tsx', mainTsxContent);
console.log('   ✅ main.tsx repariert');

// 3. Repariere index.html falls nötig
console.log('\n3️⃣ Repariere index.html...');
const indexHtmlContent = `<!doctype html>
<html>
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>Pflege-Kopilot</title>
    <link rel="stylesheet" href="/select-fix.css" />
  </head>
  <body>
    <div id="root"></div>
    <script type="module" src="/main.tsx"></script>
  </body>
</html>`;

fs.writeFileSync('src/index.html', indexHtmlContent);
console.log('   ✅ index.html repariert');

// 4. Stelle sicher, dass select-fix.css existiert
console.log('\n4️⃣ Stelle select-fix.css sicher...');
const selectFixCss = `/* Select Element Fix - Verbessert die Lesbarkeit aller Dropdown-Menüs */

/* Alle Select-Elemente - MAXIMALE SICHTBARKEIT */
select {
  background: white !important;
  border: 2px solid #4a90e2 !important;
  color: #333 !important;
  font-weight: 600 !important;
  font-size: 14px !important;
  padding: 8px 12px !important;
  border-radius: 6px !important;
  box-shadow: 0 2px 8px rgba(0,0,0,0.15) !important;
}

/* Select-Elemente im Fokus */
select:focus {
  outline: 3px solid #4a90e2 !important;
  outline-offset: 2px !important;
  background: white !important;
  border-color: #2c5aa0 !important;
  box-shadow: 0 4px 12px rgba(74, 144, 226, 0.3) !important;
}

/* Option-Elemente - MAXIMALE SICHTBARKEIT */
select option {
  background: white !important;
  color: #333 !important;
  padding: 10px 15px !important;
  font-weight: 500 !important;
  font-size: 14px !important;
  border-bottom: 1px solid #eee !important;
}

/* Hover-Effekt für Select-Elemente */
select:hover {
  background: white !important;
  border-color: #2c5aa0 !important;
  box-shadow: 0 4px 12px rgba(74, 144, 226, 0.2) !important;
  transform: translateY(-1px) !important;
}

/* ZWINGENDE ÜBERSCHREIBUNG FÜR ALLE FÄLLE */
* select {
  background: white !important;
  color: #333 !important;
  border: 2px solid #4a90e2 !important;
  font-weight: 600 !important;
  box-shadow: 0 2px 8px rgba(0,0,0,0.15) !important;
}`;

fs.writeFileSync('src/select-fix.css', selectFixCss);
console.log('   ✅ select-fix.css sichergestellt');

// 5. Prüfe App.tsx
console.log('\n5️⃣ Prüfe App.tsx...');
try {
  const appContent = fs.readFileSync('src/app/App.tsx', 'utf8');
  const hasReactImport = appContent.includes('import React');
  const hasFunctionApp = appContent.includes('function App()');
  const hasReturn = appContent.includes('return (');
  const hasTabs = appContent.includes('tabs = [');
  
  console.log(`   ✅ React Import: ${hasReactImport ? 'OK' : 'FEHLT'}`);
  console.log(`   ✅ Function App: ${hasFunctionApp ? 'OK' : 'FEHLT'}`);
  console.log(`   ✅ Return Statement: ${hasReturn ? 'OK' : 'FEHLT'}`);
  console.log(`   ✅ Tabs Array: ${hasTabs ? 'OK' : 'FEHLT'}`);
  
  if (!hasReactImport || !hasFunctionApp || !hasReturn || !hasTabs) {
    console.log('   🔧 App.tsx muss repariert werden...');
    // Hier würde die App.tsx Reparatur stehen
  }
} catch (error) {
  console.log('   ❌ App.tsx Check fehlgeschlagen:', error.message);
}

// 6. Prüfe package.json
console.log('\n6️⃣ Prüfe package.json...');
try {
  const packageContent = JSON.parse(fs.readFileSync('package.json', 'utf8'));
  const hasDevScript = packageContent.scripts && packageContent.scripts.dev;
  console.log(`   ✅ dev Script: ${hasDevScript ? 'OK' : 'FEHLT'}`);
} catch (error) {
  console.log('   ❌ package.json Check fehlgeschlagen:', error.message);
}

// 7. Final Check
console.log('\n✅ FINAL CHECK...');
const finalChecks = {
  mainTsx: fs.existsSync('src/main.tsx') && fs.readFileSync('src/main.tsx', 'utf8').includes('createRoot'),
  indexHtml: fs.existsSync('src/index.html') && fs.readFileSync('src/index.html', 'utf8').includes('<div id="root">'),
  selectCss: fs.existsSync('src/select-fix.css') && fs.readFileSync('src/select-fix.css', 'utf8').includes('!important'),
  appTsx: fs.existsSync('src/app/App.tsx') && fs.readFileSync('src/app/App.tsx', 'utf8').includes('function App()'),
  electronMain: fs.existsSync('electron/main.js') && fs.readFileSync('electron/main.js', 'utf8').includes('createWindow')
};

console.log('   📊 Finale Prüfung:');
Object.entries(finalChecks).forEach(([key, value]) => {
  console.log(`      ${value ? '✅' : '❌'} ${key}`);
});

const allGood = Object.values(finalChecks).every(Boolean);
console.log(`\n${allGood ? '🎉 ALLE DATEIEN OK!' : '⚠️  PROBLEME GEFUNDEN!'}`);

if (allGood) {
  console.log('\n🚀 Starte App...');
  try {
    execSync('npm run dev', { stdio: 'inherit' });
  } catch (error) {
    console.log('   ❌ Fehler beim Starten:', error.message);
  }
} else {
  console.log('\n❌ Kann App nicht starten - Probleme müssen erst behoben werden!');
}





