import React, { useState, useEffect } from 'react';
import { DemandRow } from '../engine/types';
import { createStandardWeekDemand, createRandomWeekDemand, createMonthDemandStandard, createMonthDemandRandom, ensureUniqueDemandRows } from '../engine/demandTemplates';
import { mondaysCoveringMonth, nextMonth, isoWeek, pad2 } from '../engine/dateFns';
import { demandLogger, debugLogger, uiLogger } from '../lib/logger';

interface DemandPageProps {
  demand: Record<string, DemandRow[]>;
  setDemand: (demand: Record<string, DemandRow[]>) => void;
}

export default function DemandPage({ demand, setDemand }: DemandPageProps) {
  const [selectedWeek, setSelectedWeek] = useState<string>('');
  const [selectedMonth, setSelectedMonth] = useState<{ year: number; month: number }>(nextMonth());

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

  const getWeekDemand = (monday: string) => {
    return demand[monday] || [];
  };

  const setWeekDemand = (monday: string, weekDemand: DemandRow[]) => {
    setDemand({ ...demand, [monday]: weekDemand });
  };

  const createStandardDemand = () => {
    if (!selectedWeek) return;
    const weekDemand = createStandardWeekDemand(selectedWeek);
    setWeekDemand(selectedWeek, weekDemand);
  };

  const createRandomDemand = () => {
    if (!selectedWeek) return;
    const weekDemand = createRandomWeekDemand(selectedWeek);
    setWeekDemand(selectedWeek, weekDemand);
  };

  const clearDemand = () => {
    if (!selectedWeek) return;
    setWeekDemand(selectedWeek, []);
  };

  const updateDemandRow = (index: number, updatedRow: DemandRow) => {
    if (!selectedWeek) return;
    const weekDemand = [...getWeekDemand(selectedWeek)];
    weekDemand[index] = updatedRow;
    setWeekDemand(selectedWeek, weekDemand);
  };

  const deleteDemandRow = (index: number) => {
    if (!selectedWeek) return;
    const weekDemand = getWeekDemand(selectedWeek).filter((_, i) => i !== index);
    setWeekDemand(selectedWeek, weekDemand);
  };

  const addDemandRow = () => {
    if (!selectedWeek) return;
    const weekDemand = [...getWeekDemand(selectedWeek)];
    const newRow: DemandRow = {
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

  const createMonthDemand = (mode: 'standard' | 'random') => {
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
        const overwrite = window.confirm(
          `Für ${selectedMonth.year}-${selectedMonth.month + 1} existiert bereits Bedarf für ${existingDemand.length} Wochen. ` +
          `Möchten Sie den bestehenden Bedarf überschreiben oder zusammenführen?`
        );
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
        const groupedDemand: Record<string, DemandRow[]> = {};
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
      } else {
        debugLogger.functionCall('createNewMonthDemand', [monthDemand]);
        // Neuer Monat: Direkt zuweisen
        const groupedDemand: Record<string, DemandRow[]> = {};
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
      
    } catch (error) {
      debugLogger.errorAnalysis(error as Error, { mode, selectedMonth });
      demandLogger.monthFillEnd(mode, 0, 0);
      debugLogger.functionReturn('createMonthDemand', 'error');
      console.error('Fehler bei Monats-Erstellung:', error);
    }
  };

  const availableWeeks = getAvailableWeeks();
  const currentWeekDemand = getWeekDemand(selectedWeek);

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
            📋 Schichtbedarf planen
          </h2>
          <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
            <select
              value={`${selectedMonth.year}-${selectedMonth.month + 1}`}
              onChange={(e) => {
                const [year, month] = e.target.value.split('-').map(Number);
                setSelectedMonth({ year, month: month - 1 });
                setSelectedWeek('');
              }}
              style={{
                background: 'rgba(255,255,255,0.1)',
                border: '1px solid rgba(255,255,255,0.3)',
                color: '#fff',
                padding: '8px 12px',
                borderRadius: '8px',
                fontSize: '14px'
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

        {/* Month Generation Buttons */}
        <div style={{
          display: 'flex',
          gap: '12px',
          marginBottom: '24px',
          flexWrap: 'wrap',
          alignItems: 'center'
        }}>
          <button
            onClick={() => {
              uiLogger.buttonClick('monthStandard', { selectedMonth });
              createMonthDemand('standard');
            }}
            style={{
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
            }}
          >
            📅 Monat (Standard)
          </button>
          <button
            onClick={() => {
              uiLogger.buttonClick('monthRandom', { selectedMonth });
              createMonthDemand('random');
            }}
            style={{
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
            }}
          >
            🎲 Monat (Random)
          </button>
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
              background: 'rgba(255,255,255,0.1)',
              border: '1px solid rgba(255,255,255,0.3)',
              color: '#fff',
              padding: '8px 12px',
              borderRadius: '8px',
              fontSize: '14px',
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

          {selectedWeek && (
            <>
              <button
                onClick={createStandardDemand}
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
                📋 Standard befüllen
              </button>
              <button
                onClick={createRandomDemand}
                style={{
                  background: 'rgba(59,130,246,0.2)',
                  border: '1px solid rgba(59,130,246,0.3)',
                  color: '#3b82f6',
                  padding: '8px 16px',
                  borderRadius: '8px',
                  cursor: 'pointer',
                  fontSize: '14px',
                  fontWeight: '500'
                }}
              >
                🎲 Random
              </button>
              <button
                onClick={addDemandRow}
                style={{
                  background: 'rgba(255,255,255,0.2)',
                  border: '1px solid rgba(255,255,255,0.3)',
                  color: '#fff',
                  padding: '8px 16px',
                  borderRadius: '8px',
                  cursor: 'pointer',
                  fontSize: '14px',
                  fontWeight: '500'
                }}
              >
                ➕ Hinzufügen
              </button>
              <button
                onClick={clearDemand}
                style={{
                  background: 'rgba(239,68,68,0.2)',
                  border: '1px solid rgba(239,68,68,0.3)',
                  color: '#ef4444',
                  padding: '8px 16px',
                  borderRadius: '8px',
                  cursor: 'pointer',
                  fontSize: '14px',
                  fontWeight: '500'
                }}
              >
                🗑️ Leeren
              </button>
            </>
          )}
        </div>

        {selectedWeek && (
          <div style={{
            background: 'rgba(255,255,255,0.05)',
            borderRadius: '12px',
            overflow: 'hidden',
            border: '1px solid rgba(255,255,255,0.1)'
          }}>
            <div style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(11, 1fr)',
              gap: '1px',
              background: 'rgba(255,255,255,0.1)',
              padding: '12px',
              fontSize: '12px',
              fontWeight: '600',
              textTransform: 'uppercase',
              letterSpacing: '0.5px'
            }}>
              <div>Datum</div>
              <div>Schicht</div>
              <div>Start</div>
              <div>Ende</div>
              <div>Anzahl</div>
              <div>Skills</div>
              <div>Unit</div>
              <div>Priorität</div>
              <div>Pause (min)</div>
              <div>Notizen</div>
              <div>Aktionen</div>
            </div>

            {currentWeekDemand.map((row, index) => (
              <DemandRowEditor
                key={index}
                row={row}
                onUpdate={(updatedRow) => updateDemandRow(index, updatedRow)}
                onDelete={() => deleteDemandRow(index)}
              />
            ))}

            {currentWeekDemand.length === 0 && (
              <div style={{
                padding: '48px',
                textAlign: 'center',
                opacity: 0.6
              }}>
                Kein Bedarf für diese Woche. Klicken Sie auf "Standard befüllen" oder "Hinzufügen".
              </div>
            )}
          </div>
        )}

        {!selectedWeek && (
          <div style={{
            padding: '48px',
            textAlign: 'center',
            opacity: 0.6
          }}>
            Wählen Sie eine Woche aus, um den Bedarf zu planen.
          </div>
        )}
      </div>
    </div>
  );
}

