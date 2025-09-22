import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useState, useEffect } from 'react';
import NursesPage from '../pages/Nurses';
import DemandPage from '../pages/Demand';
import GeneratePage from '../pages/Generate';
import RotaPage from '../pages/Rota';
import ReportsPage from '../pages/Reports';
import DebugPanel from './DebugPanel';
import { uiLogger, debugLogger } from '../lib/logger';
function App() {
    const [activeTab, setActiveTab] = useState('nurses');
    const [nurses, setNurses] = useState([]);
    const [demand, setDemand] = useState({});
    const [lastRota, setLastRota] = useState({});
    const [lastReport, setLastReport] = useState({});
    const [showDebugPanel, setShowDebugPanel] = useState(false);
    // Keyboard shortcut for debug panel
    useEffect(() => {
        const handleKeyDown = (event) => {
            if (event.ctrlKey && event.key === '~') {
                event.preventDefault();
                setShowDebugPanel(prev => !prev);
            }
        };
        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, []);
    const tabs = [
        { id: 'nurses', label: 'Pflegekräfte', icon: '👥' },
        { id: 'demand', label: 'Bedarf', icon: '📋' },
        { id: 'generate', label: 'Generieren', icon: '⚙️' },
        { id: 'rota', label: 'Rota', icon: '📅' },
        { id: 'reports', label: 'Berichte', icon: '📊' }
    ];
    const handleTabChange = (newTab) => {
        debugLogger.functionCall('handleTabChange', [activeTab, newTab]);
        uiLogger.tabChange(activeTab, newTab);
        setActiveTab(newTab);
        debugLogger.functionReturn('handleTabChange', 'success');
    };
    return (_jsxs("div", { style: {
            fontFamily: 'Inter, system-ui, sans-serif',
            minHeight: '100vh',
            background: 'linear-gradient(135deg, #6a0dad, #8E2DE2)',
            color: '#fff'
        }, children: [_jsxs("div", { style: {
                    background: 'rgba(255,255,255,0.1)',
                    backdropFilter: 'blur(10px)',
                    borderBottom: '1px solid rgba(255,255,255,0.2)',
                    padding: '16px 24px'
                }, children: [_jsxs("h1", { style: {
                            margin: 0,
                            fontSize: '24px',
                            fontWeight: '600',
                            display: 'flex',
                            alignItems: 'center',
                            gap: '12px'
                        }, children: [_jsx("span", { style: { fontSize: '28px' }, children: "\uD83C\uDFE5" }), "Pflege-Kopilot", _jsx("span", { style: {
                                    fontSize: '14px',
                                    fontWeight: '400',
                                    opacity: 0.8,
                                    background: 'rgba(255,255,255,0.2)',
                                    padding: '4px 8px',
                                    borderRadius: '12px'
                                }, children: "Standalone" })] }), _jsx("p", { style: { margin: '4px 0 0 0', opacity: 0.8, fontSize: '14px' }, children: "Dienstplanung f\u00FCr Pflegeeinrichtungen" })] }), _jsx("div", { style: {
                    display: 'flex',
                    background: 'rgba(255,255,255,0.05)',
                    borderBottom: '1px solid rgba(255,255,255,0.1)'
                }, children: tabs.map(tab => {
                    const isActive = activeTab === tab.id;
                    return (_jsxs("button", { onClick: () => handleTabChange(tab.id), style: {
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
                        }, onMouseEnter: (e) => {
                            if (!isActive) {
                                e.currentTarget.style.background = 'rgba(255,255,255,0.1)';
                                e.currentTarget.style.transform = 'translateY(-1px)';
                            }
                        }, onMouseLeave: (e) => {
                            if (!isActive) {
                                e.currentTarget.style.background = 'rgba(255,255,255,0.05)';
                                e.currentTarget.style.transform = 'translateY(0)';
                            }
                        }, children: [_jsx("span", { style: { fontSize: '18px' }, children: tab.icon }), tab.label] }, tab.id));
                }) }), _jsxs("div", { style: { padding: '24px' }, children: [activeTab === 'nurses' && (_jsx(NursesPage, { nurses: nurses, setNurses: setNurses })), activeTab === 'demand' && (_jsx(DemandPage, { demand: demand, setDemand: setDemand })), activeTab === 'generate' && (_jsx(GeneratePage, { nurses: nurses, demand: demand, setLastRota: setLastRota, setLastReport: setLastReport })), activeTab === 'rota' && (_jsx(RotaPage, { nurses: nurses, demand: demand, lastRota: lastRota, setLastRota: setLastRota })), activeTab === 'reports' && (_jsx(ReportsPage, { lastRota: lastRota, lastReport: lastReport }))] }), _jsx(DebugPanel, { isVisible: showDebugPanel, onClose: () => setShowDebugPanel(false) })] }));
}
export default App;
