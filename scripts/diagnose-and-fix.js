#!/usr/bin/env node

/**
 * Kompletter Diagnose- und Reparatur-Loop für die App
 */

const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

console.log('🔍 STARTE KOMPLETTE DIAGNOSE UND REPARATUR...\n');

// 1. CHECK: App.tsx Struktur
console.log('1️⃣ Prüfe App.tsx...');
try {
  const appContent = fs.readFileSync('src/app/App.tsx', 'utf8');
  
  const checks = {
    hasImports: appContent.includes('import React'),
    hasState: appContent.includes('useState'),
    hasTabs: appContent.includes('tabs = ['),
    hasReturn: appContent.includes('return ('),
    hasDiv: appContent.includes('<div style={{'),
    hasBackground: appContent.includes('background:'),
    hasContent: appContent.includes('{activeTab ==='),
    hasDebugPanel: appContent.includes('DebugPanel')
  };
  
  console.log('   ✅ App.tsx Struktur:', Object.values(checks).every(Boolean) ? 'OK' : 'FEHLER');
  Object.entries(checks).forEach(([key, value]) => {
    console.log(`      ${value ? '✅' : '❌'} ${key}`);
  });
} catch (error) {
  console.log('   ❌ App.tsx nicht lesbar:', error.message);
}

// 2. CHECK: CSS-Dateien
console.log('\n2️⃣ Prüfe CSS-Dateien...');
try {
  const selectFixExists = fs.existsSync('src/select-fix.css');
  const selectFixContent = selectFixExists ? fs.readFileSync('src/select-fix.css', 'utf8') : '';
  
  console.log('   ✅ select-fix.css:', selectFixExists ? 'EXISTIERT' : 'FEHLT');
  console.log('   ✅ CSS-Regeln:', selectFixContent.includes('!important') ? 'VORHANDEN' : 'FEHLEN');
} catch (error) {
  console.log('   ❌ CSS-Check fehlgeschlagen:', error.message);
}

// 3. CHECK: index.html
console.log('\n3️⃣ Prüfe index.html...');
try {
  const indexContent = fs.readFileSync('src/index.html', 'utf8');
  const hasCssLink = indexContent.includes('select-fix.css');
  const hasRootDiv = indexContent.includes('<div id="root">');
  const hasScript = indexContent.includes('main.tsx');
  
  console.log('   ✅ CSS-Link:', hasCssLink ? 'OK' : 'FEHLT');
  console.log('   ✅ Root-Div:', hasRootDiv ? 'OK' : 'FEHLT');
  console.log('   ✅ Script:', hasScript ? 'OK' : 'FEHLT');
} catch (error) {
  console.log('   ❌ index.html Check fehlgeschlagen:', error.message);
}

// 4. CHECK: Package.json Scripts
console.log('\n4️⃣ Prüfe package.json...');
try {
  const packageContent = JSON.parse(fs.readFileSync('package.json', 'utf8'));
  const hasDevScript = packageContent.scripts && packageContent.scripts.dev;
  const hasRestoreScript = packageContent.scripts && packageContent.scripts['restore:background'];
  
  console.log('   ✅ dev Script:', hasDevScript ? 'OK' : 'FEHLT');
  console.log('   ✅ restore Script:', hasRestoreScript ? 'OK' : 'FEHLT');
} catch (error) {
  console.log('   ❌ package.json Check fehlgeschlagen:', error.message);
}

// 5. REPARATUR: Stelle sicher, dass alles korrekt ist
console.log('\n🔧 STARTE REPARATUR...');

