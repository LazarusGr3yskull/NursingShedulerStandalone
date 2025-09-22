import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { useState } from 'react';
import { exportRotaAsCSV, exportReportAsCSV } from '../engine/generator';
export default function ReportsPage({ lastRota, lastReport }) {
    const [activeTab, setActiveTab] = useState('rota');
    const [selectedWeek, setSelectedWeek] = useState('');
    const weeks = Object.keys(lastRota).sort();
    const currentData = activeTab === 'rota' ? lastRota : lastReport;
    const downloadCSV = (data, filename) => {
        const csv = activeTab === 'rota' ?
            exportRotaAsCSV(data.flatMap(w => w.rota)) :
            exportReportAsCSV(data.flatMap(w => w.report));
        const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
        const link = document.createElement('a');
        const url = URL.createObjectURL(blob);
        link.setAttribute('href', url);
        link.setAttribute('download', filename);
        link.style.visibility = 'hidden';
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    };
    const downloadAllCSV = () => {
        const allWeeks = weeks.map(week => currentData[week]).filter(Boolean);
        const filename = `pflege-kopilot-${activeTab}-${new Date().toISOString().split('T')[0]}.csv`;
        downloadCSV(allWeeks, filename);
    };
    const downloadWeekCSV = (week) => {
        const weekData = currentData[week];
        if (!weekData)
            return;
        const filename = `pflege-kopilot-${activeTab}-${week}.csv`;
        downloadCSV([weekData], filename);
    };
    const getTotalStats = () => {
        const allWeeks = weeks.map(week => currentData[week]).filter(Boolean);
        return allWeeks.reduce((acc, week) => ({
            totalAssigned: acc.totalAssigned + week.assigned,
            totalOpen: acc.totalOpen + week.open,
            totalWeeks: acc.totalWeeks + 1
        }), { totalAssigned: 0, totalOpen: 0, totalWeeks: 0 });
    };
    const stats = getTotalStats();
    return (_jsxs("div", { style: { maxWidth: '1200px', margin: '0 auto' }, children: [_jsxs("div", { style: {
                    background: 'rgba(255,255,255,0.1)',
                    borderRadius: '16px',
                    padding: '24px',
                    marginBottom: '24px',
                    backdropFilter: 'blur(10px)',
                    border: '1px solid rgba(255,255,255,0.2)'
                }, children: [_jsxs("div", { style: {
                            display: 'flex',
                            justifyContent: 'space-between',
                            alignItems: 'center',
                            marginBottom: '24px'
                        }, children: [_jsx("h2", { style: { margin: 0, fontSize: '20px', fontWeight: '600' }, children: "\uD83D\uDCCA Berichte und Export" }), _jsx("div", { style: { display: 'flex', gap: '12px' }, children: _jsx("button", { onClick: downloadAllCSV, disabled: weeks.length === 0, style: {
                                        background: weeks.length === 0 ? 'rgba(255,255,255,0.1)' : 'rgba(34,197,94,0.2)',
                                        border: weeks.length === 0 ? '1px solid rgba(255,255,255,0.3)' : '1px solid rgba(34,197,94,0.3)',
                                        color: weeks.length === 0 ? '#fff' : '#22c55e',
                                        padding: '8px 16px',
                                        borderRadius: '8px',
                                        cursor: weeks.length === 0 ? 'not-allowed' : 'pointer',
                                        fontSize: '14px',
                                        fontWeight: '500',
                                        opacity: weeks.length === 0 ? 0.5 : 1
                                    }, children: "\uD83D\uDCE5 Alle als CSV" }) })] }), _jsxs("div", { style: {
                            display: 'flex',
                            background: 'rgba(255,255,255,0.05)',
                            borderRadius: '8px',
                            marginBottom: '24px',
                            overflow: 'hidden'
                        }, children: [_jsx("button", { onClick: () => setActiveTab('rota'), style: {
                                    flex: 1,
                                    padding: '12px 24px',
                                    background: activeTab === 'rota' ? 'rgba(255,255,255,0.15)' : 'transparent',
                                    border: 'none',
                                    color: '#fff',
                                    fontSize: '16px',
                                    fontWeight: activeTab === 'rota' ? '600' : '400',
                                    cursor: 'pointer',
                                    transition: 'all 0.2s ease'
                                }, children: "\uD83D\uDCCB Dienstplan (Rota)" }), _jsx("button", { onClick: () => setActiveTab('report'), style: {
                                    flex: 1,
                                    padding: '12px 24px',
                                    background: activeTab === 'report' ? 'rgba(255,255,255,0.15)' : 'transparent',
                                    border: 'none',
                                    color: '#fff',
                                    fontSize: '16px',
                                    fontWeight: activeTab === 'report' ? '600' : '400',
                                    cursor: 'pointer',
                                    transition: 'all 0.2s ease'
                                }, children: "\uD83D\uDCDD Offene Slots (Report)" })] }), _jsxs("div", { style: {
                            display: 'grid',
                            gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))',
                            gap: '16px',
                            marginBottom: '24px'
                        }, children: [_jsxs("div", { style: {
                                    background: 'rgba(34,197,94,0.1)',
                                    border: '1px solid rgba(34,197,94,0.3)',
                                    borderRadius: '12px',
                                    padding: '16px',
                                    textAlign: 'center'
                                }, children: [_jsx("div", { style: { fontSize: '24px', fontWeight: '600', color: '#22c55e' }, children: stats.totalAssigned }), _jsx("div", { style: { fontSize: '14px', opacity: 0.8 }, children: activeTab === 'rota' ? 'Zuweisungen' : 'Offene Slots' })] }), _jsxs("div", { style: {
                                    background: 'rgba(239,68,68,0.1)',
                                    border: '1px solid rgba(239,68,68,0.3)',
                                    borderRadius: '12px',
                                    padding: '16px',
                                    textAlign: 'center'
                                }, children: [_jsx("div", { style: { fontSize: '24px', fontWeight: '600', color: '#ef4444' }, children: stats.totalOpen }), _jsx("div", { style: { fontSize: '14px', opacity: 0.8 }, children: activeTab === 'rota' ? 'Offene Slots' : 'Gelöste Slots' })] }), _jsxs("div", { style: {
                                    background: 'rgba(59,130,246,0.1)',
                                    border: '1px solid rgba(59,130,246,0.3)',
                                    borderRadius: '12px',
                                    padding: '16px',
                                    textAlign: 'center'
                                }, children: [_jsx("div", { style: { fontSize: '24px', fontWeight: '600', color: '#3b82f6' }, children: stats.totalWeeks }), _jsx("div", { style: { fontSize: '14px', opacity: 0.8 }, children: "Wochen" })] })] }), weeks.length > 0 && (_jsxs("div", { style: { marginBottom: '24px' }, children: [_jsx("label", { style: {
                                    display: 'block',
                                    marginBottom: '8px',
                                    fontWeight: '500',
                                    fontSize: '14px'
                                }, children: "Woche ausw\u00E4hlen:" }), _jsxs("select", { value: selectedWeek, onChange: (e) => setSelectedWeek(e.target.value), style: {
                                    background: 'rgba(255,255,255,0.1)',
                                    border: '1px solid rgba(255,255,255,0.3)',
                                    color: '#fff',
                                    padding: '8px 12px',
                                    borderRadius: '8px',
                                    fontSize: '14px',
                                    minWidth: '200px'
                                }, children: [_jsx("option", { value: "", children: "Alle Wochen anzeigen" }), weeks.map(week => (_jsxs("option", { value: week, children: [new Date(week).toLocaleDateString('de-DE'), " (KW ", week.slice(4), "/", week.slice(0, 4), ")"] }, week)))] })] }))] }), weeks.length === 0 ? (_jsxs("div", { style: {
                    background: 'rgba(255,255,255,0.1)',
                    borderRadius: '16px',
                    padding: '48px',
                    textAlign: 'center',
                    backdropFilter: 'blur(10px)',
                    border: '1px solid rgba(255,255,255,0.2)'
                }, children: [_jsx("div", { style: { fontSize: '48px', marginBottom: '16px' }, children: "\uD83D\uDCCA" }), _jsx("h3", { style: { margin: '0 0 8px 0', fontSize: '18px' }, children: "Keine Daten vorhanden" }), _jsx("p", { style: { margin: 0, opacity: 0.8 }, children: "Generieren Sie zuerst einen Dienstplan, um Berichte anzuzeigen." })] })) : (_jsx("div", { style: {
                    background: 'rgba(255,255,255,0.1)',
                    borderRadius: '16px',
                    padding: '24px',
                    backdropFilter: 'blur(10px)',
                    border: '1px solid rgba(255,255,255,0.2)'
                }, children: selectedWeek ? (_jsx(WeekDetailView, { week: selectedWeek, data: currentData[selectedWeek], activeTab: activeTab, onDownload: () => downloadWeekCSV(selectedWeek) })) : (_jsx(AllWeeksView, { weeks: weeks, data: currentData, activeTab: activeTab, onDownloadWeek: downloadWeekCSV })) }))] }));
}
function WeekDetailView({ week, data, activeTab, onDownload }) {
    if (!data)
        return null;
    const rows = activeTab === 'rota' ? data.rota : data.report;
    const headers = activeTab === 'rota' ?
        ['Datum', 'Schicht', 'Slot', 'E-Mail', 'Name', 'Skills OK', 'Präferenz', 'Stunden', 'Kommentar'] :
        ['Datum', 'Schicht', 'Slot', 'Benötigte Skills', 'Unit', 'Grund'];
    return (_jsxs("div", { children: [_jsxs("div", { style: {
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    marginBottom: '24px'
                }, children: [_jsxs("h3", { style: { margin: 0, fontSize: '18px', fontWeight: '600' }, children: [activeTab === 'rota' ? '📋' : '📝', " Woche ", week, " - ", new Date(week).toLocaleDateString('de-DE')] }), _jsx("button", { onClick: onDownload, style: {
                            background: 'rgba(34,197,94,0.2)',
                            border: '1px solid rgba(34,197,94,0.3)',
                            color: '#22c55e',
                            padding: '8px 16px',
                            borderRadius: '8px',
                            cursor: 'pointer',
                            fontSize: '14px',
                            fontWeight: '500'
                        }, children: "\uD83D\uDCE5 Diese Woche als CSV" })] }), _jsxs("div", { style: {
                    background: 'rgba(255,255,255,0.05)',
                    borderRadius: '12px',
                    overflow: 'hidden',
                    border: '1px solid rgba(255,255,255,0.1)'
                }, children: [_jsx("div", { style: {
                            display: 'grid',
                            gridTemplateColumns: `repeat(${headers.length}, 1fr)`,
                            gap: '1px',
                            background: 'rgba(255,255,255,0.1)',
                            padding: '12px',
                            fontSize: '12px',
                            fontWeight: '600',
                            textTransform: 'uppercase',
                            letterSpacing: '0.5px'
                        }, children: headers.map(header => (_jsx("div", { children: header }, header))) }), rows.map((row, index) => (_jsx("div", { style: {
                            display: 'grid',
                            gridTemplateColumns: `repeat(${headers.length}, 1fr)`,
                            gap: '1px',
                            background: index % 2 === 0 ? 'rgba(255,255,255,0.02)' : 'rgba(255,255,255,0.05)',
                            padding: '12px',
                            fontSize: '14px',
                            alignItems: 'center'
                        }, children: activeTab === 'rota' ? (_jsxs(_Fragment, { children: [_jsx("div", { children: new Date(row.date).toLocaleDateString('de-DE') }), _jsx("div", { style: {
                                        background: 'rgba(255,255,255,0.1)',
                                        padding: '2px 8px',
                                        borderRadius: '12px',
                                        fontSize: '12px',
                                        textAlign: 'center'
                                    }, children: row.shift }), _jsx("div", { style: { textAlign: 'center' }, children: row.slot }), _jsx("div", { style: { fontWeight: '500' }, children: row.nurse_email }), _jsx("div", { children: row.nurse_name }), _jsx("div", { style: { textAlign: 'center' }, children: row.skills_ok === true ? '✓' : row.skills_ok === false ? '✗' : 'N/A' }), _jsx("div", { style: { textAlign: 'center' }, children: row.pref_match ? '✓' : '✗' }), _jsxs("div", { style: { textAlign: 'center' }, children: [row.hours, "h"] }), _jsx("div", { style: { fontSize: '12px', opacity: 0.8 }, children: row.comment || '-' })] })) : (_jsxs(_Fragment, { children: [_jsx("div", { children: new Date(row.date).toLocaleDateString('de-DE') }), _jsx("div", { style: {
                                        background: 'rgba(255,255,255,0.1)',
                                        padding: '2px 8px',
                                        borderRadius: '12px',
                                        fontSize: '12px',
                                        textAlign: 'center'
                                    }, children: row.shift }), _jsx("div", { style: { textAlign: 'center' }, children: row.slot }), _jsx("div", { style: { fontSize: '12px' }, children: row.required_skill }), _jsx("div", { children: row.unit }), _jsx("div", { style: { fontSize: '12px', opacity: 0.8 }, children: row.reason })] })) }, index))), rows.length === 0 && (_jsxs("div", { style: {
                            padding: '48px',
                            textAlign: 'center',
                            opacity: 0.6
                        }, children: [activeTab === 'rota' ? 'Keine Zuweisungen' : 'Keine offenen Slots', " f\u00FCr diese Woche."] }))] })] }));
}
function AllWeeksView({ weeks, data, activeTab, onDownloadWeek }) {
    return (_jsxs("div", { children: [_jsxs("h3", { style: { margin: '0 0 24px 0', fontSize: '18px', fontWeight: '600' }, children: [activeTab === 'rota' ? '📋' : '📝', " Alle Wochen - \u00DCbersicht"] }), _jsxs("div", { style: {
                    background: 'rgba(255,255,255,0.05)',
                    borderRadius: '12px',
                    overflow: 'hidden',
                    border: '1px solid rgba(255,255,255,0.1)'
                }, children: [_jsxs("div", { style: {
                            display: 'grid',
                            gridTemplateColumns: '1fr 1fr 1fr 1fr 1fr',
                            gap: '1px',
                            background: 'rgba(255,255,255,0.1)',
                            padding: '12px',
                            fontSize: '12px',
                            fontWeight: '600',
                            textTransform: 'uppercase',
                            letterSpacing: '0.5px'
                        }, children: [_jsx("div", { children: "Woche" }), _jsx("div", { children: activeTab === 'rota' ? 'Zuweisungen' : 'Offene Slots' }), _jsx("div", { children: activeTab === 'rota' ? 'Offene Slots' : 'Gelöste Slots' }), _jsx("div", { children: "Erfolgsrate" }), _jsx("div", { children: "Aktionen" })] }), weeks.map((week, index) => {
                        const weekData = data[week];
                        if (!weekData)
                            return null;
                        const totalSlots = weekData.assigned + weekData.open;
                        const successRate = totalSlots > 0 ? Math.round((weekData.assigned / totalSlots) * 100) : 0;
                        return (_jsxs("div", { style: {
                                display: 'grid',
                                gridTemplateColumns: '1fr 1fr 1fr 1fr 1fr',
                                gap: '1px',
                                background: index % 2 === 0 ? 'rgba(255,255,255,0.02)' : 'rgba(255,255,255,0.05)',
                                padding: '12px',
                                fontSize: '14px',
                                alignItems: 'center'
                            }, children: [_jsxs("div", { style: { fontWeight: '500' }, children: [new Date(week).toLocaleDateString('de-DE'), _jsxs("div", { style: { fontSize: '12px', opacity: 0.7 }, children: ["KW ", week.slice(4), "/", week.slice(0, 4)] })] }), _jsx("div", { style: {
                                        color: '#22c55e',
                                        fontWeight: '600',
                                        textAlign: 'center'
                                    }, children: weekData.assigned }), _jsx("div", { style: {
                                        color: weekData.open > 0 ? '#ef4444' : '#22c55e',
                                        fontWeight: '600',
                                        textAlign: 'center'
                                    }, children: weekData.open }), _jsxs("div", { style: {
                                        color: successRate >= 80 ? '#22c55e' : successRate >= 60 ? '#f59e0b' : '#ef4444',
                                        fontWeight: '600',
                                        textAlign: 'center'
                                    }, children: [successRate, "%"] }), _jsx("div", { style: { textAlign: 'center' }, children: _jsx("button", { onClick: () => onDownloadWeek(week), style: {
                                            background: 'rgba(34,197,94,0.2)',
                                            border: '1px solid rgba(34,197,94,0.3)',
                                            color: '#22c55e',
                                            padding: '4px 8px',
                                            borderRadius: '6px',
                                            cursor: 'pointer',
                                            fontSize: '12px'
                                        }, children: "\uD83D\uDCE5 CSV" }) })] }, week));
                    })] })] }));
}
