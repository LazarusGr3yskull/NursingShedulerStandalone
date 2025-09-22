import React, { useState, useEffect } from 'react';
import { Nurse, DemandRow, WeekResult } from '../engine/types';
import NursesPage from '../pages/Nurses';
import DemandPage from '../pages/Demand';
import GeneratePage from '../pages/Generate';
import RotaPage from '../pages/Rota';
import ReportsPage from '../pages/Reports';
import DebugPanel from './DebugPanel';
import { uiLogger, debugLogger } from '../lib/logger';
import { flags } from '../config/flags';

type Tab = 'nurses' | 'demand' | 'generate' | 'rota' | 'reports';

// Einfache, funktionierende QuantumField-Komponente
function QuantumField() {
  const [time, setTime] = useState(0);
  const [fps, setFps] = useState(0);
  const [frameCount, setFrameCount] = useState(0);

  useEffect(() => {
    let lastTime = performance.now();
    let animationId: number;

    function animate() {
      const currentTime = performance.now();
      const deltaTime = currentTime - lastTime;
      
      setTime(prev => prev + deltaTime * 0.001);
      setFrameCount(prev => prev + 1);
      
      if (frameCount % 60 === 0) {
        setFps(Math.round(1000 / deltaTime));
      }
      
      lastTime = currentTime;
      animationId = requestAnimationFrame(animate);
    }

    animationId = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(animationId);
  }, [frameCount]);

  if (!flags.enableQuantumField) return null;

  // Animierte Werte
  const wave1 = Math.sin(time * 0.3) * 0.1;
  const wave2 = Math.cos(time * 0.2) * 0.05;
  const wave3 = Math.sin(time * 0.1) * 0.03;
  
  const hue1 = 60 + Math.sin(time * 0.15) * 10;
  const hue2 = 40 + Math.cos(time * 0.1) * 5;
  
  const sat = 1.04 + Math.sin(time * 0.5) * 0.02;
  const bright = 1.02 + Math.cos(time * 0.3) * 0.01;

  return (
    <>
      {/* QuantumField Background */}
      <div
        style={{
          position: 'fixed',
          top: 0,
          left: 0,
          width: '100%',
          height: '100%',
          zIndex: -1,
          pointerEvents: 'none',
          background: `
            radial-gradient(900px 600px at ${hue1}% ${hue2}%, rgba(106,13,173,0.15), transparent 60%),
            radial-gradient(600px 400px at ${80 + wave1 * 20}% ${70 + wave2 * 15}%, rgba(142,45,226,0.1), transparent 60%),
            linear-gradient(${120 + wave3 * 20}deg, #5b0c9a, #6a0dad, #8E2DE2, #b19cd9)
          `,
          backgroundSize: '200% 200%, 200% 200%, 200% 200%',
          filter: `saturate(${sat}) brightness(${bright}) hue-rotate(${wave1 * 5}deg)`,
          opacity: flags.qfOpacity || 1,
          animation: 'none' // Wir verwenden JavaScript-Animation
        }}
      />
      
      {/* Debug Badge */}
      <div style={{
        position: 'fixed',
        right: 10,
        bottom: 10,
        background: 'rgba(0,0,0,0.8)',
        color: '#fff',
        padding: '8px 12px',
        borderRadius: 8,
        fontFamily: 'ui-monospace, "Courier New", monospace',
        fontSize: '11px',
        border: '1px solid #51cf66',
        backdropFilter: 'blur(4px)',
        zIndex: 10000,
        minWidth: '120px',
        boxShadow: '0 2px 8px rgba(0,0,0,0.3)'
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '2px' }}>
          <span>🎨</span>
          <span style={{ fontWeight: 'bold' }}>BG QUANTUM</span>
          <span style={{ color: '#51cf66' }}>{fps} fps</span>
        </div>
        <div style={{ fontSize: '10px', opacity: 0.8, color: '#ffd43b' }}>
          JavaScript Animation
        </div>
      </div>
    </>
  );
}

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
    <>
      {/* QuantumField Background */}
      <QuantumField />
      
      <div style={{ 
        fontFamily: 'Inter, system-ui, sans-serif',
        minHeight: '100vh',
        background: flags.enableQuantumField ? 'transparent' : 'linear-gradient(135deg, #667eea 0%, #764ba2 25%, #6a0dad 50%, #8E2DE2 75%, #9d4edd 100%)',
        color: '#fff',
        position: 'relative'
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
    </>
  );
}

export default App;