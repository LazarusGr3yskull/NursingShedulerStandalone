// Generator für Pflege-Kopilot Engine
// Portiert von Google Apps Script Code.gs

import { Nurse, DemandRow, RotaRow, ReportRow, WeekResult } from './types';
import { SHIFT_ORDER, SHIFT_LENGTHS } from './constants';
import { parseDateTime, hoursBetween, toISO } from './dateFns';
import { checkAllRules, getReasonForOpenSlot } from './rules';
import { debugLogger, genLogger } from '../lib/logger';

/**
 * Generiert Dienstplan für eine Woche
 */
export function generateForWeek(nurses: Nurse[], demand: DemandRow[]): WeekResult {
  const startTime = Date.now();
  debugLogger.functionCall('generateForWeek', [nurses.length, demand.length]);
  
  // Filtere aktive Pflegekräfte
  debugLogger.functionCall('filterActiveNurses', [nurses]);
  const activeNurses = nurses.filter(n => n.active);
  debugLogger.functionReturn('filterActiveNurses', activeNurses.length);
  
  // Sortiere Bedarf: Datum, dann Früh/Spät/Nacht
  debugLogger.functionCall('sortDemand', [demand]);
  const sortedDemand = demand
    .filter(d => d.needed > 0)
    .sort((a, b) => {
      if (a.date === b.date) {
        return SHIFT_ORDER.indexOf(a.shift) - SHIFT_ORDER.indexOf(b.shift);
      }
      return a.date < b.date ? -1 : 1;
    });
  debugLogger.functionReturn('sortDemand', sortedDemand.length);
  
  // Zustände für Tracking
  const state = {
    assignedHours: {} as Record<string, number>,
    assignedByDay: {} as Record<string, Record<string, boolean>>,
    lastShiftByEmail: {} as Record<string, { date: string; shift: string; endDT?: Date }>,
    nightCount: {} as Record<string, number>,
    workDays: {} as Record<string, Record<string, boolean>>,
    lateCount: {} as Record<string, number>
  };
  
  const rotaRows: RotaRow[] = [];
  const reportRows: ReportRow[] = [];
  
  debugLogger.functionCall('processDemand', [sortedDemand.length]);
  // Verarbeite jeden Bedarf
  sortedDemand.forEach((req, reqIndex) => {
    debugLogger.functionCall('processDemandItem', [req, reqIndex]);
    
    const startDT = req.start_time ? parseDateTime(req.date, req.start_time) : null;
    const endDT = req.end_time ? parseDateTime(req.date, req.end_time) : null;
    const defaultHours = (startDT && endDT) ?
      Math.max(0, hoursBetween(startDT, endDT) - (req.break_minutes || 0) / 60) :
      (SHIFT_LENGTHS[req.shift] || 8);
    
    debugLogger.functionCall('processSlots', [req.needed]);
    // Für jeden benötigten Slot
    for (let slot = 1; slot <= req.needed; slot++) {
      debugLogger.functionCall('processSlot', [slot, req]);
      
      // Finde geeignete Kandidaten
      debugLogger.functionCall('findCandidates', [activeNurses.length, req]);
      const candidates = findCandidates(activeNurses, req, state);
      debugLogger.functionReturn('findCandidates', candidates.length);
      
      if (candidates.length === 0) {
        debugLogger.functionCall('createReportEntry', [req, slot]);
        // Keine Kandidaten gefunden - Report-Eintrag
        const reason = getReasonForOpenSlot(activeNurses, req, state);
        reportRows.push({
          date: req.date,
          shift: req.shift,
          slot,
          required_skill: req.required_skill.join(','),
          unit: req.unit_name || '',
          reason
        });
        debugLogger.functionReturn('createReportEntry', reason);
        continue;
      }
      
      // Wähle besten Kandidaten
      debugLogger.functionCall('selectBestCandidate', [candidates.length]);
      const selected = selectBestCandidate(candidates, req, state);
      debugLogger.functionReturn('selectBestCandidate', selected.nurse.email);
      
      // Zuweisung durchführen
      debugLogger.functionCall('assignNurse', [selected.nurse.email, req, slot]);
      assignNurse(selected, req, slot, defaultHours, state, rotaRows);
      debugLogger.functionReturn('assignNurse', 'success');
      
      debugLogger.functionReturn('processSlot', 'success');
    }
    debugLogger.functionReturn('processSlots', 'success');
    debugLogger.functionReturn('processDemandItem', 'success');
  });
  debugLogger.functionReturn('processDemand', 'success');
  
  const result = {
    assigned: rotaRows.length,
    open: reportRows.length,
    rota: rotaRows,
    report: reportRows
  };
  
  debugLogger.performance('generateForWeek', startTime, result);
  debugLogger.functionReturn('generateForWeek', result);
  
  return result;
}

/**
 * Findet geeignete Kandidaten für eine Schicht
 */
