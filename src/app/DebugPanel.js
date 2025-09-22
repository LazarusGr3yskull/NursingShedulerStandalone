import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useState, useEffect } from 'react';
import { logger } from '../lib/logger';
export default function DebugPanel({ isVisible, onClose }) {
    const [logs, setLogs] = useState([]);
    const [filterLevel, setFilterLevel] = useState('all');
    const [filterNamespace, setFilterNamespace] = useState('');
    const [autoScroll, setAutoScroll] = useState(true);
    useEffect(() => {
        if (!isVisible)
            return;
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
        if (filterLevel !== 'all' && log.level !== filterLevel)
            return false;
        if (filterNamespace && !log.namespace.includes(filterNamespace))
            return false;
        return true;
    });
    const stats = logger.getStats();
    const getLevelColor = (level) => {
        switch (level) {
            case 'error': return '#ef4444';
            case 'warn': return '#f59e0b';
            case 'info': return '#3b82f6';
            case 'debug': return '#6b7280';
            default: return '#fff';
        }
    };
    const formatTime = (timestamp) => {
        return new Date(timestamp).toLocaleTimeString('de-DE', {
            hour12: false,
            hour: '2-digit',
            minute: '2-digit',
            second: '2-digit',
            fractionalSecondDigits: 3
        });
    };
    if (!isVisible)
        return null;
    return (_jsxs("div", { style: {
            position: 'fixed',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            background: 'rgba(0,0,0,0.9)',
            zIndex: 9999,
            display: 'flex',
            flexDirection: 'column'
        }, children: [_jsxs("div", { style: {
                    background: 'rgba(255,255,255,0.1)',
                    padding: '16px 24px',
                    borderBottom: '1px solid rgba(255,255,255,0.2)',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center'
                }, children: [_jsx("h2", { style: { margin: 0, fontSize: '18px', fontWeight: '600' }, children: "\uD83D\uDC1B Debug Panel" }), _jsxs("div", { style: { display: 'flex', gap: '12px', alignItems: 'center' }, children: [_jsx("button", { onClick: () => logger.clear(), style: {
                                    background: 'rgba(239,68,68,0.2)',
                                    border: '1px solid rgba(239,68,68,0.3)',
                                    color: '#ef4444',
                                    padding: '6px 12px',
                                    borderRadius: '6px',
                                    cursor: 'pointer',
                                    fontSize: '12px'
                                }, children: "Clear" }), _jsx("button", { onClick: onClose, style: {
                                    background: 'rgba(255,255,255,0.1)',
                                    border: '1px solid rgba(255,255,255,0.3)',
                                    color: '#fff',
                                    padding: '6px 12px',
                                    borderRadius: '6px',
                                    cursor: 'pointer',
                                    fontSize: '12px'
                                }, children: "Close" })] })] }), _jsxs("div", { style: {
                    background: 'rgba(255,255,255,0.05)',
                    padding: '12px 24px',
                    borderBottom: '1px solid rgba(255,255,255,0.1)',
                    display: 'flex',
                    gap: '24px',
                    fontSize: '12px',
                    flexWrap: 'wrap'
                }, children: [_jsxs("div", { children: ["Total: ", stats.total] }), _jsxs("div", { children: ["Error: ", _jsx("span", { style: { color: '#ef4444' }, children: stats.byLevel.error })] }), _jsxs("div", { children: ["Warn: ", _jsx("span", { style: { color: '#f59e0b' }, children: stats.byLevel.warn })] }), _jsxs("div", { children: ["Info: ", _jsx("span", { style: { color: '#3b82f6' }, children: stats.byLevel.info })] }), _jsxs("div", { children: ["Debug: ", _jsx("span", { style: { color: '#6b7280' }, children: stats.byLevel.debug })] }), _jsxs("div", { children: ["Active Ops: ", stats.activeOperations] })] }), _jsxs("div", { style: {
                    background: 'rgba(255,255,255,0.05)',
                    padding: '12px 24px',
                    borderBottom: '1px solid rgba(255,255,255,0.1)',
                    display: 'flex',
                    gap: '16px',
                    alignItems: 'center'
                }, children: [_jsxs("div", { style: { display: 'flex', gap: '8px', alignItems: 'center' }, children: [_jsx("label", { style: { fontSize: '12px' }, children: "Level:" }), _jsxs("select", { value: filterLevel, onChange: (e) => setFilterLevel(e.target.value), style: {
                                    background: 'rgba(255,255,255,0.1)',
                                    border: '1px solid rgba(255,255,255,0.3)',
                                    color: '#fff',
                                    padding: '4px 8px',
                                    borderRadius: '4px',
                                    fontSize: '12px'
                                }, children: [_jsx("option", { value: "all", children: "All" }), _jsx("option", { value: "error", children: "Error" }), _jsx("option", { value: "warn", children: "Warn" }), _jsx("option", { value: "info", children: "Info" }), _jsx("option", { value: "debug", children: "Debug" })] })] }), _jsxs("div", { style: { display: 'flex', gap: '8px', alignItems: 'center' }, children: [_jsx("label", { style: { fontSize: '12px' }, children: "Namespace:" }), _jsx("input", { type: "text", value: filterNamespace, onChange: (e) => setFilterNamespace(e.target.value), placeholder: "Filter namespace...", style: {
                                    background: 'rgba(255,255,255,0.1)',
                                    border: '1px solid rgba(255,255,255,0.3)',
                                    color: '#fff',
                                    padding: '4px 8px',
                                    borderRadius: '4px',
                                    fontSize: '12px',
                                    width: '150px'
                                } })] }), _jsxs("label", { style: { display: 'flex', gap: '8px', alignItems: 'center', fontSize: '12px' }, children: [_jsx("input", { type: "checkbox", checked: autoScroll, onChange: (e) => setAutoScroll(e.target.checked) }), "Auto-scroll"] })] }), _jsx("div", { id: "debug-logs", style: {
                    flex: 1,
                    overflow: 'auto',
                    padding: '12px 24px',
                    fontFamily: 'Monaco, Consolas, monospace',
                    fontSize: '11px',
                    lineHeight: '1.4'
                }, children: filteredLogs.length === 0 ? (_jsx("div", { style: { textAlign: 'center', opacity: 0.6, padding: '24px' }, children: "No logs found" })) : (filteredLogs.map((log, index) => (_jsxs("div", { style: {
                        marginBottom: '4px',
                        padding: '4px 8px',
                        borderRadius: '4px',
                        background: index % 2 === 0 ? 'rgba(255,255,255,0.02)' : 'transparent'
                    }, children: [_jsx("span", { style: { color: '#6b7280' }, children: formatTime(log.timestamp) }), _jsxs("span", { style: {
                                color: getLevelColor(log.level),
                                fontWeight: '600',
                                margin: '0 8px'
                            }, children: ["[", log.level.toUpperCase(), "]"] }), _jsxs("span", { style: { color: '#f59e0b', margin: '0 8px' }, children: ["[", log.namespace, "]"] }), _jsx("span", { style: { color: '#fff' }, children: log.message }), log.data && (_jsx("div", { style: {
                                color: '#6b7280',
                                marginLeft: '20px',
                                fontSize: '10px',
                                marginTop: '2px'
                            }, children: JSON.stringify(log.data, null, 2) })), log.duration && (_jsxs("span", { style: { color: '#22c55e', marginLeft: '8px' }, children: ["(", log.duration, ")"] }))] }, index)))) })] }));
}
