import React, { useState, useEffect } from 'react';
import { Nurse, DemandRow, WeekResult, RotaRow } from '../engine/types';
import { 
  dryRunAssign, 
  commitAssign, 
  commitRemove, 
  dryRunSwap, 
  commitSwap, 
  undo, 
  redo, 
  DryRunResult, 
  AssignContext 
} from '../engine/assign';
import { mondaysCoveringMonth, nextMonth, isoWeek, pad2 } from '../engine/dateFns';
import { assignLogger, rotaLogger, debugLogger, uiLogger } from '../lib/logger';

interface RotaPageProps {
  nurses: Nurse[];
  demand: Record<string, DemandRow[]>;
  lastRota: Record<string, WeekResult>;
  setLastRota: (rota: Record<string, WeekResult>) => void;
}

export default function RotaPage({ nurses, demand, lastRota, setLastRota }: RotaPageProps) {
  const [selectedMonth, setSelectedMonth] = useState<{ year: number; month: number }>(nextMonth());
  const [selectedWeek, setSelectedWeek] = useState<string>('');
  const [showAssignModal, setShowAssignModal] = useState(false);
  const [selectedSlot, setSelectedSlot] = useState<{ demand: DemandRow; slot: number } | null>(null);
  const [selectedNurse, setSelectedNurse] = useState<string>('');
  const [dryRunResult, setDryRunResult] = useState<DryRunResult | null>(null);
  
  // Swap functionality
  const [swapMode, setSwapMode] = useState(false);
  const [selectedForSwap, setSelectedForSwap] = useState<string | null>(null);
  const [swapDryRunResult, setSwapDryRunResult] = useState<{ ok: boolean; reasons: any[] } | null>(null);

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
    if (!selectedWeek) return null;
    
    const weekDemand = demand[selectedWeek] || [];
    const weekRota = lastRota[selectedWeek];
    
    return {
      demand: weekDemand,
      rota: weekRota?.rota || [],
      report: weekRota?.report || []
    };
  };

  const getAssignContext = (): AssignContext => {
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
    const context: AssignContext = {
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

  const handleAssignClick = (demand: DemandRow, slot: number) => {
    debugLogger.functionCall('handleAssignClick', [demand, slot]);
    uiLogger.buttonClick('assign', { demand, slot });
    
    // Prüfe, ob bereits genug Personen zugewiesen sind
    const weekData = getWeekData();
    if (weekData) {
      const assignedForThisDemand = weekData.rota.filter(r => 
        r.date === demand.date && r.shift === demand.shift
      );
      if (assignedForThisDemand.length >= demand.needed) {
        alert('Diese Schicht ist bereits vollständig besetzt!');
        return;
      }
    }
    
    setSelectedSlot({ demand, slot });
    setSelectedNurse('');
    setDryRunResult(null);
    setShowAssignModal(true);
    
    debugLogger.functionReturn('handleAssignClick', 'modal opened');
  };

  const handleNurseSelect = (nurseEmail: string) => {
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
    } else {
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

  const handleRemoveAssignment = (assignmentId: string) => {
    debugLogger.functionCall('handleRemoveAssignment', [assignmentId]);
    uiLogger.buttonClick('removeAssignment', { assignmentId });
    
    if (!window.confirm('Zuweisung wirklich entfernen?')) {
      debugLogger.functionReturn('handleRemoveAssignment', 'cancelled');
      return;
    }
    
    const context = getAssignContext();
    const weekRota = lastRota[selectedWeek] || { assigned: 0, open: 0, rota: [], report: [] };
    const newRota = [...weekRota.rota];
    
    const result = commitRemove(assignmentId, context, newRota);
    
    if (result.success) {
      const updatedRota = {
        ...weekRota,
        assigned: newRota.length,
        rota: newRota
      };
      
      setLastRota({
        ...lastRota,
        [selectedWeek]: updatedRota
      });
      
      debugLogger.functionReturn('handleRemoveAssignment', 'success');
    } else {
      alert(`Fehler beim Entfernen: ${result.message}`);
      debugLogger.functionReturn('handleRemoveAssignment', 'failed');
    }
  };

  const handleSwapClick = (assignmentId: string) => {
    debugLogger.functionCall('handleSwapClick', [assignmentId]);
    uiLogger.buttonClick('swapClick', { assignmentId });
    
    if (!swapMode) {
      setSwapMode(true);
      setSelectedForSwap(assignmentId);
      setSwapDryRunResult(null);
      debugLogger.functionReturn('handleSwapClick', 'swap mode enabled');
    } else if (selectedForSwap === assignmentId) {
      setSwapMode(false);
      setSelectedForSwap(null);
      setSwapDryRunResult(null);
      debugLogger.functionReturn('handleSwapClick', 'swap mode disabled');
    } else {
      // Try swap
      const context = getAssignContext();
      const weekRota = lastRota[selectedWeek] || { assigned: 0, open: 0, rota: [], report: [] };
      
      const dryRun = dryRunSwap(selectedForSwap!, assignmentId, context, weekRota.rota);
      setSwapDryRunResult(dryRun);
      
      if (dryRun.ok) {
        if (window.confirm('Tausch bestätigen?')) {
          const swapResult = commitSwap(selectedForSwap!, assignmentId, context, weekRota.rota);
          
          if (swapResult.success) {
            const updatedRota = {
              ...weekRota,
              rota: weekRota.rota
            };
            
            setLastRota({
              ...lastRota,
              [selectedWeek]: updatedRota
            });
            
            setSwapMode(false);
            setSelectedForSwap(null);
            setSwapDryRunResult(null);
            debugLogger.functionReturn('handleSwapClick', 'swap success');
          } else {
            alert(`Fehler beim Tauschen: ${swapResult.message}`);
            debugLogger.functionReturn('handleSwapClick', 'swap failed');
          }
        }
      } else {
        debugLogger.functionReturn('handleSwapClick', 'swap dry run failed');
      }
    }
  };

  const handleUndo = () => {
    debugLogger.functionCall('handleUndo', []);
    uiLogger.buttonClick('undo', {});
    
    const operation = undo();
    if (operation) {
      // TODO: Implement undo logic based on operation type
      debugLogger.functionReturn('handleUndo', 'success');
    } else {
      debugLogger.functionReturn('handleUndo', 'no operations');
    }
  };

  const handleRedo = () => {
    debugLogger.functionCall('handleRedo', []);
    uiLogger.buttonClick('redo', {});
    
    const operation = redo();
    if (operation) {
      // TODO: Implement redo logic based on operation type
      debugLogger.functionReturn('handleRedo', 'success');
    } else {
      debugLogger.functionReturn('handleRedo', 'no operations');
    }
  };

  const getCoverageStats = () => {
    const weekData = getWeekData();
    if (!weekData) return { totalNeeded: 0, totalAssigned: 0, coverage: 0 };
    
    const totalNeeded = weekData.demand.reduce((sum, d) => sum + d.needed, 0);
    
    // Zähle tatsächlich zugewiesene Slots pro Demand (max. benötigte Anzahl)
    let totalAssigned = 0;
    weekData.demand.forEach(demandRow => {
      const assignedForThisDemand = weekData.rota.filter(r => 
        r.date === demandRow.date && r.shift === demandRow.shift
      );
      // Zähle nur bis zur benötigten Anzahl, um Überbesetzungen nicht zu berücksichtigen
      totalAssigned += Math.min(assignedForThisDemand.length, demandRow.needed);
    });
    
    const coverage = totalNeeded > 0 ? Math.round((totalAssigned / totalNeeded) * 100) : 0;
    
    return { totalNeeded, totalAssigned, coverage };
  };

  const availableWeeks = getAvailableWeeks();
  const weekData = getWeekData();
  const stats = getCoverageStats();

  return (
    <div style={{ maxWidth: '1200px', margin: '0 auto' }}>
      <div style={{
        background: 'rgba(255,255,255,0.1)',
        borderRadius: '16px',
        padding: '24px',
        marginBottom: '24px',
        backdropFilter: 'blur(10px)',
        border: '1px solid rgba(255,255,255,0.2)'
      }}>
        <div style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          marginBottom: '24px'
        }}>
          <h2 style={{ margin: 0, fontSize: '20px', fontWeight: '600' }}>
            📅 Dienstplan (Rota)
          </h2>
          <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
            <button
              onClick={handleUndo}
              style={{
                background: 'rgba(255,255,255,0.1)',
                border: '1px solid rgba(255,255,255,0.3)',
                color: '#fff',
                padding: '8px 12px',
                borderRadius: '8px',
                cursor: 'pointer',
                fontSize: '14px',
                fontWeight: '500'
              }}
              title="Rückgängig"
            >
              ↶ Undo
            </button>
            <button
              onClick={handleRedo}
              style={{
                background: 'rgba(255,255,255,0.1)',
                border: '1px solid rgba(255,255,255,0.3)',
                color: '#fff',
                padding: '8px 12px',
                borderRadius: '8px',
                cursor: 'pointer',
                fontSize: '14px',
                fontWeight: '500'
              }}
              title="Wiederholen"
            >
              ↷ Redo
            </button>
            <select
              value={`${selectedMonth.year}-${selectedMonth.month + 1}`}
              onChange={(e) => {
                const [year, month] = e.target.value.split('-').map(Number);
                setSelectedMonth({ year, month: month - 1 });
                setSelectedWeek('');
              }}
              style={{
                background: 'rgba(255,255,255,0.95)',
                border: '1px solid rgba(255,255,255,0.5)',
                color: '#333',
                padding: '8px 12px',
                borderRadius: '8px',
                fontSize: '14px',
                fontWeight: '500'
              }}
            >
              {Array.from({ length: 12 }, (_, i) => {
                const date = new Date(selectedMonth.year, i, 1);
                return (
                  <option key={i} value={`${selectedMonth.year}-${i + 1}`}>
                    {date.toLocaleDateString('de-DE', { month: 'long', year: 'numeric' })}
                  </option>
                );
              })}
            </select>
          </div>
        </div>

        <div style={{
          display: 'flex',
          gap: '12px',
          marginBottom: '24px',
          flexWrap: 'wrap'
        }}>
          <select
            value={selectedWeek}
            onChange={(e) => setSelectedWeek(e.target.value)}
            style={{
              background: 'rgba(255,255,255,0.95)',
              border: '1px solid rgba(255,255,255,0.5)',
              color: '#333',
              padding: '8px 12px',
              borderRadius: '8px',
              fontSize: '14px',
              fontWeight: '500',
              minWidth: '200px'
            }}
          >
            <option value="">Woche auswählen...</option>
            {availableWeeks.map(week => (
              <option key={week.monday} value={week.monday}>
                {week.label}
              </option>
            ))}
          </select>
        </div>

        {/* Coverage Stats */}
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))',
          gap: '16px',
          marginBottom: '24px'
        }}>
          <div style={{
            background: 'rgba(34,197,94,0.1)',
            border: '1px solid rgba(34,197,94,0.3)',
            borderRadius: '12px',
            padding: '16px',
            textAlign: 'center'
          }}>
            <div style={{ fontSize: '24px', fontWeight: '600', color: '#22c55e' }}>
              {stats.totalAssigned}
            </div>
            <div style={{ fontSize: '14px', opacity: 0.8 }}>
              Zugewiesen
            </div>
          </div>
          
          <div style={{
            background: 'rgba(59,130,246,0.1)',
            border: '1px solid rgba(59,130,246,0.3)',
            borderRadius: '12px',
            padding: '16px',
            textAlign: 'center'
          }}>
            <div style={{ fontSize: '24px', fontWeight: '600', color: '#3b82f6' }}>
              {stats.totalNeeded}
            </div>
            <div style={{ fontSize: '14px', opacity: 0.8 }}>
              Benötigt
            </div>
          </div>
          
          <div style={{
            background: stats.coverage >= 80 ? 'rgba(34,197,94,0.1)' : 
                       stats.coverage >= 60 ? 'rgba(245,158,11,0.1)' : 
                       'rgba(239,68,68,0.1)',
            border: stats.coverage >= 80 ? '1px solid rgba(34,197,94,0.3)' : 
                    stats.coverage >= 60 ? '1px solid rgba(245,158,11,0.3)' : 
                    '1px solid rgba(239,68,68,0.3)',
            borderRadius: '12px',
            padding: '16px',
            textAlign: 'center'
          }}>
            <div style={{ 
              fontSize: '24px', 
              fontWeight: '600', 
              color: stats.coverage >= 80 ? '#22c55e' : 
                     stats.coverage >= 60 ? '#f59e0b' : '#ef4444'
            }}>
              {stats.coverage}%
            </div>
            <div style={{ fontSize: '14px', opacity: 0.8 }}>
              Deckung
            </div>
          </div>
        </div>
      </div>

      {/* Rota Display */}
      {weekData && (
        <div style={{
          background: 'rgba(255,255,255,0.1)',
          borderRadius: '16px',
          padding: '24px',
          backdropFilter: 'blur(10px)',
          border: '1px solid rgba(255,255,255,0.2)'
        }}>
          <h3 style={{ margin: '0 0 24px 0', fontSize: '18px', fontWeight: '600' }}>
            📋 Woche {selectedWeek} - {new Date(selectedWeek).toLocaleDateString('de-DE')}
          </h3>

          <div style={{
            display: 'grid',
            gap: '16px'
          }}>
            {weekData.demand.map((demandRow, demandIndex) => {
              const assignedForThisDemand = weekData.rota.filter(r => 
                r.date === demandRow.date && r.shift === demandRow.shift
              );
              const openSlots = demandRow.needed - assignedForThisDemand.length;
              
              return (
                <div key={demandIndex} style={{
                  background: 'rgba(255,255,255,0.05)',
                  borderRadius: '12px',
                  padding: '16px',
                  border: '1px solid rgba(255,255,255,0.1)'
                }}>
                  <div style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    marginBottom: '12px'
                  }}>
                    <div>
                      <div style={{ fontSize: '16px', fontWeight: '600' }}>
                        {new Date(demandRow.date).toLocaleDateString('de-DE')} - {demandRow.shift}
                      </div>
                      <div style={{ fontSize: '14px', opacity: 0.8 }}>
                        {demandRow.start_time} - {demandRow.end_time} | {demandRow.unit_name} | {demandRow.required_skill.join(', ')}
                      </div>
                    </div>
                    <div style={{
                      display: 'flex',
                      gap: '8px',
                      alignItems: 'center'
                    }}>
                      <div style={{
                        background: 'rgba(34,197,94,0.2)',
                        color: '#22c55e',
                        padding: '4px 8px',
                        borderRadius: '12px',
                        fontSize: '12px',
                        fontWeight: '600'
                      }}>
                        {assignedForThisDemand.length}/{demandRow.needed}
                      </div>
                      {openSlots > 0 && (
                        <button
                          onClick={() => handleAssignClick(demandRow, assignedForThisDemand.length + 1)}
                          style={{
                            background: 'rgba(34,197,94,0.2)',
                            border: '1px solid rgba(34,197,94,0.3)',
                            color: '#22c55e',
                            padding: '6px 12px',
                            borderRadius: '8px',
                            cursor: 'pointer',
                            fontSize: '12px',
                            fontWeight: '500'
                          }}
                        >
                          + Zuweisen
                        </button>
                      )}
                      {assignedForThisDemand.length > demandRow.needed && (
                        <div style={{
                          background: 'rgba(245,158,11,0.2)',
                          border: '1px solid rgba(245,158,11,0.3)',
                          color: '#f59e0b',
                          padding: '4px 8px',
                          borderRadius: '8px',
                          fontSize: '12px',
                          fontWeight: '500'
                        }}>
                          ⚠️ Überbesetzt
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Assigned Nurses */}
                  <div style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
                    gap: '8px'
                  }}>
                    {assignedForThisDemand.map((rotaRow, index) => (
                      <div key={index} style={{
                        background: swapMode && selectedForSwap === rotaRow.meta?.id ? 
                          'rgba(59,130,246,0.2)' : 
                          'rgba(255,255,255,0.1)',
                        border: swapMode && selectedForSwap === rotaRow.meta?.id ? 
                          '2px solid rgba(59,130,246,0.5)' : 
                          '1px solid rgba(255,255,255,0.1)',
                        padding: '8px 12px',
                        borderRadius: '8px',
                        fontSize: '14px',
                        position: 'relative'
                      }}>
                        <div style={{ fontWeight: '500' }}>{rotaRow.nurse_name}</div>
                        <div style={{ fontSize: '12px', opacity: 0.8 }}>
                          {rotaRow.hours}h | {rotaRow.pref_match ? '✓' : '✗'} Präf
                        </div>
                        <div style={{
                          position: 'absolute',
                          top: '4px',
                          right: '4px',
                          display: 'flex',
                          gap: '4px'
                        }}>
                          <button
                            onClick={() => handleRemoveAssignment(rotaRow.meta?.id || '')}
                            style={{
                              background: 'rgba(239,68,68,0.2)',
                              border: '1px solid rgba(239,68,68,0.3)',
                              color: '#ef4444',
                              padding: '2px 6px',
                              borderRadius: '4px',
                              cursor: 'pointer',
                              fontSize: '10px',
                              fontWeight: '500'
                            }}
                            title="Entfernen"
                          >
                            🗑️
                          </button>
                          <button
                            onClick={() => handleSwapClick(rotaRow.meta?.id || '')}
                            style={{
                              background: swapMode && selectedForSwap === rotaRow.meta?.id ? 
                                'rgba(59,130,246,0.3)' : 
                                'rgba(59,130,246,0.2)',
                              border: '1px solid rgba(59,130,246,0.3)',
                              color: '#3b82f6',
                              padding: '2px 6px',
                              borderRadius: '4px',
                              cursor: 'pointer',
                              fontSize: '10px',
                              fontWeight: '500'
                            }}
                            title="Tauschen"
                          >
                            ⇆
                          </button>
                        </div>
                      </div>
                    ))}
                    
                    {/* Open Slots */}
                    {Array.from({ length: openSlots }, (_, index) => (
                      <div key={`open-${index}`} style={{
                        background: 'rgba(239,68,68,0.1)',
                        border: '1px dashed rgba(239,68,68,0.3)',
                        padding: '8px 12px',
                        borderRadius: '8px',
                        fontSize: '14px',
                        color: '#ef4444',
                        textAlign: 'center'
                      }}>
                        Offen
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Assignment Modal */}
      {showAssignModal && selectedSlot && (
        <div style={{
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
        }}>
          <div style={{
            background: 'rgba(255,255,255,0.1)',
            borderRadius: '16px',
            padding: '24px',
            maxWidth: '500px',
            width: '90%',
            backdropFilter: 'blur(10px)',
            border: '1px solid rgba(255,255,255,0.2)'
          }}>
            <h3 style={{ margin: '0 0 16px 0', fontSize: '18px', fontWeight: '600' }}>
              Schicht zuweisen
            </h3>
            
            <div style={{ marginBottom: '16px' }}>
              <div style={{ fontSize: '14px', opacity: 0.8, marginBottom: '8px' }}>
                {new Date(selectedSlot.demand.date).toLocaleDateString('de-DE')} - {selectedSlot.demand.shift}
              </div>
              <div style={{ fontSize: '14px', opacity: 0.8 }}>
                {selectedSlot.demand.start_time} - {selectedSlot.demand.end_time} | {selectedSlot.demand.unit_name}
              </div>
            </div>

            <div style={{ marginBottom: '16px' }}>
              <label style={{ display: 'block', marginBottom: '8px', fontSize: '14px', fontWeight: '500' }}>
                Pflegekraft auswählen:
              </label>
              <select
                value={selectedNurse}
                onChange={(e) => handleNurseSelect(e.target.value)}
                style={{
                  background: 'rgba(255,255,255,0.95)',
                  border: '1px solid rgba(255,255,255,0.5)',
                  color: '#333',
                  padding: '8px 12px',
                  borderRadius: '8px',
                  fontSize: '14px',
                  fontWeight: '500',
                  width: '100%'
                }}
              >
                <option value="">Pflegekraft wählen...</option>
                {nurses.filter(n => n.active).map(nurse => (
                  <option key={nurse.email} value={nurse.email}>
                    {nurse.name} ({nurse.role}) - {nurse.unit}
                  </option>
                ))}
              </select>
            </div>

            {dryRunResult && (
              <div style={{
                background: dryRunResult.ok ? 'rgba(34,197,94,0.1)' : 'rgba(239,68,68,0.1)',
                border: dryRunResult.ok ? '1px solid rgba(34,197,94,0.3)' : '1px solid rgba(239,68,68,0.3)',
                borderRadius: '8px',
                padding: '12px',
                marginBottom: '16px'
              }}>
                {dryRunResult.ok ? (
                  <div style={{ color: '#22c55e', fontSize: '14px' }}>
                    ✅ Regeln erfüllt - Zuweisung möglich
                    <div style={{ fontSize: '12px', opacity: 0.8, marginTop: '4px' }}>
                      {dryRunResult.hours}h | {dryRunResult.prefMatch ? 'Präferenz erfüllt' : 'Keine Präferenz'}
                    </div>
                  </div>
                ) : (
                  <div style={{ color: '#ef4444', fontSize: '14px' }}>
                    ❌ Regeln verletzt:
                    <ul style={{ margin: '8px 0 0 0', paddingLeft: '20px', fontSize: '12px' }}>
                      {dryRunResult.reasons.map((reason, index) => (
                        <li key={index}>
                          {reason.reason}
                          {reason.details && <div style={{ opacity: 0.8 }}>{reason.details}</div>}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            )}

            <div style={{
              display: 'flex',
              gap: '12px',
              justifyContent: 'flex-end'
            }}>
              <button
                onClick={() => setShowAssignModal(false)}
                style={{
                  background: 'rgba(255,255,255,0.1)',
                  border: '1px solid rgba(255,255,255,0.3)',
                  color: '#fff',
                  padding: '8px 16px',
                  borderRadius: '8px',
                  cursor: 'pointer',
                  fontSize: '14px'
                }}
              >
                Abbrechen
              </button>
              {dryRunResult?.ok && (
                <button
                  onClick={handleCommitAssign}
                  style={{
                    background: 'rgba(34,197,94,0.2)',
                    border: '1px solid rgba(34,197,94,0.3)',
                    color: '#22c55e',
                    padding: '8px 16px',
                    borderRadius: '8px',
                    cursor: 'pointer',
                    fontSize: '14px',
                    fontWeight: '500'
                  }}
                >
                  Zuweisen
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Swap Dry Run Dialog */}
      {swapDryRunResult && (
        <div style={{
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
        }}>
          <div style={{
            background: 'rgba(255,255,255,0.1)',
            borderRadius: '16px',
            padding: '24px',
            maxWidth: '500px',
            width: '90%',
            backdropFilter: 'blur(10px)',
            border: '1px solid rgba(255,255,255,0.2)'
          }}>
            <h3 style={{ margin: '0 0 16px 0', fontSize: '18px', fontWeight: '600' }}>
              Tausch-Prüfung
            </h3>
            
            <div style={{
              background: swapDryRunResult.ok ? 'rgba(34,197,94,0.1)' : 'rgba(239,68,68,0.1)',
              border: swapDryRunResult.ok ? '1px solid rgba(34,197,94,0.3)' : '1px solid rgba(239,68,68,0.3)',
              borderRadius: '8px',
              padding: '12px',
              marginBottom: '16px'
            }}>
              {swapDryRunResult.ok ? (
                <div style={{ color: '#22c55e', fontSize: '14px' }}>
                  ✅ Tausch möglich - Regeln erfüllt
                </div>
              ) : (
                <div style={{ color: '#ef4444', fontSize: '14px' }}>
                  ❌ Tausch nicht möglich:
                  <ul style={{ margin: '8px 0 0 0', paddingLeft: '20px', fontSize: '12px' }}>
                    {swapDryRunResult.reasons.map((reason: any, index: number) => (
                      <li key={index}>
                        {reason.reason}
                        {reason.details && <div style={{ opacity: 0.8 }}>{reason.details}</div>}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>

            <div style={{
              display: 'flex',
              gap: '12px',
              justifyContent: 'flex-end'
            }}>
              <button
                onClick={() => {
                  setSwapDryRunResult(null);
                  setSwapMode(false);
                  setSelectedForSwap(null);
                }}
                style={{
                  background: 'rgba(255,255,255,0.1)',
                  border: '1px solid rgba(255,255,255,0.3)',
                  color: '#fff',
                  padding: '8px 16px',
                  borderRadius: '8px',
                  cursor: 'pointer',
                  fontSize: '14px'
                }}
              >
                Schließen
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
