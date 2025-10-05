import React, { useState } from 'react';
import { WeekResult } from '../engine/types';
import { exportRotaAsCSV, exportReportAsCSV } from '../engine/generator';

interface ReportsPageProps {
  lastRota: Record<string, WeekResult>;
  lastReport: Record<string, WeekResult>;
}

export default function ReportsPage({ lastRota, lastReport }: ReportsPageProps) {
  const [activeTab, setActiveTab] = useState<'rota' | 'report'>('rota');
  const [selectedWeek, setSelectedWeek] = useState<string>('');

  const weeks = Object.keys(lastRota).sort();
  const currentData = activeTab === 'rota' ? lastRota : lastReport;

  const downloadCSV = (data: WeekResult[], filename: string) => {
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

  const downloadWeekCSV = (week: string) => {
    const weekData = currentData[week];
    if (!weekData) return;
    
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
            📊 Berichte und Export
          </h2>
          <div style={{ display: 'flex', gap: '12px' }}>
            <button
              onClick={downloadAllCSV}
              disabled={weeks.length === 0}
              style={{
                background: weeks.length === 0 ? 'rgba(255,255,255,0.1)' : 'rgba(34,197,94,0.2)',
                border: weeks.length === 0 ? '1px solid rgba(255,255,255,0.3)' : '1px solid rgba(34,197,94,0.3)',
                color: weeks.length === 0 ? '#fff' : '#22c55e',
                padding: '8px 16px',
                borderRadius: '8px',
                cursor: weeks.length === 0 ? 'not-allowed' : 'pointer',
                fontSize: '14px',
                fontWeight: '500',
                opacity: weeks.length === 0 ? 0.5 : 1
              }}
            >
              📥 Alle als CSV
            </button>
          </div>
        </div>

        {/* Tab Navigation */}
        <div style={{
          display: 'flex',
          background: 'rgba(255,255,255,0.05)',
          borderRadius: '8px',
          marginBottom: '24px',
          overflow: 'hidden'
        }}>
          <button
            onClick={() => setActiveTab('rota')}
            style={{
              flex: 1,
              padding: '12px 24px',
              background: activeTab === 'rota' ? 'rgba(255,255,255,0.15)' : 'transparent',
              border: 'none',
              color: '#fff',
              fontSize: '16px',
              fontWeight: activeTab === 'rota' ? '600' : '400',
              cursor: 'pointer',
              transition: 'all 0.2s ease'
            }}
          >
            📋 Dienstplan (Rota)
          </button>
          <button
            onClick={() => setActiveTab('report')}
            style={{
              flex: 1,
              padding: '12px 24px',
              background: activeTab === 'report' ? 'rgba(255,255,255,0.15)' : 'transparent',
              border: 'none',
              color: '#fff',
              fontSize: '16px',
              fontWeight: activeTab === 'report' ? '600' : '400',
              cursor: 'pointer',
              transition: 'all 0.2s ease'
            }}
          >
            📝 Offene Slots (Report)
          </button>
        </div>

        {/* Summary Stats */}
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
              {activeTab === 'rota' ? 'Zuweisungen' : 'Offene Slots'}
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
              {stats.totalOpen}
            </div>
            <div style={{ fontSize: '14px', opacity: 0.8 }}>
              {activeTab === 'rota' ? 'Offene Slots' : 'Gelöste Slots'}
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
              {stats.totalWeeks}
            </div>
            <div style={{ fontSize: '14px', opacity: 0.8 }}>
              Wochen
            </div>
          </div>
        </div>

        {/* Week Selection */}
        {weeks.length > 0 && (
          <div style={{ marginBottom: '24px' }}>
            <label style={{ 
              display: 'block', 
              marginBottom: '8px', 
              fontWeight: '500',
              fontSize: '14px'
            }}>
              Woche auswählen:
            </label>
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
              <option value="">Alle Wochen anzeigen</option>
              {weeks.map(week => (
                <option key={week} value={week}>
                  {new Date(week).toLocaleDateString('de-DE')} (KW {week.slice(4)}/{week.slice(0, 4)})
                </option>
              ))}
            </select>
          </div>
        )}
      </div>

      {/* Data Table */}
      {weeks.length === 0 ? (
        <div style={{
          background: 'rgba(255,255,255,0.1)',
          borderRadius: '16px',
          padding: '48px',
          textAlign: 'center',
          backdropFilter: 'blur(10px)',
          border: '1px solid rgba(255,255,255,0.2)'
        }}>
          <div style={{ fontSize: '48px', marginBottom: '16px' }}>📊</div>
          <h3 style={{ margin: '0 0 8px 0', fontSize: '18px' }}>
            Keine Daten vorhanden
          </h3>
          <p style={{ margin: 0, opacity: 0.8 }}>
            Generieren Sie zuerst einen Dienstplan, um Berichte anzuzeigen.
          </p>
        </div>
      ) : (
        <div style={{
          background: 'rgba(255,255,255,0.1)',
          borderRadius: '16px',
          padding: '24px',
          backdropFilter: 'blur(10px)',
          border: '1px solid rgba(255,255,255,0.2)'
        }}>
          {selectedWeek ? (
            <WeekDetailView 
              week={selectedWeek} 
              data={currentData[selectedWeek]} 
              activeTab={activeTab}
              onDownload={() => downloadWeekCSV(selectedWeek)}
            />
          ) : (
            <AllWeeksView 
              weeks={weeks} 
              data={currentData} 
              activeTab={activeTab}
              onDownloadWeek={downloadWeekCSV}
            />
          )}
        </div>
      )}
    </div>
  );
}

function WeekDetailView({ 
  week, 
  data, 
  activeTab, 
  onDownload 
}: { 
  week: string; 
  data: WeekResult; 
  activeTab: string; 
  onDownload: () => void; 
}) {
  if (!data) return null;

  const rows = activeTab === 'rota' ? data.rota : data.report;
  const headers = activeTab === 'rota' ? 
    ['Datum', 'Schicht', 'Slot', 'E-Mail', 'Name', 'Skills OK', 'Präferenz', 'Stunden', 'Kommentar'] :
    ['Datum', 'Schicht', 'Slot', 'Benötigte Skills', 'Unit', 'Grund'];

  return (
    <div>
      <div style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: '24px'
      }}>
        <h3 style={{ margin: 0, fontSize: '18px', fontWeight: '600' }}>
          {activeTab === 'rota' ? '📋' : '📝'} Woche {week} - {new Date(week).toLocaleDateString('de-DE')}
        </h3>
        <button
          onClick={onDownload}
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
          📥 Diese Woche als CSV
        </button>
      </div>

      <div style={{
        background: 'rgba(255,255,255,0.05)',
        borderRadius: '12px',
        overflow: 'hidden',
        border: '1px solid rgba(255,255,255,0.1)'
      }}>
        <div style={{
          display: 'grid',
          gridTemplateColumns: `repeat(${headers.length}, 1fr)`,
          gap: '1px',
          background: 'rgba(255,255,255,0.1)',
          padding: '12px',
          fontSize: '12px',
          fontWeight: '600',
          textTransform: 'uppercase',
          letterSpacing: '0.5px'
        }}>
          {headers.map(header => (
            <div key={header}>{header}</div>
          ))}
        </div>

        {rows.map((row, index) => (
          <div
            key={index}
            style={{
              display: 'grid',
              gridTemplateColumns: `repeat(${headers.length}, 1fr)`,
              gap: '1px',
              background: index % 2 === 0 ? 'rgba(255,255,255,0.02)' : 'rgba(255,255,255,0.05)',
              padding: '12px',
              fontSize: '14px',
              alignItems: 'center'
            }}
          >
            {activeTab === 'rota' ? (
              <>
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
                <div style={{ textAlign: 'center' }}>{row.slot}</div>
                <div style={{ fontWeight: '500' }}>{row.nurse_email}</div>
                <div>{row.nurse_name}</div>
                <div style={{ textAlign: 'center' }}>
                  {row.skills_ok === true ? '✓' : row.skills_ok === false ? '✗' : 'N/A'}
                </div>
                <div style={{ textAlign: 'center' }}>
                  {row.pref_match ? '✓' : '✗'}
                </div>
                <div style={{ textAlign: 'center' }}>{row.hours}h</div>
                <div style={{ fontSize: '12px', opacity: 0.8 }}>{row.comment || '-'}</div>
              </>
            ) : (
              <>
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
                <div style={{ textAlign: 'center' }}>{row.slot}</div>
                <div style={{ fontSize: '12px' }}>{row.required_skill}</div>
                <div>{row.unit}</div>
                <div style={{ fontSize: '12px', opacity: 0.8 }}>{row.reason}</div>
              </>
            )}
          </div>
        ))}

        {rows.length === 0 && (
          <div style={{
            padding: '48px',
            textAlign: 'center',
            opacity: 0.6
          }}>
            {activeTab === 'rota' ? 'Keine Zuweisungen' : 'Keine offenen Slots'} für diese Woche.
          </div>
        )}
      </div>
    </div>
  );
}

