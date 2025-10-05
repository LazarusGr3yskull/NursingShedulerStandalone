import React, { useState } from 'react';
import { Nurse, DemandRow, WeekResult } from '../engine/types';
import { generateForWeek } from '../engine/generator';
import { mondaysCoveringMonth, nextMonth, isoWeek, pad2 } from '../engine/dateFns';
import { genLogger } from '../lib/logger';

interface GeneratePageProps {
  nurses: Nurse[];
  demand: Record<string, DemandRow[]>;
  setLastRota: (rota: Record<string, WeekResult>) => void;
  setLastReport: (report: Record<string, WeekResult>) => void;
}

export default function GeneratePage({ nurses, demand, setLastRota, setLastReport }: GeneratePageProps) {
  const [isGenerating, setIsGenerating] = useState(false);
  const [generationResult, setGenerationResult] = useState<{
    totalAssigned: number;
    totalOpen: number;
    weeks: Array<{ weekId: string; result: WeekResult }>;
  } | null>(null);
  const [selectedMonth, setSelectedMonth] = useState<{ year: number; month: number }>(nextMonth());

  const generateForMonth = async () => {
    if (nurses.length === 0) {
      alert('Keine Pflegekräfte vorhanden. Bitte fügen Sie zuerst Pflegekräfte hinzu.');
      return;
    }

    setIsGenerating(true);
    
    try {
      // Simuliere Generierung (in echter App würde das länger dauern)
      await new Promise(resolve => setTimeout(resolve, 1000));
      
      const mondays = mondaysCoveringMonth(selectedMonth.year, selectedMonth.month);
      const weeks: Array<{ weekId: string; result: WeekResult }> = [];
      let totalAssigned = 0;
      let totalOpen = 0;
      const rotaResults: Record<string, WeekResult> = {};
      const reportResults: Record<string, WeekResult> = {};

      for (const monday of mondays) {
        const mondayISO = monday.monday.toISOString().split('T')[0];
        const weekDemand = demand[mondayISO] || [];
        const kw = isoWeek(monday.monday);
        const weekId = kw.year + pad2(kw.week);
        
        genLogger.weekStart(mondayISO);
        const result = generateForWeek(nurses, weekDemand);
        genLogger.weekEnd(mondayISO, result.assigned, result.open);
        
        weeks.push({ weekId, result });
        totalAssigned += result.assigned;
        totalOpen += result.open;
        
        rotaResults[mondayISO] = result;
        reportResults[mondayISO] = result;
      }

      genLogger.summary(totalAssigned, totalOpen);
      setGenerationResult({ totalAssigned, totalOpen, weeks });
      setLastRota(rotaResults);
      setLastReport(reportResults);
      
    } catch (error) {
      console.error('Fehler bei der Generierung:', error);
      alert('Fehler bei der Generierung des Dienstplans. Bitte versuchen Sie es erneut.');
    } finally {
      setIsGenerating(false);
    }
  };

  const getMonthName = (year: number, month: number) => {
    const date = new Date(year, month, 1);
    return date.toLocaleDateString('de-DE', { month: 'long', year: 'numeric' });
  };

  const getWeekSummary = () => {
    const mondays = mondaysCoveringMonth(selectedMonth.year, selectedMonth.month);
    const weeksWithDemand = mondays.filter(m => {
      const mondayISO = m.monday.toISOString().split('T')[0];
      return demand[mondayISO] && demand[mondayISO].length > 0;
    });
    
    return {
      totalWeeks: mondays.length,
      weeksWithDemand: weeksWithDemand.length,
      totalDemandRows: Object.values(demand).flat().length
    };
  };

  const weekSummary = getWeekSummary();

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
            ⚙️ Dienstplan generieren
          </h2>
          <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
            <select
              value={`${selectedMonth.year}-${selectedMonth.month + 1}`}
              onChange={(e) => {
                const [year, month] = e.target.value.split('-').map(Number);
                setSelectedMonth({ year, month: month - 1 });
                setGenerationResult(null);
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

        {/* Status Cards */}
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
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
              {nurses.filter(n => n.active).length}
            </div>
            <div style={{ fontSize: '14px', opacity: 0.8 }}>
              Aktive Pflegekräfte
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
              {weekSummary.weeksWithDemand}
            </div>
            <div style={{ fontSize: '14px', opacity: 0.8 }}>
              Wochen mit Bedarf
            </div>
          </div>
          
          <div style={{
            background: 'rgba(168,85,247,0.1)',
            border: '1px solid rgba(168,85,247,0.3)',
            borderRadius: '12px',
            padding: '16px',
            textAlign: 'center'
          }}>
            <div style={{ fontSize: '24px', fontWeight: '600', color: '#a855f7' }}>
              {weekSummary.totalDemandRows}
            </div>
            <div style={{ fontSize: '14px', opacity: 0.8 }}>
              Bedarfszeilen
            </div>
          </div>
        </div>

        {/* Generate Button */}
        <div style={{ textAlign: 'center', marginBottom: '24px' }}>
          <button
            onClick={generateForMonth}
            disabled={isGenerating || nurses.length === 0 || weekSummary.weeksWithDemand === 0}
            style={{
              background: isGenerating ? 'rgba(255,255,255,0.1)' : 'rgba(34,197,94,0.2)',
              border: isGenerating ? '1px solid rgba(255,255,255,0.3)' : '1px solid rgba(34,197,94,0.3)',
              color: isGenerating ? '#fff' : '#22c55e',
              padding: '16px 32px',
              borderRadius: '12px',
              cursor: isGenerating ? 'not-allowed' : 'pointer',
              fontSize: '16px',
              fontWeight: '600',
              display: 'flex',
              alignItems: 'center',
              gap: '12px',
              margin: '0 auto',
              opacity: (nurses.length === 0 || weekSummary.weeksWithDemand === 0) ? 0.5 : 1
            }}
          >
            {isGenerating ? (
              <>
                <div style={{
                  width: '20px',
                  height: '20px',
                  border: '2px solid rgba(255,255,255,0.3)',
                  borderTop: '2px solid #fff',
                  borderRadius: '50%',
                  animation: 'spin 1s linear infinite'
                }} />
                Generiere Dienstplan...
              </>
            ) : (
              <>
                <span style={{ fontSize: '20px' }}>⚙️</span>
                Dienstplan für {getMonthName(selectedMonth.year, selectedMonth.month)} erzeugen
              </>
            )}
          </button>
        </div>

        {/* Warning Messages */}
        {nurses.length === 0 && (
          <div style={{
            background: 'rgba(239,68,68,0.1)',
            border: '1px solid rgba(239,68,68,0.3)',
            borderRadius: '8px',
            padding: '12px',
            marginBottom: '16px',
            color: '#ef4444',
            textAlign: 'center'
          }}>
            ⚠️ Keine Pflegekräfte vorhanden. Bitte fügen Sie zuerst Pflegekräfte hinzu.
          </div>
        )}

        {nurses.length > 0 && weekSummary.weeksWithDemand === 0 && (
          <div style={{
            background: 'rgba(245,158,11,0.1)',
            border: '1px solid rgba(245,158,11,0.3)',
            borderRadius: '8px',
            padding: '12px',
            marginBottom: '16px',
            color: '#f59e0b',
            textAlign: 'center'
          }}>
            ⚠️ Kein Bedarf für {getMonthName(selectedMonth.year, selectedMonth.month)} vorhanden. 
            Bitte planen Sie zuerst den Bedarf.
          </div>
        )}
      </div>

      {/* Generation Results */}
      {generationResult && (
        <div style={{
          background: 'rgba(255,255,255,0.1)',
          borderRadius: '16px',
          padding: '24px',
          marginBottom: '24px',
          backdropFilter: 'blur(10px)',
          border: '1px solid rgba(255,255,255,0.2)'
        }}>
          <h3 style={{ margin: '0 0 24px 0', fontSize: '18px', fontWeight: '600' }}>
            📊 Generierungsergebnis
          </h3>

          {/* Summary Cards */}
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
                {generationResult.totalAssigned}
              </div>
              <div style={{ fontSize: '14px', opacity: 0.8 }}>
                Zuweisungen
              </div>
            </div>
            
            <div style={{
              background: 'rgba(239,68,68,0.1)',
              border: '1px solid rgba(239,68,68,0.3)',
              borderRadius: '12px',
              padding: '16px',
              textAlign: 'center'
            }}>
              <div style={{ fontSize: '24px', fontWeight: '600', color: '#ef4444' }}>
                {generationResult.totalOpen}
              </div>
              <div style={{ fontSize: '14px', opacity: 0.8 }}>
                Offene Slots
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
                {generationResult.weeks.length}
              </div>
              <div style={{ fontSize: '14px', opacity: 0.8 }}>
                Wochen
              </div>
            </div>
          </div>

          {/* Week Details */}
          <div style={{
            background: 'rgba(255,255,255,0.05)',
            borderRadius: '12px',
            overflow: 'hidden',
            border: '1px solid rgba(255,255,255,0.1)'
          }}>
            <div style={{
              display: 'grid',
              gridTemplateColumns: '1fr 1fr 1fr 1fr',
              gap: '1px',
              background: 'rgba(255,255,255,0.1)',
              padding: '12px',
              fontSize: '12px',
              fontWeight: '600',
              textTransform: 'uppercase',
              letterSpacing: '0.5px'
            }}>
              <div>Woche</div>
              <div>Zuweisungen</div>
              <div>Offene Slots</div>
              <div>Erfolgsrate</div>
            </div>

            {generationResult.weeks.map(({ weekId, result }) => {
              const totalSlots = result.assigned + result.open;
              const successRate = totalSlots > 0 ? Math.round((result.assigned / totalSlots) * 100) : 0;
              
              return (
                <div
                  key={weekId}
                  style={{
                    display: 'grid',
                    gridTemplateColumns: '1fr 1fr 1fr 1fr',
                    gap: '1px',
                    background: 'rgba(255,255,255,0.02)',
                    padding: '12px',
                    fontSize: '14px',
                    alignItems: 'center'
                  }}
                >
                  <div style={{ fontWeight: '500' }}>KW {weekId.slice(4)}/{weekId.slice(0, 4)}</div>
                  <div style={{ 
                    color: '#22c55e', 
                    fontWeight: '600',
                    textAlign: 'center'
                  }}>
                    {result.assigned}
                  </div>
                  <div style={{ 
                    color: result.open > 0 ? '#ef4444' : '#22c55e', 
                    fontWeight: '600',
                    textAlign: 'center'
                  }}>
                    {result.open}
                  </div>
                  <div style={{ 
                    color: successRate >= 80 ? '#22c55e' : successRate >= 60 ? '#f59e0b' : '#ef4444',
                    fontWeight: '600',
                    textAlign: 'center'
                  }}>
                    {successRate}%
                  </div>
                </div>
              );
            })}
          </div>

          <div style={{
            marginTop: '16px',
            padding: '12px',
            background: 'rgba(34,197,94,0.1)',
            border: '1px solid rgba(34,197,94,0.3)',
            borderRadius: '8px',
            color: '#22c55e',
            textAlign: 'center',
            fontSize: '14px'
          }}>
            ✅ Dienstplan erfolgreich generiert! Wechseln Sie zum "Berichte"-Tab, um Details zu sehen und zu exportieren.
          </div>
        </div>
      )}

      <style jsx>{`
        @keyframes spin {
          to { transform: rotate(360deg); }
        }
      `}</style>
    </div>
  );
}





