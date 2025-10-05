import React from 'react';

interface DebugBadgeProps {
  strategy: string;
  fps: number;
  reason?: string;
  errors?: string[];
}

export function DebugBadge({ strategy, fps, reason, errors = [] }: DebugBadgeProps) {
  const getStatusColor = () => {
    if (strategy === 'none') return '#ff6b6b';
    if (fps >= 45) return '#51cf66';
    if (fps >= 30) return '#ffd43b';
    return '#ff6b6b';
  };

  const getStrategyIcon = () => {
    switch (strategy) {
      case 'webgl': return '🎮';
      case 'css': return '🎨';
      case 'svg': return '📐';
      case 'canvas2d': return '🖼️';
      case 'none': return '❌';
      default: return '❓';
    }
  };

  return (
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
      lineHeight: '1.3',
      border: `1px solid ${getStatusColor()}`,
      backdropFilter: 'blur(4px)',
      zIndex: 10000,
      minWidth: '120px',
      boxShadow: '0 2px 8px rgba(0,0,0,0.3)'
    }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '2px' }}>
        <span>{getStrategyIcon()}</span>
        <span style={{ fontWeight: 'bold' }}>BG {strategy.toUpperCase()}</span>
        <span style={{ color: getStatusColor() }}>{fps.toFixed(0)} fps</span>
      </div>
      
      {reason && (
        <div style={{ fontSize: '10px', opacity: 0.8, color: '#ffd43b' }}>
          {reason}
        </div>
      )}
      
      {errors.length > 0 && (
        <div style={{ fontSize: '9px', opacity: 0.7, marginTop: '2px' }}>
          {errors[0]}
        </div>
      )}
    </div>
  );
}