function AllWeeksView({ 
  weeks, 
  data, 
  activeTab, 
  onDownloadWeek 
}: { 
  weeks: string[]; 
  data: Record<string, WeekResult>; 
  activeTab: string; 
  onDownloadWeek: (week: string) => void; 
}) {
  return (
    <div>
      <h3 style={{ margin: '0 0 24px 0', fontSize: '18px', fontWeight: '600' }}>
        {activeTab === 'rota' ? '📋' : '📝'} Alle Wochen - Übersicht
      </h3>

      <div style={{
        background: 'rgba(255,255,255,0.05)',
        borderRadius: '12px',
        overflow: 'hidden',
        border: '1px solid rgba(255,255,255,0.1)'
      }}>
        <div style={{
          display: 'grid',
          gridTemplateColumns: '1fr 1fr 1fr 1fr 1fr',
          gap: '1px',
          background: 'rgba(255,255,255,0.1)',
          padding: '12px',
          fontSize: '12px',
          fontWeight: '600',
          textTransform: 'uppercase',
          letterSpacing: '0.5px'
        }}>
          <div>Woche</div>
          <div>{activeTab === 'rota' ? 'Zuweisungen' : 'Offene Slots'}</div>
          <div>{activeTab === 'rota' ? 'Offene Slots' : 'Gelöste Slots'}</div>
          <div>Erfolgsrate</div>
          <div>Aktionen</div>
        </div>

        {weeks.map((week, index) => {
          const weekData = data[week];
          if (!weekData) return null;
          
          const totalSlots = weekData.assigned + weekData.open;
          const successRate = totalSlots > 0 ? Math.round((weekData.assigned / totalSlots) * 100) : 0;
          
          return (
            <div
              key={week}
              style={{
                display: 'grid',
                gridTemplateColumns: '1fr 1fr 1fr 1fr 1fr',
                gap: '1px',
                background: index % 2 === 0 ? 'rgba(255,255,255,0.02)' : 'rgba(255,255,255,0.05)',
                padding: '12px',
                fontSize: '14px',
                alignItems: 'center'
              }}
            >
              <div style={{ fontWeight: '500' }}>
                {new Date(week).toLocaleDateString('de-DE')}
                <div style={{ fontSize: '12px', opacity: 0.7 }}>
                  KW {week.slice(4)}/{week.slice(0, 4)}
                </div>
              </div>
              <div style={{ 
                color: '#22c55e', 
                fontWeight: '600',
                textAlign: 'center'
              }}>
                {weekData.assigned}
              </div>
              <div style={{ 
                color: weekData.open > 0 ? '#ef4444' : '#22c55e', 
                fontWeight: '600',
                textAlign: 'center'
              }}>
                {weekData.open}
              </div>
              <div style={{ 
                color: successRate >= 80 ? '#22c55e' : successRate >= 60 ? '#f59e0b' : '#ef4444',
                fontWeight: '600',
                textAlign: 'center'
              }}>
                {successRate}%
              </div>
              <div style={{ textAlign: 'center' }}>
                <button
                  onClick={() => onDownloadWeek(week)}
                  style={{
                    background: 'rgba(34,197,94,0.2)',
                    border: '1px solid rgba(34,197,94,0.3)',
                    color: '#22c55e',
                    padding: '4px 8px',
                    borderRadius: '6px',
                    cursor: 'pointer',
                    fontSize: '12px'
                  }}
                >
                  📥 CSV
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}





