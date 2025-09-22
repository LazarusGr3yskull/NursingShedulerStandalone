import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useState, useEffect } from 'react';
import { dryRunAssign, commitAssign } from '../engine/assign';
import { mondaysCoveringMonth, nextMonth, isoWeek, pad2 } from '../engine/dateFns';
import { assignLogger, debugLogger, uiLogger } from '../lib/logger';
export default function RotaPage({ nurses, demand, lastRota, setLastRota }) {
    const [selectedMonth, setSelectedMonth] = useState(nextMonth());
    const [selectedWeek, setSelectedWeek] = useState('');
    const [showAssignModal, setShowAssignModal] = useState(false);
    const [selectedSlot, setSelectedSlot] = useState(null);
    const [selectedNurse, setSelectedNurse] = useState('');
    const [dryRunResult, setDryRunResult] = useState(null);
    useEffect(() => {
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
    const getWeekData = () => {
        if (!selectedWeek)
            return null;
        const weekDemand = demand[selectedWeek] || [];
        const weekRota = lastRota[selectedWeek];
        return {
            demand: weekDemand,
            rota: weekRota?.rota || [],
            report: weekRota?.report || []
        };
    };
    const getAssignContext = () => {
        const weekRota = lastRota[selectedWeek];
        if (!weekRota) {
            return {
                assignedHours: {},
                assignedByDay: {},
                lastShiftByEmail: {},
                nightCount: {},
                workDays: {},
                lateCount: {}
            };
        }
        // Baue Kontext aus bestehender Rota auf
        const context = {
            assignedHours: {},
            assignedByDay: {},
            lastShiftByEmail: {},
            nightCount: {},
            workDays: {},
            lateCount: {}
        };
        weekRota.rota.forEach(row => {
            context.assignedHours[row.nurse_email] = (context.assignedHours[row.nurse_email] || 0) + row.hours;
            if (!context.assignedByDay[row.date]) {
                context.assignedByDay[row.date] = {};
            }
            context.assignedByDay[row.date][row.nurse_email] = true;
            if (!context.workDays[row.nurse_email]) {
                context.workDays[row.nurse_email] = {};
            }
            context.workDays[row.nurse_email][row.date] = true;
            if (row.shift === 'Nacht') {
                context.nightCount[row.nurse_email] = (context.nightCount[row.nurse_email] || 0) + 1;
            }
            if (row.shift === 'Spät') {
                context.lateCount[row.nurse_email] = (context.lateCount[row.nurse_email] || 0) + 1;
            }
            context.lastShiftByEmail[row.nurse_email] = {
                date: row.date,
                shift: row.shift
            };
        });
        return context;
    };
    const handleAssignClick = (demand, slot) => {
        debugLogger.functionCall('handleAssignClick', [demand, slot]);
        uiLogger.buttonClick('assign', { demand, slot });
        setSelectedSlot({ demand, slot });
        setSelectedNurse('');
        setDryRunResult(null);
        setShowAssignModal(true);
        debugLogger.functionReturn('handleAssignClick', 'modal opened');
    };
    const handleNurseSelect = (nurseEmail) => {
        debugLogger.functionCall('handleNurseSelect', [nurseEmail]);
        uiLogger.buttonClick('nurseSelect', { nurseEmail });
        setSelectedNurse(nurseEmail);
        if (!selectedSlot) {
            debugLogger.functionReturn('handleNurseSelect', 'no selected slot');
            return;
        }
        const nurse = nurses.find(n => n.email === nurseEmail);
        if (!nurse) {
            debugLogger.functionReturn('handleNurseSelect', 'nurse not found');
            return;
        }
        assignLogger.try(nurseEmail, selectedSlot.demand);
        debugLogger.functionCall('getAssignContext', []);
        const context = getAssignContext();
        debugLogger.functionReturn('getAssignContext', context);
        debugLogger.functionCall('dryRunAssign', [nurse, selectedSlot.demand, context]);
        const result = dryRunAssign(nurse, selectedSlot.demand, context);
        debugLogger.functionReturn('dryRunAssign', result);
        setDryRunResult(result);
        if (result.ok) {
            assignLogger.ok(nurseEmail, selectedSlot.demand);
            debugLogger.functionReturn('handleNurseSelect', 'dry run success');
        }
        else {
            assignLogger.fail(nurseEmail, selectedSlot.demand, result.reasons.map(r => r.reason));
            debugLogger.functionReturn('handleNurseSelect', 'dry run failed');
        }
    };
    const handleCommitAssign = () => {
        debugLogger.functionCall('handleCommitAssign', [selectedSlot, selectedNurse, dryRunResult]);
        uiLogger.buttonClick('commitAssign', { selectedSlot, selectedNurse });
        if (!selectedSlot || !selectedNurse || !dryRunResult?.ok) {
            debugLogger.functionReturn('handleCommitAssign', 'invalid state');
            return;
        }
        const nurse = nurses.find(n => n.email === selectedNurse);
        if (!nurse) {
            debugLogger.functionReturn('handleCommitAssign', 'nurse not found');
            return;
        }
        debugLogger.functionCall('getAssignContext', []);
        const context = getAssignContext();
        debugLogger.functionReturn('getAssignContext', context);
        const weekRota = lastRota[selectedWeek] || { assigned: 0, open: 0, rota: [], report: [] };
        const newRota = [...weekRota.rota];
        debugLogger.functionCall('commitAssign', [nurse, selectedSlot.demand, selectedSlot.slot, context, newRota]);
        commitAssign(nurse, selectedSlot.demand, selectedSlot.slot, context, newRota);
        debugLogger.functionReturn('commitAssign', 'success');
        // Aktualisiere Rota
        const updatedRota = {
            ...weekRota,
            assigned: newRota.length,
            rota: newRota
        };
        debugLogger.functionCall('setLastRota', [{ ...lastRota, [selectedWeek]: updatedRota }]);
        setLastRota({
            ...lastRota,
            [selectedWeek]: updatedRota
        });
        debugLogger.functionReturn('setLastRota', 'success');
        setShowAssignModal(false);
        setSelectedSlot(null);
        setSelectedNurse('');
        setDryRunResult(null);
        debugLogger.functionReturn('handleCommitAssign', 'success');
    };
    const getCoverageStats = () => {
        const weekData = getWeekData();
        if (!weekData)
            return { totalNeeded: 0, totalAssigned: 0, coverage: 0 };
        const totalNeeded = weekData.demand.reduce((sum, d) => sum + d.needed, 0);
        const totalAssigned = weekData.rota.length;
        const coverage = totalNeeded > 0 ? Math.round((totalAssigned / totalNeeded) * 100) : 0;
        return { totalNeeded, totalAssigned, coverage };
    };
    const availableWeeks = getAvailableWeeks();
    const weekData = getWeekData();
    const stats = getCoverageStats();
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
                        }, children: [_jsx("h2", { style: { margin: 0, fontSize: '20px', fontWeight: '600' }, children: "\uD83D\uDCC5 Dienstplan (Rota)" }), _jsx("div", { style: { display: 'flex', gap: '12px', alignItems: 'center' }, children: _jsx("select", { value: `${selectedMonth.year}-${selectedMonth.month + 1}`, onChange: (e) => {
                                        const [year, month] = e.target.value.split('-').map(Number);
                                        setSelectedMonth({ year, month: month - 1 });
                                        setSelectedWeek('');
                                    }, style: {
                                        background: 'rgba(255,255,255,0.95)',
                                        border: '1px solid rgba(255,255,255,0.5)',
                                        color: '#333',
                                        padding: '8px 12px',
                                        borderRadius: '8px',
                                        fontSize: '14px',
                                        fontWeight: '500'
                                    }, children: Array.from({ length: 12 }, (_, i) => {
                                        const date = new Date(selectedMonth.year, i, 1);
                                        return (_jsx("option", { value: `${selectedMonth.year}-${i + 1}`, children: date.toLocaleDateString('de-DE', { month: 'long', year: 'numeric' }) }, i));
                                    }) }) })] }), _jsx("div", { style: {
                            display: 'flex',
                            gap: '12px',
                            marginBottom: '24px',
                            flexWrap: 'wrap'
                        }, children: _jsxs("select", { value: selectedWeek, onChange: (e) => setSelectedWeek(e.target.value), style: {
                                background: 'rgba(255,255,255,0.95)',
                                border: '1px solid rgba(255,255,255,0.5)',
                                color: '#333',
                                padding: '8px 12px',
                                borderRadius: '8px',
                                fontSize: '14px',
                                fontWeight: '500',
                                minWidth: '200px'
                            }, children: [_jsx("option", { value: "", children: "Woche ausw\u00E4hlen..." }), availableWeeks.map(week => (_jsx("option", { value: week.monday, children: week.label }, week.monday)))] }) }), _jsxs("div", { style: {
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
                                }, children: [_jsx("div", { style: { fontSize: '24px', fontWeight: '600', color: '#22c55e' }, children: stats.totalAssigned }), _jsx("div", { style: { fontSize: '14px', opacity: 0.8 }, children: "Zugewiesen" })] }), _jsxs("div", { style: {
                                    background: 'rgba(59,130,246,0.1)',
                                    border: '1px solid rgba(59,130,246,0.3)',
                                    borderRadius: '12px',
                                    padding: '16px',
                                    textAlign: 'center'
                                }, children: [_jsx("div", { style: { fontSize: '24px', fontWeight: '600', color: '#3b82f6' }, children: stats.totalNeeded }), _jsx("div", { style: { fontSize: '14px', opacity: 0.8 }, children: "Ben\u00F6tigt" })] }), _jsxs("div", { style: {
                                    background: stats.coverage >= 80 ? 'rgba(34,197,94,0.1)' :
                                        stats.coverage >= 60 ? 'rgba(245,158,11,0.1)' :
                                            'rgba(239,68,68,0.1)',
                                    border: stats.coverage >= 80 ? '1px solid rgba(34,197,94,0.3)' :
                                        stats.coverage >= 60 ? '1px solid rgba(245,158,11,0.3)' :
                                            '1px solid rgba(239,68,68,0.3)',
                                    borderRadius: '12px',
                                    padding: '16px',
                                    textAlign: 'center'
                                }, children: [_jsxs("div", { style: {
                                            fontSize: '24px',
                                            fontWeight: '600',
                                            color: stats.coverage >= 80 ? '#22c55e' :
                                                stats.coverage >= 60 ? '#f59e0b' : '#ef4444'
                                        }, children: [stats.coverage, "%"] }), _jsx("div", { style: { fontSize: '14px', opacity: 0.8 }, children: "Deckung" })] })] })] }), weekData && (_jsxs("div", { style: {
                    background: 'rgba(255,255,255,0.1)',
                    borderRadius: '16px',
                    padding: '24px',
                    backdropFilter: 'blur(10px)',
                    border: '1px solid rgba(255,255,255,0.2)'
                }, children: [_jsxs("h3", { style: { margin: '0 0 24px 0', fontSize: '18px', fontWeight: '600' }, children: ["\uD83D\uDCCB Woche ", selectedWeek, " - ", new Date(selectedWeek).toLocaleDateString('de-DE')] }), _jsx("div", { style: {
                            display: 'grid',
                            gap: '16px'
                        }, children: weekData.demand.map((demandRow, demandIndex) => {
                            const assignedForThisDemand = weekData.rota.filter(r => r.date === demandRow.date && r.shift === demandRow.shift);
                            const openSlots = demandRow.needed - assignedForThisDemand.length;
                            return (_jsxs("div", { style: {
                                    background: 'rgba(255,255,255,0.05)',
                                    borderRadius: '12px',
                                    padding: '16px',
                                    border: '1px solid rgba(255,255,255,0.1)'
                                }, children: [_jsxs("div", { style: {
                                            display: 'flex',
                                            justifyContent: 'space-between',
                                            alignItems: 'center',
                                            marginBottom: '12px'
                                        }, children: [_jsxs("div", { children: [_jsxs("div", { style: { fontSize: '16px', fontWeight: '600' }, children: [new Date(demandRow.date).toLocaleDateString('de-DE'), " - ", demandRow.shift] }), _jsxs("div", { style: { fontSize: '14px', opacity: 0.8 }, children: [demandRow.start_time, " - ", demandRow.end_time, " | ", demandRow.unit_name, " | ", demandRow.required_skill.join(', ')] })] }), _jsxs("div", { style: {
                                                    display: 'flex',
                                                    gap: '8px',
                                                    alignItems: 'center'
                                                }, children: [_jsxs("div", { style: {
                                                            background: 'rgba(34,197,94,0.2)',
                                                            color: '#22c55e',
                                                            padding: '4px 8px',
                                                            borderRadius: '12px',
                                                            fontSize: '12px',
                                                            fontWeight: '600'
                                                        }, children: [assignedForThisDemand.length, "/", demandRow.needed] }), openSlots > 0 && (_jsx("button", { onClick: () => handleAssignClick(demandRow, assignedForThisDemand.length + 1), style: {
                                                            background: 'rgba(34,197,94,0.2)',
                                                            border: '1px solid rgba(34,197,94,0.3)',
                                                            color: '#22c55e',
                                                            padding: '6px 12px',
                                                            borderRadius: '8px',
                                                            cursor: 'pointer',
                                                            fontSize: '12px',
                                                            fontWeight: '500'
                                                        }, children: "+ Zuweisen" }))] })] }), _jsxs("div", { style: {
                                            display: 'grid',
                                            gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
                                            gap: '8px'
                                        }, children: [assignedForThisDemand.map((rotaRow, index) => (_jsxs("div", { style: {
                                                    background: 'rgba(255,255,255,0.1)',
                                                    padding: '8px 12px',
                                                    borderRadius: '8px',
                                                    fontSize: '14px'
                                                }, children: [_jsx("div", { style: { fontWeight: '500' }, children: rotaRow.nurse_name }), _jsxs("div", { style: { fontSize: '12px', opacity: 0.8 }, children: [rotaRow.hours, "h | ", rotaRow.pref_match ? '✓' : '✗', " Pr\u00E4f"] })] }, index))), Array.from({ length: openSlots }, (_, index) => (_jsx("div", { style: {
                                                    background: 'rgba(239,68,68,0.1)',
                                                    border: '1px dashed rgba(239,68,68,0.3)',
                                                    padding: '8px 12px',
                                                    borderRadius: '8px',
                                                    fontSize: '14px',
                                                    color: '#ef4444',
                                                    textAlign: 'center'
                                                }, children: "Offen" }, `open-${index}`)))] })] }, demandIndex));
                        }) })] })), showAssignModal && selectedSlot && (_jsx("div", { style: {
                    position: 'fixed',
                    top: 0,
                    left: 0,
                    right: 0,
                    bottom: 0,
                    background: 'rgba(0,0,0,0.8)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    zIndex: 1000
                }, children: _jsxs("div", { style: {
                        background: 'rgba(255,255,255,0.1)',
                        borderRadius: '16px',
                        padding: '24px',
                        maxWidth: '500px',
                        width: '90%',
                        backdropFilter: 'blur(10px)',
                        border: '1px solid rgba(255,255,255,0.2)'
                    }, children: [_jsx("h3", { style: { margin: '0 0 16px 0', fontSize: '18px', fontWeight: '600' }, children: "Schicht zuweisen" }), _jsxs("div", { style: { marginBottom: '16px' }, children: [_jsxs("div", { style: { fontSize: '14px', opacity: 0.8, marginBottom: '8px' }, children: [new Date(selectedSlot.demand.date).toLocaleDateString('de-DE'), " - ", selectedSlot.demand.shift] }), _jsxs("div", { style: { fontSize: '14px', opacity: 0.8 }, children: [selectedSlot.demand.start_time, " - ", selectedSlot.demand.end_time, " | ", selectedSlot.demand.unit_name] })] }), _jsxs("div", { style: { marginBottom: '16px' }, children: [_jsx("label", { style: { display: 'block', marginBottom: '8px', fontSize: '14px', fontWeight: '500' }, children: "Pflegekraft ausw\u00E4hlen:" }), _jsxs("select", { value: selectedNurse, onChange: (e) => handleNurseSelect(e.target.value), style: {
                                        background: 'rgba(255,255,255,0.95)',
                                        border: '1px solid rgba(255,255,255,0.5)',
                                        color: '#333',
                                        padding: '8px 12px',
                                        borderRadius: '8px',
                                        fontSize: '14px',
                                        fontWeight: '500',
                                        width: '100%'
                                    }, children: [_jsx("option", { value: "", children: "Pflegekraft w\u00E4hlen..." }), nurses.filter(n => n.active).map(nurse => (_jsxs("option", { value: nurse.email, children: [nurse.name, " (", nurse.role, ") - ", nurse.unit] }, nurse.email)))] })] }), dryRunResult && (_jsx("div", { style: {
                                background: dryRunResult.ok ? 'rgba(34,197,94,0.1)' : 'rgba(239,68,68,0.1)',
                                border: dryRunResult.ok ? '1px solid rgba(34,197,94,0.3)' : '1px solid rgba(239,68,68,0.3)',
                                borderRadius: '8px',
                                padding: '12px',
                                marginBottom: '16px'
                            }, children: dryRunResult.ok ? (_jsxs("div", { style: { color: '#22c55e', fontSize: '14px' }, children: ["\u2705 Regeln erf\u00FCllt - Zuweisung m\u00F6glich", _jsxs("div", { style: { fontSize: '12px', opacity: 0.8, marginTop: '4px' }, children: [dryRunResult.hours, "h | ", dryRunResult.prefMatch ? 'Präferenz erfüllt' : 'Keine Präferenz'] })] })) : (_jsxs("div", { style: { color: '#ef4444', fontSize: '14px' }, children: ["\u274C Regeln verletzt:", _jsx("ul", { style: { margin: '8px 0 0 0', paddingLeft: '20px', fontSize: '12px' }, children: dryRunResult.reasons.map((reason, index) => (_jsxs("li", { children: [reason.reason, reason.details && _jsx("div", { style: { opacity: 0.8 }, children: reason.details })] }, index))) })] })) })), _jsxs("div", { style: {
                                display: 'flex',
                                gap: '12px',
                                justifyContent: 'flex-end'
                            }, children: [_jsx("button", { onClick: () => setShowAssignModal(false), style: {
                                        background: 'rgba(255,255,255,0.1)',
                                        border: '1px solid rgba(255,255,255,0.3)',
                                        color: '#fff',
                                        padding: '8px 16px',
                                        borderRadius: '8px',
                                        cursor: 'pointer',
                                        fontSize: '14px'
                                    }, children: "Abbrechen" }), dryRunResult?.ok && (_jsx("button", { onClick: handleCommitAssign, style: {
                                        background: 'rgba(34,197,94,0.2)',
                                        border: '1px solid rgba(34,197,94,0.3)',
                                        color: '#22c55e',
                                        padding: '8px 16px',
                                        borderRadius: '8px',
                                        cursor: 'pointer',
                                        fontSize: '14px',
                                        fontWeight: '500'
                                    }, children: "Zuweisen" }))] })] }) }))] }));
}