function findCandidates(
  nurses: Nurse[], 
  demand: DemandRow, 
  state: any
): Array<{ nurse: Nurse; score: number; hours: number; prefMatch: boolean }> {
  debugLogger.functionCall('findCandidates', [nurses.length, demand]);
  
  // Erweiterte Kandidatensuche mit flexibleren Regeln
  const candidates = nurses
    .map(nurse => {
      debugLogger.functionCall('checkNurseRules', [nurse.email, demand]);
      const rulesPass = checkAllRules(nurse, demand, state);
      debugLogger.functionReturn('checkNurseRules', rulesPass);
      
      if (!rulesPass) return null;
      
      const startDT = demand.start_time ? parseDateTime(demand.date, demand.start_time) : null;
      const endDT = demand.end_time ? parseDateTime(demand.date, demand.end_time) : null;
      const hours = (startDT && endDT) ?
        Math.max(0, hoursBetween(startDT, endDT) - (demand.break_minutes || 0) / 60) :
        (SHIFT_LENGTHS[demand.shift] || 8);
      
      const currentHours = state.assignedHours[nurse.email] || 0;
      const prefMatch = (nurse.preferred_shift_types || []).includes(demand.shift);
      
      // Erweiterte Scoring-Logik
      let score = 0;
      
      // 1. Wunschstunden auffüllen (höchste Priorität)
      if (isFinite(nurse.desired_weekly_hours || 0) && currentHours < (nurse.desired_weekly_hours || 0)) {
        const hoursNeeded = (nurse.desired_weekly_hours || 0) - currentHours;
        score -= (hoursNeeded * 0.5); // Je mehr Stunden fehlen, desto besser
      }
      
      // 2. Präferenzen
      if (prefMatch) score -= 1.0;
      
      // 3. Unit-Match
      if (demand.unit_name && nurse.unit && 
          demand.unit_name.toLowerCase() === nurse.unit.toLowerCase()) {
        score -= 0.5;
      }
      
      // 4. Ausgleich der Arbeitslast (niedrige Stunden = bessere Bewertung)
      score += (currentHours / 20); // Reduziert von /10 auf /20 für weniger strenge Ausgleichung
      
      // 5. Zusätzliche Faktoren für bessere Verteilung
      const workDaysThisWeek = Object.keys(state.workDays[nurse.email] || {}).length;
      score += (workDaysThisWeek * 0.1); // Weniger Arbeitstage = bessere Bewertung
      
      // 6. Nacht-/Spätdienst-Ausgleich
      if (demand.shift === 'Nacht') {
        const nightCount = state.nightCount[nurse.email] || 0;
        score += (nightCount * 0.2); // Weniger Nächte = bessere Bewertung
      }
      
      if (demand.shift === 'Spät') {
        const lateCount = state.lateCount[nurse.email] || 0;
        score += (lateCount * 0.1); // Weniger Spätdienste = bessere Bewertung
      }
      
      debugLogger.functionCall('calculateScore', [nurse.email, score, currentHours, prefMatch]);
      debugLogger.functionReturn('calculateScore', score);
      
      return { nurse, score, hours, prefMatch };
    })
    .filter(candidate => candidate !== null)
    .sort((a, b) => a!.score - b!.score);
  
  debugLogger.functionReturn('findCandidates', candidates.length);
  return candidates as Array<{ nurse: Nurse; score: number; hours: number; prefMatch: boolean }>;
}

/**
 * Wählt den besten Kandidaten aus
 */
function selectBestCandidate(
  candidates: Array<{ nurse: Nurse; score: number; hours: number; prefMatch: boolean }>,
  demand: DemandRow,
  state: any
): { nurse: Nurse; hours: number; prefMatch: boolean } {
  if (candidates.length === 0) {
    throw new Error('Keine Kandidaten verfügbar');
  }
  
  return candidates[0];
}

/**
 * Weist eine Pflegekraft einer Schicht zu
 */
function assignNurse(
  selected: { nurse: Nurse; hours: number; prefMatch: boolean },
  demand: DemandRow,
  slot: number,
  defaultHours: number,
  state: any,
  rotaRows: RotaRow[]
): void {
  const { nurse, hours, prefMatch } = selected;
  const name = nurse.name || nurse.email;
  
  // Zustand aktualisieren
  state.assignedHours[nurse.email] = (state.assignedHours[nurse.email] || 0) + hours;
  
  if (!state.assignedByDay[demand.date]) {
    state.assignedByDay[demand.date] = {};
  }
  state.assignedByDay[demand.date][nurse.email] = true;
  
  if (!state.workDays[nurse.email]) {
    state.workDays[nurse.email] = {};
  }
  state.workDays[nurse.email][demand.date] = true;
  
  if (demand.shift === 'Nacht') {
    state.nightCount[nurse.email] = (state.nightCount[nurse.email] || 0) + 1;
  }
  
  if (demand.shift === 'Spät') {
    state.lateCount[nurse.email] = (state.lateCount[nurse.email] || 0) + 1;
  }
  
  const endDT = demand.end_time ? parseDateTime(demand.date, demand.end_time) : null;
  state.lastShiftByEmail[nurse.email] = {
    date: demand.date,
    shift: demand.shift,
    endDT
  };
  
  // Rota-Eintrag erstellen
  rotaRows.push({
    date: demand.date,
    shift: demand.shift,
    slot,
    nurse_email: nurse.email,
    nurse_name: name,
    skills_ok: demand.required_skill.length > 0 ? true : 'n/a',
    pref_match: prefMatch,
    hours,
    comment: demand.notes || ''
  });
}