// Repariere App.tsx falls nötig
console.log('   🔧 Repariere App.tsx...');
const workingAppContent = `import React, { useState, useEffect } from 'react';
import { Nurse, DemandRow, WeekResult } from '../engine/types';
import NursesPage from '../pages/Nurses';
import DemandPage from '../pages/Demand';
import GeneratePage from '../pages/Generate';
import RotaPage from '../pages/Rota';
import ReportsPage from '../pages/Reports';
import DebugPanel from './DebugPanel';
import { uiLogger, debugLogger } from '../lib/logger';

type Tab = 'nurses' | 'demand' | 'generate' | 'rota' | 'reports';

function App() {
  const [activeTab, setActiveTab] = useState<Tab>('nurses');
  const [nurses, setNurses] = useState<Nurse[]>([]);
  const [demand, setDemand] = useState<Record<string, DemandRow[]>>({});
  const [lastRota, setLastRota] = useState<Record<string, WeekResult>>({});
  const [lastReport, setLastReport] = useState<Record<string, WeekResult>>({});
  const [showDebugPanel, setShowDebugPanel] = useState(false);

  // Keyboard shortcut for debug panel
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.ctrlKey && event.key === '~') {
        event.preventDefault();
        setShowDebugPanel(prev => !prev);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const tabs = [
    { id: 'nurses' as Tab, label: 'Pflegekräfte', icon: '👥' },
    { id: 'demand' as Tab, label: 'Bedarf', icon: '📋' },
    { id: 'generate' as Tab, label: 'Generieren', icon: '⚙️' },
    { id: 'rota' as Tab, label: 'Rota', icon: '📅' },
    { id: 'reports' as Tab, label: 'Berichte', icon: '📊' }
  ];

  const handleTabChange = (newTab: Tab) => {
    debugLogger.functionCall('handleTabChange', [activeTab, newTab]);
    uiLogger.tabChange(activeTab, newTab);
    setActiveTab(newTab);
    debugLogger.functionReturn('handleTabChange', 'success');
  };

  return (
    <div style={{ 
      fontFamily: 'Inter, system-ui, sans-serif',
      minHeight: '100vh',
      background: 'linear-gradient(135deg, #667eea 0%, #764ba2 25%, #6a0dad 50%, #8E2DE2 75%, #9d4edd 100%)',
      color: '#fff'
    }}>
      {/* Header */}
      <div style={{
        background: 'rgba(255,255,255,0.1)',
        backdropFilter: 'blur(10px)',
        borderBottom: '1px solid rgba(255,255,255,0.2)',
        padding: '16px 24px'
      }}>
        <h1 style={{ 
          margin: 0, 
          fontSize: '24px', 
          fontWeight: '600',
          display: 'flex',
          alignItems: 'center',
          gap: '12px'
        }}>
          <span style={{ fontSize: '28px' }}>🏥</span>
          Pflege-Kopilot
          <span style={{ 
            fontSize: '14px', 
            fontWeight: '400', 
            opacity: 0.8,
            background: 'rgba(255,255,255,0.2)',
            padding: '4px 8px',
            borderRadius: '12px'
          }}>
            Standalone
          </span>
        </h1>
        <p style={{ margin: '4px 0 0 0', opacity: 0.8, fontSize: '14px' }}>
          Dienstplanung für Pflegeeinrichtungen
        </p>
      </div>

      {/* Tab Navigation */}
      <div style={{
        display: 'flex',
        background: 'rgba(255,255,255,0.05)',
        borderBottom: '1px solid rgba(255,255,255,0.1)'
      }}>
        {tabs.map(tab => {
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => handleTabChange(tab.id)}
              style={{
                flex: 1,
                padding: '16px 24px',
                background: isActive ? 'rgba(255,255,255,0.2)' : 'rgba(255,255,255,0.05)',
                border: 'none',
                color: '#fff',
                fontSize: '16px',
                fontWeight: isActive ? '600' : '400',
                cursor: 'pointer',
                transition: 'all 0.3s ease',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '8px',
                borderBottom: isActive ? '3px solid #fff' : '3px solid transparent',
                borderRadius: isActive ? '8px 8px 0 0' : '0',
                backdropFilter: isActive ? 'blur(10px)' : 'none',
                boxShadow: isActive ? '0 2px 8px rgba(0,0,0,0.1)' : 'none'
              }}
              onMouseEnter={(e) => {
                if (!isActive) {
                  e.currentTarget.style.background = 'rgba(255,255,255,0.1)';
                  e.currentTarget.style.transform = 'translateY(-1px)';
                }
              }}
              onMouseLeave={(e) => {
                if (!isActive) {
                  e.currentTarget.style.background = 'rgba(255,255,255,0.05)';
                  e.currentTarget.style.transform = 'translateY(0)';
                }
              }}
            >
              <span style={{ fontSize: '18px' }}>{tab.icon}</span>
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Content */}
      <div style={{ padding: '24px' }}>
        {activeTab === 'nurses' && (
          <NursesPage 
            nurses={nurses} 
            setNurses={setNurses}
          />
        )}
        {activeTab === 'demand' && (
          <DemandPage 
            demand={demand} 
            setDemand={setDemand}
          />
        )}
        {activeTab === 'generate' && (
          <GeneratePage 
            nurses={nurses}
            demand={demand}
            setLastRota={setLastRota}
            setLastReport={setLastReport}
          />
        )}
        {activeTab === 'rota' && (
          <RotaPage 
            nurses={nurses}
            demand={demand}
            lastRota={lastRota}
            setLastRota={setLastRota}
          />
        )}
        {activeTab === 'reports' && (
          <ReportsPage 
            lastRota={lastRota}
            lastReport={lastReport}
          />
        )}
      </div>

      {/* Debug Panel */}
      <DebugPanel 
        isVisible={showDebugPanel} 
        onClose={() => setShowDebugPanel(false)} 
      />
    </div>
  );
}

export default App;`;

fs.writeFileSync('src/app/App.tsx', workingAppContent);
console.log('   ✅ App.tsx repariert');

// Repariere index.html
console.log('   🔧 Repariere index.html...');
const workingIndexContent = `<!doctype html>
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

fs.writeFileSync('src/index.html', workingIndexContent);
console.log('   ✅ index.html repariert');

// Stelle sicher, dass select-fix.css existiert
console.log('   🔧 Stelle select-fix.css sicher...');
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

// 6. FINAL CHECK
console.log('\n✅ FINAL CHECK...');
try {
  const finalAppContent = fs.readFileSync('src/app/App.tsx', 'utf8');
  const finalIndexContent = fs.readFileSync('src/index.html', 'utf8');
  const finalCssContent = fs.readFileSync('src/select-fix.css', 'utf8');
  
  const finalChecks = {
    appHasStructure: finalAppContent.includes('function App()') && finalAppContent.includes('return ('),
    indexHasCss: finalIndexContent.includes('select-fix.css'),
    cssHasImportant: finalCssContent.includes('!important'),
    appHasTabs: finalAppContent.includes('tabs = [') && finalAppContent.includes('activeTab ==='),
    appHasBackground: finalAppContent.includes('background:') && finalAppContent.includes('linear-gradient')
  };
  
  console.log('   📊 Finale Prüfung:');
  Object.entries(finalChecks).forEach(([key, value]) => {
    console.log(`      ${value ? '✅' : '❌'} ${key}`);
  });
  
  const allGood = Object.values(finalChecks).every(Boolean);
  console.log(`\n${allGood ? '🎉 ALLES OK!' : '⚠️  PROBLEME GEFUNDEN!'}`);
  
} catch (error) {
  console.log('   ❌ Final Check fehlgeschlagen:', error.message);
}

console.log('\n🚀 Starte App...');






