import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { useState, useEffect } from 'react';
import { createStandardWeekDemand, createRandomWeekDemand, createMonthDemandStandard, createMonthDemandRandom, ensureUniqueDemandRows } from '../engine/demandTemplates';
import { mondaysCoveringMonth, nextMonth, isoWeek, pad2 } from '../engine/dateFns';
import { demandLogger, debugLogger, uiLogger } from '../lib/logger';
export default function DemandPage({ demand, setDemand }) {
    const [selectedWeek, setSelectedWeek] = useState('');
    const [selectedMonth, setSelectedMonth] = useState(nextMonth());
    useEffect(() => {
        // Lade verfügbare Wochen
        const mondays = mondaysCoveringMonth(selectedMonth.year, selectedMonth.month);
        if (mondays.length > 0 && !selectedWeek) {
            const firstMonday = mondays[0].monday.toISOString().split('T')[0];
            setSelectedWeek(firstMonday);
        }
    }, [selectedMonth, selectedWeek]);
    const getAvailableWeeks = () => {
        const mondays = mondaysCoveringMonth(selectedMonth.year, selectedMonth.month);
        return mondays.map(m => {
            const kw = isoWeek(m.monday);
            const weekId = kw.year + pad2(kw.week);
            return {
                monday: m.monday.toISOString().split('T')[0],
                weekId,
                label: `KW ${pad2(kw.week)}/${kw.year} (${m.monday.toLocaleDateString('de-DE')})`
            };
        });
    };
    const getWeekDemand = (monday) => {
        return demand[monday] || [];
    };
    const setWeekDemand = (monday, weekDemand) => {
        setDemand({ ...demand, [monday]: weekDemand });
    };
    const createStandardDemand = () => {
        if (!selectedWeek)
            return;
        const weekDemand = createStandardWeekDemand(selectedWeek);
        setWeekDemand(selectedWeek, weekDemand);
    };
    const createRandomDemand = () => {
        if (!selectedWeek)
            return;
        const weekDemand = createRandomWeekDemand(selectedWeek);
        setWeekDemand(selectedWeek, weekDemand);
    };
    const clearDemand = () => {
        if (!selectedWeek)
            return;
        setWeekDemand(selectedWeek, []);
    };
    const updateDemandRow = (index, updatedRow) => {
        if (!selectedWeek)
            return;
        const weekDemand = [...getWeekDemand(selectedWeek)];
        weekDemand[index] = updatedRow;
        setWeekDemand(selectedWeek, weekDemand);
    };
    const deleteDemandRow = (index) => {
        if (!selectedWeek)
            return;
        const weekDemand = getWeekDemand(selectedWeek).filter((_, i) => i !== index);
        setWeekDemand(selectedWeek, weekDemand);
    };
    const addDemandRow = () => {
        if (!selectedWeek)
            return;
        const weekDemand = [...getWeekDemand(selectedWeek)];
        const newRow = {
            date: selectedWeek,
            shift: 'Früh',
            start_time: '06:00',
            end_time: '14:00',
            needed: 1,
            required_skill: ['PFK'],
            preferred_skills: [],
            unit_name: 'Tour',
            priority: 'normal',
            break_minutes: 30,
            notes: ''
        };
        weekDemand.push(newRow);
        setWeekDemand(selectedWeek, weekDemand);
    };
    const createMonthDemand = (mode) => {
        const startTime = Date.now();
        debugLogger.functionCall('createMonthDemand', [mode], { selectedMonth });
        uiLogger.buttonClick('monthDemand', { mode, selectedMonth });
        try {
            // Start operation logging
            const opId = demandLogger.monthFill(mode, selectedMonth.year, selectedMonth.month);
            debugLogger.functionCall('mondaysCoveringMonth', [selectedMonth.year, selectedMonth.month]);
            const mondays = mondaysCoveringMonth(selectedMonth.year, selectedMonth.month);
            debugLogger.functionReturn('mondaysCoveringMonth', mondays);
            debugLogger.functionCall('createMonthDemand', [mode, selectedMonth.year, selectedMonth.month]);
            const monthDemand = mode === 'standard'
                ? createMonthDemandStandard(selectedMonth.year, selectedMonth.month)
                : createMonthDemandRandom(selectedMonth.year, selectedMonth.month);
            debugLogger.functionReturn('createMonthDemand', monthDemand);
            debugLogger.functionCall('checkExistingDemand', [demand, selectedMonth]);
            // Prüfe ob bereits Bedarf für den Monat existiert
            const existingDemand = Object.keys(demand).filter(week => {
                const weekDate = new Date(week);
                return weekDate.getFullYear() === selectedMonth.year &&
                    weekDate.getMonth() === selectedMonth.month;
            });
            debugLogger.functionReturn('checkExistingDemand', existingDemand);
            if (existingDemand.length > 0) {
                debugLogger.functionCall('showOverwriteDialog', [existingDemand.length]);
                const overwrite = window.confirm(`Für ${selectedMonth.year}-${selectedMonth.month + 1} existiert bereits Bedarf für ${existingDemand.length} Wochen. ` +
                    `Möchten Sie den bestehenden Bedarf überschreiben oder zusammenführen?`);
                debugLogger.functionReturn('showOverwriteDialog', overwrite);
                if (!overwrite) {
                    demandLogger.monthFillEnd(mode, 0, 0);
                    debugLogger.functionReturn('createMonthDemand', 'cancelled by user');
                    return;
                }
                debugLogger.functionCall('mergeExistingDemand', [existingDemand, monthDemand]);
                // Zusammenführen: Bestehende Wochen beibehalten, neue hinzufügen
                const existingRows = existingDemand.flatMap(week => demand[week] || []);
                const allRows = [...existingRows, ...monthDemand];
                const mergedDemand = ensureUniqueDemandRows(allRows);
                debugLogger.functionReturn('mergeExistingDemand', mergedDemand);
                debugLogger.functionCall('groupDemandByWeeks', [mergedDemand]);
                // Gruppiere nach Wochen
                const groupedDemand = {};
                mergedDemand.forEach(row => {
                    const monday = new Date(row.date);
                    const dayOfWeek = monday.getDay();
                    const daysToMonday = (dayOfWeek + 6) % 7;
                    monday.setDate(monday.getDate() - daysToMonday);
                    const mondayISO = monday.toISOString().split('T')[0];
                    if (!groupedDemand[mondayISO]) {
                        groupedDemand[mondayISO] = [];
                    }
                    groupedDemand[mondayISO].push(row);
                });
                debugLogger.functionReturn('groupDemandByWeeks', groupedDemand);
                debugLogger.functionCall('setDemand', [{ ...demand, ...groupedDemand }]);
                setDemand({ ...demand, ...groupedDemand });
                demandLogger.monthFillEnd(mode, mergedDemand.length, Object.keys(groupedDemand).length);
                debugLogger.functionReturn('setDemand', 'success');
            }
            else {
                debugLogger.functionCall('createNewMonthDemand', [monthDemand]);
                // Neuer Monat: Direkt zuweisen
                const groupedDemand = {};
                monthDemand.forEach(row => {
                    const monday = new Date(row.date);
                    const dayOfWeek = monday.getDay();
                    const daysToMonday = (dayOfWeek + 6) % 7;
                    monday.setDate(monday.getDate() - daysToMonday);
                    const mondayISO = monday.toISOString().split('T')[0];
                    if (!groupedDemand[mondayISO]) {
                        groupedDemand[mondayISO] = [];
                    }
                    groupedDemand[mondayISO].push(row);
                });
                debugLogger.functionReturn('createNewMonthDemand', groupedDemand);
                debugLogger.functionCall('setDemand', [{ ...demand, ...groupedDemand }]);
                setDemand({ ...demand, ...groupedDemand });
                demandLogger.monthFillEnd(mode, monthDemand.length, Object.keys(groupedDemand).length);
                debugLogger.functionReturn('setDemand', 'success');
            }
            debugLogger.performance('createMonthDemand', startTime, { mode, result: 'success' });
            debugLogger.functionReturn('createMonthDemand', 'success');
        }
        catch (error) {
            debugLogger.errorAnalysis(error, { mode, selectedMonth });
            demandLogger.monthFillEnd(mode, 0, 0);
            debugLogger.functionReturn('createMonthDemand', 'error');
            console.error('Fehler bei Monats-Erstellung:', error);
        }
    };
    const availableWeeks = getAvailableWeeks();
    const currentWeekDemand = getWeekDemand(selectedWeek);
    return (_jsx("div", { style: { maxWidth: '1200px', margin: '0 auto' }, children: _jsxs("div", { style: {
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
                    }, children: [_jsx("h2", { style: { margin: 0, fontSize: '20px', fontWeight: '600' }, children: "\uD83D\uDCCB Schichtbedarf planen" }), _jsx("div", { style: { display: 'flex', gap: '12px', alignItems: 'center' }, children: _jsx("select", { value: `${selectedMonth.year}-${selectedMonth.month + 1}`, onChange: (e) => {
                                    const [year, month] = e.target.value.split('-').map(Number);
                                    setSelectedMonth({ year, month: month - 1 });
                                    setSelectedWeek('');
                                }, style: {
                                    background: 'rgba(255,255,255,0.1)',
                                    border: '1px solid rgba(255,255,255,0.3)',
                                    color: '#fff',
                                    padding: '8px 12px',
                                    borderRadius: '8px',
                                    fontSize: '14px'
                                }, children: Array.from({ length: 12 }, (_, i) => {
                                    const date = new Date(selectedMonth.year, i, 1);
                                    return (_jsx("option", { value: `${selectedMonth.year}-${i + 1}`, children: date.toLocaleDateString('de-DE', { month: 'long', year: 'numeric' }) }, i));
                                }) }) })] }), _jsxs("div", { style: {
                        display: 'flex',
                        gap: '12px',
                        marginBottom: '24px',
                        flexWrap: 'wrap',
                        alignItems: 'center'
                    }, children: [_jsx("button", { onClick: () => {
                                uiLogger.buttonClick('monthStandard', { selectedMonth });
                                createMonthDemand('standard');
                            }, style: {
                                background: 'rgba(34,197,94,0.2)',
                                border: '1px solid rgba(34,197,94,0.3)',
                                color: '#22c55e',
                                padding: '12px 20px',
                                borderRadius: '8px',
                                cursor: 'pointer',
                                fontSize: '14px',
                                fontWeight: '600',
                                display: 'flex',
                                alignItems: 'center',
                                gap: '8px'
                            }, children: "\uD83D\uDCC5 Monat (Standard)" }), _jsx("button", { onClick: () => {
                                uiLogger.buttonClick('monthRandom', { selectedMonth });
                                createMonthDemand('random');
                            }, style: {
                                background: 'rgba(59,130,246,0.2)',
                                border: '1px solid rgba(59,130,246,0.3)',
                                color: '#3b82f6',
                                padding: '12px 20px',
                                borderRadius: '8px',
                                cursor: 'pointer',
                                fontSize: '14px',
                                fontWeight: '600',
                                display: 'flex',
                                alignItems: 'center',
                                gap: '8px'
                            }, children: "\uD83C\uDFB2 Monat (Random)" })] }), _jsxs("div", { style: {
                        display: 'flex',
                        gap: '12px',
                        marginBottom: '24px',
                        flexWrap: 'wrap'
                    }, children: [_jsxs("select", { value: selectedWeek, onChange: (e) => setSelectedWeek(e.target.value), style: {
                                background: 'rgba(255,255,255,0.1)',
                                border: '1px solid rgba(255,255,255,0.3)',
                                color: '#fff',
                                padding: '8px 12px',
                                borderRadius: '8px',
                                fontSize: '14px',
                                minWidth: '200px'
                            }, children: [_jsx("option", { value: "", children: "Woche ausw\u00E4hlen..." }), availableWeeks.map(week => (_jsx("option", { value: week.monday, children: week.label }, week.monday)))] }), selectedWeek && (_jsxs(_Fragment, { children: [_jsx("button", { onClick: createStandardDemand, style: {
                                        background: 'rgba(34,197,94,0.2)',
                                        border: '1px solid rgba(34,197,94,0.3)',
                                        color: '#22c55e',
                                        padding: '8px 16px',
                                        borderRadius: '8px',
                                        cursor: 'pointer',
                                        fontSize: '14px',
                                        fontWeight: '500'
                                    }, children: "\uD83D\uDCCB Standard bef\u00FCllen" }), _jsx("button", { onClick: createRandomDemand, style: {
                                        background: 'rgba(59,130,246,0.2)',
                                        border: '1px solid rgba(59,130,246,0.3)',
                                        color: '#3b82f6',
                                        padding: '8px 16px',
                                        borderRadius: '8px',
                                        cursor: 'pointer',
                                        fontSize: '14px',
                                        fontWeight: '500'
                                    }, children: "\uD83C\uDFB2 Random" }), _jsx("button", { onClick: addDemandRow, style: {
                                        background: 'rgba(255,255,255,0.2)',
                                        border: '1px solid rgba(255,255,255,0.3)',
                                        color: '#fff',
                                        padding: '8px 16px',
                                        borderRadius: '8px',
                                        cursor: 'pointer',
                                        fontSize: '14px',
                                        fontWeight: '500'
                                    }, children: "\u2795 Hinzuf\u00FCgen" }), _jsx("button", { onClick: clearDemand, style: {
                                        background: 'rgba(239,68,68,0.2)',
                                        border: '1px solid rgba(239,68,68,0.3)',
                                        color: '#ef4444',
                                        padding: '8px 16px',
                                        borderRadius: '8px',
                                        cursor: 'pointer',
                                        fontSize: '14px',
                                        fontWeight: '500'
                                    }, children: "\uD83D\uDDD1\uFE0F Leeren" })] }))] }), selectedWeek && (_jsxs("div", { style: {
                        background: 'rgba(255,255,255,0.05)',
                        borderRadius: '12px',
                        overflow: 'hidden',
                        border: '1px solid rgba(255,255,255,0.1)'
                    }, children: [_jsxs("div", { style: {
                                display: 'grid',
                                gridTemplateColumns: 'repeat(11, 1fr)',
                                gap: '1px',
                                background: 'rgba(255,255,255,0.1)',
                                padding: '12px',
                                fontSize: '12px',
                                fontWeight: '600',
                                textTransform: 'uppercase',
                                letterSpacing: '0.5px'
                            }, children: [_jsx("div", { children: "Datum" }), _jsx("div", { children: "Schicht" }), _jsx("div", { children: "Start" }), _jsx("div", { children: "Ende" }), _jsx("div", { children: "Anzahl" }), _jsx("div", { children: "Skills" }), _jsx("div", { children: "Unit" }), _jsx("div", { children: "Priorit\u00E4t" }), _jsx("div", { children: "Pause (min)" }), _jsx("div", { children: "Notizen" }), _jsx("div", { children: "Aktionen" })] }), currentWeekDemand.map((row, index) => (_jsx(DemandRowEditor, { row: row, onUpdate: (updatedRow) => updateDemandRow(index, updatedRow), onDelete: () => deleteDemandRow(index) }, index))), currentWeekDemand.length === 0 && (_jsx("div", { style: {
                                padding: '48px',
                                textAlign: 'center',
                                opacity: 0.6
                            }, children: "Kein Bedarf f\u00FCr diese Woche. Klicken Sie auf \"Standard bef\u00FCllen\" oder \"Hinzuf\u00FCgen\"." }))] })), !selectedWeek && (_jsx("div", { style: {
                        padding: '48px',
                        textAlign: 'center',
                        opacity: 0.6
                    }, children: "W\u00E4hlen Sie eine Woche aus, um den Bedarf zu planen." }))] }) }));
}
function DemandRowEditor({ row, onUpdate, onDelete }) {
    const [isEditing, setIsEditing] = useState(false);
    const [editData, setEditData] = useState(row);
    const handleSave = () => {
        onUpdate(editData);
        setIsEditing(false);
    };
    const handleCancel = () => {
        setEditData(row);
        setIsEditing(false);
    };
    if (isEditing) {
        return (_jsxs("div", { style: {
                display: 'grid',
                gridTemplateColumns: 'repeat(11, 1fr)',
                gap: '1px',
                background: 'rgba(255,255,255,0.05)',
                padding: '12px',
                fontSize: '14px',
                alignItems: 'center'
            }, children: [_jsx("input", { type: "date", value: editData.date, onChange: (e) => setEditData({ ...editData, date: e.target.value }), style: {
                        background: 'rgba(255,255,255,0.1)',
                        border: '1px solid rgba(255,255,255,0.3)',
                        color: '#fff',
                        padding: '4px 8px',
                        borderRadius: '4px',
                        fontSize: '12px'
                    } }), _jsxs("select", { value: editData.shift, onChange: (e) => setEditData({ ...editData, shift: e.target.value }), style: {
                        background: 'rgba(255,255,255,0.1)',
                        border: '1px solid rgba(255,255,255,0.3)',
                        color: '#fff',
                        padding: '4px 8px',
                        borderRadius: '4px',
                        fontSize: '12px'
                    }, children: [_jsx("option", { value: "Fr\u00FCh", children: "Fr\u00FCh" }), _jsx("option", { value: "Sp\u00E4t", children: "Sp\u00E4t" }), _jsx("option", { value: "Nacht", children: "Nacht" })] }), _jsx("input", { type: "time", value: editData.start_time, onChange: (e) => setEditData({ ...editData, start_time: e.target.value }), style: {
                        background: 'rgba(255,255,255,0.1)',
                        border: '1px solid rgba(255,255,255,0.3)',
                        color: '#fff',
                        padding: '4px 8px',
                        borderRadius: '4px',
                        fontSize: '12px'
                    } }), _jsx("input", { type: "time", value: editData.end_time, onChange: (e) => setEditData({ ...editData, end_time: e.target.value }), style: {
                        background: 'rgba(255,255,255,0.1)',
                        border: '1px solid rgba(255,255,255,0.3)',
                        color: '#fff',
                        padding: '4px 8px',
                        borderRadius: '4px',
                        fontSize: '12px'
                    } }), _jsx("input", { type: "number", value: editData.needed, onChange: (e) => setEditData({ ...editData, needed: Number(e.target.value) }), min: "0", style: {
                        background: 'rgba(255,255,255,0.1)',
                        border: '1px solid rgba(255,255,255,0.3)',
                        color: '#fff',
                        padding: '4px 8px',
                        borderRadius: '4px',
                        fontSize: '12px'
                    } }), _jsx("input", { type: "text", value: editData.required_skill.join(', '), onChange: (e) => setEditData({
                        ...editData,
                        required_skill: e.target.value.split(',').map(s => s.trim()).filter(Boolean)
                    }), placeholder: "PFK, BLS", style: {
                        background: 'rgba(255,255,255,0.1)',
                        border: '1px solid rgba(255,255,255,0.3)',
                        color: '#fff',
                        padding: '4px 8px',
                        borderRadius: '4px',
                        fontSize: '12px'
                    } }), _jsx("input", { type: "text", value: editData.unit_name, onChange: (e) => setEditData({ ...editData, unit_name: e.target.value }), style: {
                        background: 'rgba(255,255,255,0.1)',
                        border: '1px solid rgba(255,255,255,0.3)',
                        color: '#fff',
                        padding: '4px 8px',
                        borderRadius: '4px',
                        fontSize: '12px'
                    } }), _jsxs("select", { value: editData.priority, onChange: (e) => setEditData({ ...editData, priority: e.target.value }), style: {
                        background: 'rgba(255,255,255,0.1)',
                        border: '1px solid rgba(255,255,255,0.3)',
                        color: '#fff',
                        padding: '4px 8px',
                        borderRadius: '4px',
                        fontSize: '12px'
                    }, children: [_jsx("option", { value: "normal", children: "Normal" }), _jsx("option", { value: "high", children: "Hoch" }), _jsx("option", { value: "low", children: "Niedrig" })] }), _jsx("input", { type: "number", value: editData.break_minutes, onChange: (e) => setEditData({ ...editData, break_minutes: Number(e.target.value) }), min: "0", style: {
                        background: 'rgba(255,255,255,0.1)',
                        border: '1px solid rgba(255,255,255,0.3)',
                        color: '#fff',
                        padding: '4px 8px',
                        borderRadius: '4px',
                        fontSize: '12px'
                    } }), _jsx("input", { type: "text", value: editData.notes, onChange: (e) => setEditData({ ...editData, notes: e.target.value }), placeholder: "Notizen", style: {
                        background: 'rgba(255,255,255,0.1)',
                        border: '1px solid rgba(255,255,255,0.3)',
                        color: '#fff',
                        padding: '4px 8px',
                        borderRadius: '4px',
                        fontSize: '12px'
                    } }), _jsxs("div", { style: { display: 'flex', gap: '4px' }, children: [_jsx("button", { onClick: handleSave, style: {
                                background: 'rgba(34,197,94,0.2)',
                                border: '1px solid rgba(34,197,94,0.3)',
                                color: '#22c55e',
                                padding: '4px 8px',
                                borderRadius: '4px',
                                cursor: 'pointer',
                                fontSize: '12px'
                            }, children: "\u2713" }), _jsx("button", { onClick: handleCancel, style: {
                                background: 'rgba(239,68,68,0.2)',
                                border: '1px solid rgba(239,68,68,0.3)',
                                color: '#ef4444',
                                padding: '4px 8px',
                                borderRadius: '4px',
                                cursor: 'pointer',
                                fontSize: '12px'
                            }, children: "\u2717" })] })] }));
    }
    return (_jsxs("div", { style: {
            display: 'grid',
            gridTemplateColumns: 'repeat(11, 1fr)',
            gap: '1px',
            background: 'rgba(255,255,255,0.02)',
            padding: '12px',
            fontSize: '14px',
            alignItems: 'center'
        }, children: [_jsx("div", { children: new Date(row.date).toLocaleDateString('de-DE') }), _jsx("div", { style: {
                    background: 'rgba(255,255,255,0.1)',
                    padding: '2px 8px',
                    borderRadius: '12px',
                    fontSize: '12px',
                    textAlign: 'center'
                }, children: row.shift }), _jsx("div", { children: row.start_time }), _jsx("div", { children: row.end_time }), _jsx("div", { style: { textAlign: 'center', fontWeight: '600' }, children: row.needed }), _jsx("div", { style: { fontSize: '12px' }, children: row.required_skill.join(', ') }), _jsx("div", { children: row.unit_name }), _jsx("div", { style: {
                    background: row.priority === 'high' ? 'rgba(239,68,68,0.2)' :
                        row.priority === 'low' ? 'rgba(34,197,94,0.2)' :
                            'rgba(255,255,255,0.1)',
                    color: row.priority === 'high' ? '#ef4444' :
                        row.priority === 'low' ? '#22c55e' : '#fff',
                    padding: '2px 8px',
                    borderRadius: '12px',
                    fontSize: '12px',
                    textAlign: 'center'
                }, children: row.priority }), _jsx("div", { style: { textAlign: 'center' }, children: row.break_minutes }), _jsx("div", { style: { fontSize: '12px', opacity: 0.8 }, children: row.notes || '-' }), _jsxs("div", { style: { display: 'flex', gap: '4px' }, children: [_jsx("button", { onClick: () => setIsEditing(true), style: {
                            background: 'rgba(59,130,246,0.2)',
                            border: '1px solid rgba(59,130,246,0.3)',
                            color: '#3b82f6',
                            padding: '4px 8px',
                            borderRadius: '4px',
                            cursor: 'pointer',
                            fontSize: '12px'
                        }, children: "\u270F\uFE0F" }), _jsx("button", { onClick: onDelete, style: {
                            background: 'rgba(239,68,68,0.2)',
                            border: '1px solid rgba(239,68,68,0.3)',
                            color: '#ef4444',
                            padding: '4px 8px',
                            borderRadius: '4px',
                            cursor: 'pointer',
                            fontSize: '12px'
                        }, children: "\uD83D\uDDD1\uFE0F" })] })] }));
}