/**
 * Generiert Dienstplan für einen ganzen Monat
 */
export function generateForMonth(
  nurses: Nurse[], 
  monthDemand: Record<string, DemandRow[]>
): { assigned: number; open: number; weeks: WeekResult[] } {
  const weeks: WeekResult[] = [];
  let totalAssigned = 0;
  let totalOpen = 0;
  
  Object.entries(monthDemand).forEach(([weekId, demand]) => {
    const result = generateForWeek(nurses, demand);
    weeks.push(result);
    totalAssigned += result.assigned;
    totalOpen += result.open;
  });
  
  return {
    assigned: totalAssigned,
    open: totalOpen,
    weeks
  };
}

/**
 * Validiert Pflegekräfte-Daten
 */
export function validateNurse(nurse: Nurse): string[] {
  const errors: string[] = [];
  
  if (!nurse.email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(nurse.email)) {
    errors.push('Ungültige E-Mail-Adresse');
  }
  
  if (!nurse.name || nurse.name.trim().length === 0) {
    errors.push('Name ist erforderlich');
  }
  
  if (!nurse.role || !['PFK', 'PHK', 'PDL', 'stPDL', 'BrüK', 'HW'].includes(nurse.role)) {
    errors.push('Ungültige Rolle');
  }
  
  if (!nurse.unit || nurse.unit.trim().length === 0) {
    errors.push('Unit ist erforderlich');
  }
  
  if (!Array.isArray(nurse.qualifications)) {
    errors.push('Qualifications muss Array sein');
  }
  
  if (!Array.isArray(nurse.preferred_shift_types)) {
    errors.push('Preferred_shift_types muss Array sein');
  }
  
  if (!Array.isArray(nurse.preferred_units)) {
    errors.push('Preferred_units muss Array sein');
  }
  
  if (typeof nurse.active !== 'boolean') {
    errors.push('Active muss boolean sein');
  }
  
  if (nurse.desired_weekly_hours !== undefined && 
      (!Number.isFinite(nurse.desired_weekly_hours) || nurse.desired_weekly_hours < 0)) {
    errors.push('Ungültige gewünschte Wochenstunden');
  }
  
  if (nurse.max_weekly_hours !== undefined && 
      (!Number.isFinite(nurse.max_weekly_hours) || nurse.max_weekly_hours < 0)) {
    errors.push('Ungültige maximale Wochenstunden');
  }
  
  return errors;
}

/**
 * Berechnet Statistiken für eine Woche
 */
export function calculateWeekStats(result: WeekResult): {
  totalAssigned: number;
  totalOpen: number;
  byShift: Record<string, number>;
  byNurse: Record<string, number>;
} {
  const byShift: Record<string, number> = {};
  const byNurse: Record<string, number> = {};
  
  result.rota.forEach(row => {
    const key = `${row.date}_${row.shift}`;
    byShift[key] = (byShift[key] || 0) + 1;
    byNurse[row.nurse_email] = (byNurse[row.nurse_email] || 0) + 1;
  });
  
  return {
    totalAssigned: result.assigned,
    totalOpen: result.open,
    byShift,
    byNurse
  };
}

/**
 * Exportiert Rota-Daten als CSV
 */
export function exportRotaAsCSV(rota: RotaRow[]): string {
  const headers = ['Datum', 'Schicht', 'Slot', 'E-Mail', 'Name', 'Skills OK', 'Präferenz', 'Stunden', 'Kommentar'];
  const rows = rota.map(row => [
    row.date,
    row.shift,
    row.slot.toString(),
    row.nurse_email,
    row.nurse_name,
    row.skills_ok === true ? 'Ja' : row.skills_ok === false ? 'Nein' : 'N/A',
    row.pref_match ? 'Ja' : 'Nein',
    row.hours.toString(),
    row.comment
  ]);
  
  return [headers, ...rows]
    .map(row => row.map(cell => `"${String(cell).replace(/"/g, '""')}"`).join(','))
    .join('\n');
}

/**
 * Exportiert Report-Daten als CSV
 */
export function exportReportAsCSV(report: ReportRow[]): string {
  const headers = ['Datum', 'Schicht', 'Slot', 'Benötigte Skills', 'Unit', 'Grund'];
  const rows = report.map(row => [
    row.date,
    row.shift,
    row.slot.toString(),
    row.required_skill,
    row.unit,
    row.reason
  ]);
  
  return [headers, ...rows]
    .map(row => row.map(cell => `"${String(cell).replace(/"/g, '""')}"`).join(','))
    .join('\n');
}





