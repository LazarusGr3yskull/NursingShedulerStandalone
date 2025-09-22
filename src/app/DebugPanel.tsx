import React, { useState, useEffect } from 'react';
import { logger, LogEntry, LogLevel } from '../lib/logger';

interface DebugPanelProps {
  isVisible: boolean;
  onClose: () => void;
}

export default function DebugPanel({ isVisible, onClose }: DebugPanelProps) {
  const [logs, setLogs] = useState<LogEntry[]>([]);
  const [filterLevel, setFilterLevel] = useState<LogLevel | 'all'>('all');
  const [filterNamespace, setFilterNamespace] = useState<string>('');
  const [autoScroll, setAutoScroll] = useState(true);

  useEffect(() => {
    if (!isVisible) return;

    const updateLogs = () => {
      const allLogs = logger.getLogs();
      setLogs(allLogs);
    };

    updateLogs();
    const interval = setInterval(updateLogs, 1000);

    return () => clearInterval(interval);
  }, [isVisible]);

  useEffect(() => {
    if (autoScroll) {
      const logContainer = document.getElementById('debug-logs');
      if (logContainer) {
        logContainer.scrollTop = logContainer.scrollHeight;
      }
    }
  }, [logs, autoScroll]);

  const filteredLogs = logs.filter(log => {
    if (filterLevel !== 'all' && log.level !== filterLevel) return false;
    if (filterNamespace && !log.namespace.includes(filterNamespace)) return false;
    return true;
  });

  const stats = logger.getStats();

  const getLevelColor = (level: LogLevel) => {
    switch (level) {
      case 'error': return '#ef4444';
      case 'warn': return '#f59e0b';
      case 'info': return '#3b82f6';
      case 'debug': return '#6b7280';
      default: return '#fff';
    }
  };

  const formatTime = (timestamp: string) => {
    return new Date(timestamp).toLocaleTimeString('de-DE', { 
      hour12: false,
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      fractionalSecondDigits: 3
    });
  };

  if (!isVisible) return null;

  return (
    <div style={{
      position: 'fixed',
      top: 0,
      left: 0,
      right: 0,
      bottom: 0,
      background: 'rgba(0,0,0,0.9)',
      zIndex: 9999,
      display: 'flex',
      flexDirection: 'column'
    }}>
      {/* Header */}
      <div style={{
        background: 'rgba(255,255,255,0.1)',
        padding: '16px 24px',
        borderBottom: '1px solid rgba(255,255,255,0.2)',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center'
      }}>
        <h2 style={{ margin: 0, fontSize: '18px', fontWeight: '600' }}>
          🐛 Debug Panel
        </h2>
        <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
          <button
            onClick={() => logger.clear()}
            style={{
              background: 'rgba(239,68,68,0.2)',
              border: '1px solid rgba(239,68,68,0.3)',
              color: '#ef4444',
              padding: '6px 12px',
              borderRadius: '6px',
              cursor: 'pointer',
              fontSize: '12px'
            }}
          >
            Clear
          </button>
          <button
            onClick={onClose}
            style={{
              background: 'rgba(255,255,255,0.1)',
              border: '1px solid rgba(255,255,255,0.3)',
              color: '#fff',
              padding: '6px 12px',
              borderRadius: '6px',
              cursor: 'pointer',
              fontSize: '12px'
            }}
          >
            Close
          </button>
        </div>
      </div>

      {/* Stats */}
      <div style={{
        background: 'rgba(255,255,255,0.05)',
        padding: '12px 24px',
        borderBottom: '1px solid rgba(255,255,255,0.1)',
        display: 'flex',
        gap: '24px',
        fontSize: '12px',
        flexWrap: 'wrap'
      }}>
        <div>Total: {stats.total}</div>
        <div>Error: <span style={{ color: '#ef4444' }}>{stats.byLevel.error}</span></div>
        <div>Warn: <span style={{ color: '#f59e0b' }}>{stats.byLevel.warn}</span></div>
        <div>Info: <span style={{ color: '#3b82f6' }}>{stats.byLevel.info}</span></div>
        <div>Debug: <span style={{ color: '#6b7280' }}>{stats.byLevel.debug}</span></div>
        <div>Active Ops: {stats.activeOperations}</div>
      </div>

      {/* Filters */}
      <div style={{
        background: 'rgba(255,255,255,0.05)',
        padding: '12px 24px',
        borderBottom: '1px solid rgba(255,255,255,0.1)',
        display: 'flex',
        gap: '16px',
        alignItems: 'center'
      }}>
        <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
          <label style={{ fontSize: '12px' }}>Level:</label>
          <select
            value={filterLevel}
            onChange={(e) => setFilterLevel(e.target.value as LogLevel | 'all')}
            style={{
              background: 'rgba(255,255,255,0.1)',
              border: '1px solid rgba(255,255,255,0.3)',
              color: '#fff',
              padding: '4px 8px',
              borderRadius: '4px',
              fontSize: '12px'
            }}
          >
            <option value="all">All</option>
            <option value="error">Error</option>
            <option value="warn">Warn</option>
            <option value="info">Info</option>
            <option value="debug">Debug</option>
          </select>
        </div>

        <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
          <label style={{ fontSize: '12px' }}>Namespace:</label>
          <input
            type="text"
            value={filterNamespace}
            onChange={(e) => setFilterNamespace(e.target.value)}
            placeholder="Filter namespace..."
            style={{
              background: 'rgba(255,255,255,0.1)',
              border: '1px solid rgba(255,255,255,0.3)',
              color: '#fff',
              padding: '4px 8px',
              borderRadius: '4px',
              fontSize: '12px',
              width: '150px'
            }}
          />
        </div>

        <label style={{ display: 'flex', gap: '8px', alignItems: 'center', fontSize: '12px' }}>
          <input
            type="checkbox"
            checked={autoScroll}
            onChange={(e) => setAutoScroll(e.target.checked)}
          />
          Auto-scroll
        </label>
      </div>

      {/* Logs */}
      <div
        id="debug-logs"
        style={{
          flex: 1,
          overflow: 'auto',
          padding: '12px 24px',
          fontFamily: 'Monaco, Consolas, monospace',
          fontSize: '11px',
          lineHeight: '1.4'
        }}
      >
        {filteredLogs.length === 0 ? (
          <div style={{ textAlign: 'center', opacity: 0.6, padding: '24px' }}>
            No logs found
          </div>
        ) : (
          filteredLogs.map((log, index) => (
            <div
              key={index}
              style={{
                marginBottom: '4px',
                padding: '4px 8px',
                borderRadius: '4px',
                background: index % 2 === 0 ? 'rgba(255,255,255,0.02)' : 'transparent'
              }}
            >
              <span style={{ color: '#6b7280' }}>
                {formatTime(log.timestamp)}
              </span>
              <span style={{ 
                color: getLevelColor(log.level),
                fontWeight: '600',
                margin: '0 8px'
              }}>
                [{log.level.toUpperCase()}]
              </span>
              <span style={{ color: '#f59e0b', margin: '0 8px' }}>
                [{log.namespace}]
              </span>
              <span style={{ color: '#fff' }}>
                {log.message}
              </span>
              {log.data && (
                <div style={{ 
                  color: '#6b7280', 
                  marginLeft: '20px',
                  fontSize: '10px',
                  marginTop: '2px'
                }}>
                  {JSON.stringify(log.data, null, 2)}
                </div>
              )}
              {log.duration && (
                <span style={{ color: '#22c55e', marginLeft: '8px' }}>
                  ({log.duration})
                </span>
              )}
            </div>
          ))
        )}
      </div>
    </div>
  );
}