function DemandRowEditor({ 
  row, 
  onUpdate, 
  onDelete 
}: { 
  row: DemandRow; 
  onUpdate: (row: DemandRow) => void; 
  onDelete: () => void; 
}) {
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
    return (
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(11, 1fr)',
        gap: '1px',
        background: 'rgba(255,255,255,0.05)',
        padding: '12px',
        fontSize: '14px',
        alignItems: 'center'
      }}>
        <input
          type="date"
          value={editData.date}
          onChange={(e) => setEditData({ ...editData, date: e.target.value })}
          style={{
            background: 'rgba(255,255,255,0.1)',
            border: '1px solid rgba(255,255,255,0.3)',
            color: '#fff',
            padding: '4px 8px',
            borderRadius: '4px',
            fontSize: '12px'
          }}
        />
        <select
          value={editData.shift}
          onChange={(e) => setEditData({ ...editData, shift: e.target.value as any })}
          style={{
            background: 'rgba(255,255,255,0.1)',
            border: '1px solid rgba(255,255,255,0.3)',
            color: '#fff',
            padding: '4px 8px',
            borderRadius: '4px',
            fontSize: '12px'
          }}
        >
          <option value="Früh">Früh</option>
          <option value="Spät">Spät</option>
          <option value="Nacht">Nacht</option>
        </select>
        <input
          type="time"
          value={editData.start_time}
          onChange={(e) => setEditData({ ...editData, start_time: e.target.value })}
          style={{
            background: 'rgba(255,255,255,0.1)',
            border: '1px solid rgba(255,255,255,0.3)',
            color: '#fff',
            padding: '4px 8px',
            borderRadius: '4px',
            fontSize: '12px'
          }}
        />
        <input
          type="time"
          value={editData.end_time}
          onChange={(e) => setEditData({ ...editData, end_time: e.target.value })}
          style={{
            background: 'rgba(255,255,255,0.1)',
            border: '1px solid rgba(255,255,255,0.3)',
            color: '#fff',
            padding: '4px 8px',
            borderRadius: '4px',
            fontSize: '12px'
          }}
        />
        <input
          type="number"
          value={editData.needed}
          onChange={(e) => setEditData({ ...editData, needed: Number(e.target.value) })}
          min="0"
          style={{
            background: 'rgba(255,255,255,0.1)',
            border: '1px solid rgba(255,255,255,0.3)',
            color: '#fff',
            padding: '4px 8px',
            borderRadius: '4px',
            fontSize: '12px'
          }}
        />
        <input
          type="text"
          value={editData.required_skill.join(', ')}
          onChange={(e) => setEditData({ 
            ...editData, 
            required_skill: e.target.value.split(',').map(s => s.trim()).filter(Boolean)
          })}
          placeholder="PFK, BLS"
          style={{
            background: 'rgba(255,255,255,0.1)',
            border: '1px solid rgba(255,255,255,0.3)',
            color: '#fff',
            padding: '4px 8px',
            borderRadius: '4px',
            fontSize: '12px'
          }}
        />
        <input
          type="text"
          value={editData.unit_name}
          onChange={(e) => setEditData({ ...editData, unit_name: e.target.value })}
          style={{
            background: 'rgba(255,255,255,0.1)',
            border: '1px solid rgba(255,255,255,0.3)',
            color: '#fff',
            padding: '4px 8px',
            borderRadius: '4px',
            fontSize: '12px'
          }}
        />
        <select
          value={editData.priority}
          onChange={(e) => setEditData({ ...editData, priority: e.target.value as any })}
          style={{
            background: 'rgba(255,255,255,0.1)',
            border: '1px solid rgba(255,255,255,0.3)',
            color: '#fff',
            padding: '4px 8px',
            borderRadius: '4px',
            fontSize: '12px'
          }}
        >
          <option value="normal">Normal</option>
          <option value="high">Hoch</option>
          <option value="low">Niedrig</option>
        </select>
        <input
          type="number"
          value={editData.break_minutes}
          onChange={(e) => setEditData({ ...editData, break_minutes: Number(e.target.value) })}
          min="0"
          style={{
            background: 'rgba(255,255,255,0.1)',
            border: '1px solid rgba(255,255,255,0.3)',
            color: '#fff',
            padding: '4px 8px',
            borderRadius: '4px',
            fontSize: '12px'
          }}
        />
        <input
          type="text"
          value={editData.notes}
          onChange={(e) => setEditData({ ...editData, notes: e.target.value })}
          placeholder="Notizen"
          style={{
            background: 'rgba(255,255,255,0.1)',
            border: '1px solid rgba(255,255,255,0.3)',
            color: '#fff',
            padding: '4px 8px',
            borderRadius: '4px',
            fontSize: '12px'
          }}
        />
        <div style={{ display: 'flex', gap: '4px' }}>
          <button
            onClick={handleSave}
            style={{
              background: 'rgba(34,197,94,0.2)',
              border: '1px solid rgba(34,197,94,0.3)',
              color: '#22c55e',
              padding: '4px 8px',
              borderRadius: '4px',
              cursor: 'pointer',
              fontSize: '12px'
            }}
          >
            ✓
          </button>
          <button
            onClick={handleCancel}
            style={{
              background: 'rgba(239,68,68,0.2)',
              border: '1px solid rgba(239,68,68,0.3)',
              color: '#ef4444',
              padding: '4px 8px',
              borderRadius: '4px',
              cursor: 'pointer',
              fontSize: '12px'
            }}
          >
            ✗
          </button>
        </div>
      </div>
    );
  }

  return (
    <div style={{
      display: 'grid',
      gridTemplateColumns: 'repeat(11, 1fr)',
      gap: '1px',
      background: 'rgba(255,255,255,0.02)',
      padding: '12px',
      fontSize: '14px',
      alignItems: 'center'
    }}>
      <div>{new Date(row.date).toLocaleDateString('de-DE')}</div>
      <div style={{
        background: 'rgba(255,255,255,0.1)',
        padding: '2px 8px',
        borderRadius: '12px',
        fontSize: '12px',
        textAlign: 'center'
      }}>
        {row.shift}
      </div>
      <div>{row.start_time}</div>
      <div>{row.end_time}</div>
      <div style={{ textAlign: 'center', fontWeight: '600' }}>{row.needed}</div>
      <div style={{ fontSize: '12px' }}>{row.required_skill.join(', ')}</div>
      <div>{row.unit_name}</div>
      <div style={{
        background: row.priority === 'high' ? 'rgba(239,68,68,0.2)' : 
                   row.priority === 'low' ? 'rgba(34,197,94,0.2)' : 
                   'rgba(255,255,255,0.1)',
        color: row.priority === 'high' ? '#ef4444' : 
               row.priority === 'low' ? '#22c55e' : '#fff',
        padding: '2px 8px',
        borderRadius: '12px',
        fontSize: '12px',
        textAlign: 'center'
      }}>
        {row.priority}
      </div>
      <div style={{ textAlign: 'center' }}>{row.break_minutes}</div>
      <div style={{ fontSize: '12px', opacity: 0.8 }}>{row.notes || '-'}</div>
      <div style={{ display: 'flex', gap: '4px' }}>
        <button
          onClick={() => setIsEditing(true)}
          style={{
            background: 'rgba(59,130,246,0.2)',
            border: '1px solid rgba(59,130,246,0.3)',
            color: '#3b82f6',
            padding: '4px 8px',
            borderRadius: '4px',
            cursor: 'pointer',
            fontSize: '12px'
          }}
        >
          ✏️
        </button>
        <button
          onClick={onDelete}
          style={{
            background: 'rgba(239,68,68,0.2)',
            border: '1px solid rgba(239,68,68,0.3)',
            color: '#ef4444',
            padding: '4px 8px',
            borderRadius: '4px',
            cursor: 'pointer',
            fontSize: '12px'
          }}
        >
          🗑️
        </button>
      </div>
    </div>
  );
}





