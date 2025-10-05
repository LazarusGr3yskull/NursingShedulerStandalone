// Regeln für Pflege-Kopilot Engine
// Portiert von Google Apps Script Code.gs

import { Nurse, DemandRow } from './types';
import { DEFAULT_MIN_REST_HOURS, DEFAULT_MAX_CONSEC_DAYS, SHIFT_LENGTHS } from './constants';
import { parseDateTime, hoursBetween, isNextDay, consecutiveIfAdded, coversWindow, toDateOrNull } from './dateFns';

/**
 * Prüft ob ein Zertifikat gültig ist
 */
export function certValid(nurse: Nurse, skill: string, dateISO: string): boolean {
  const col = skill === 'ACLS' ? 'cert_ACLS_until' : skill === 'BLS' ? 'cert_BLS_until' : null;
  if (!col) return true;
  
  const until = nurse[col];
  if (!until) return false;
  
  const untilDate = toDateOrNull(until);
  const checkDate = new Date(dateISO + 'T12:00:00');
  
  return untilDate ? untilDate >= checkDate : false;
}

/**
 * Prüft ob eine Pflegekraft für eine Schicht geeignet ist (Rolle/Skills/Zertifikate)
 */
export function checkSkills(nurse: Nurse, demand: DemandRow): boolean {
  if (!demand.required_skill.length) return true;
  
  return demand.required_skill.every(skill => {
    const s = skill.toLowerCase();
    
    // Rollen-Check
    if (['pfk', 'phk', 'pdl', 'stpdl', 'brük', 'hw'].includes(s)) {
      return nurse.role.toLowerCase() === s;
    }
    
    // Zertifikat-Check
    if (s === 'bls' || s === 'acls') {
      return certValid(nurse, s.toUpperCase(), demand.date);
    }
    
    // Skills-Check
    return nurse.qualifications.map(q => q.toLowerCase()).includes(s);
  });
}

/**
 * Prüft Office-Fenster für PDL/stPDL/BrüK
 */
export function checkOfficeWindow(nurse: Nurse, demand: DemandRow): boolean {
  if (String(demand.unit_name || '').toLowerCase() !== 'office') return true;
  
  if (nurse.office_from && demand.start_time) {
    return coversWindow(
      nurse.office_from, 
      '23:59', 
      demand.start_time, 
      demand.end_time || demand.start_time
    );
  }
  
  return true;
}

/**
 * Prüft Samstags-Frei Flag
 */
export function checkSaturdayOff(nurse: Nurse, dateISO: string): boolean {
  if (!nurse.saturday_off) return true;
  
  const weekday = new Date(dateISO + 'T12:00:00').getDay();
  return weekday !== 6; // 6 = Samstag
}

/**
 * Prüft "Nur Frühdienst" Flag
 */
export function checkOnlyFD(nurse: Nurse, shift: string): boolean {
  if (!nurse.only_fd) return true;
  return shift === 'Früh';
}

/**
 * Prüft Wochenstunden-Limit
 */
export function checkWeeklyHours(nurse: Nurse, currentHours: number, additionalHours: number): boolean {
  const max = nurse.max_weekly_hours;
  if (!isFinite(max || 0)) return true;
  
  return (currentHours + additionalHours) <= (max || Infinity);
}

/**
 * Prüft "1 Schicht pro Tag" Regel
 */
export function checkOneShiftPerDay(nurse: Nurse, dateISO: string, assignedByDay: Record<string, Record<string, boolean>>): boolean {
  return !(assignedByDay[dateISO] && assignedByDay[dateISO][nurse.email]);
}

/**
 * Prüft Ruhezeit zwischen Schichten
 */
export function checkRestTime(nurse: Nurse, demand: DemandRow, lastShift: { date: string; shift: string; endDT?: Date } | null): boolean {
  if (!lastShift) return true;
  
  const startDT = demand.start_time ? parseDateTime(demand.date, demand.start_time) : null;
  if (!startDT) return true;
  
  const lastEndDT = lastShift.endDT || (demand.shift === 'Nacht' ? 
    parseDateTime(lastShift.date, '08:00+1') : 
    parseDateTime(lastShift.date, '22:00'));
  
  if (!lastEndDT) return true;
  
  const restHours = hoursBetween(lastEndDT, startDT);
  const minRest = nurse.min_rest_hours || DEFAULT_MIN_REST_HOURS;
  
  return restHours >= minRest;
}

/**
 * Prüft "Früh nach Nacht" Vermeidung
 */
export function checkEarlyAfterNight(nurse: Nurse, demand: DemandRow, lastShift: { date: string; shift: string } | null): boolean {
  if (!lastShift) return true;
  
  return !(lastShift.shift === 'Nacht' && 
           demand.shift === 'Früh' && 
           isNextDay(lastShift.date, demand.date));
}

/**
 * Prüft Nachtlimit pro Woche
 */
export function checkNightLimit(nurse: Nurse, shift: string, nightCount: number): boolean {
  if (shift !== 'Nacht') return true;
  
  const maxNight = nurse.max_night_shifts_week || 999;
  return nightCount < maxNight;
}

/**
 * Prüft aufeinanderfolgende Arbeitstage
 */
export function checkConsecutiveDays(nurse: Nurse, dateISO: string, workDays: Record<string, boolean>): boolean {
  const consecutive = consecutiveIfAdded(workDays, dateISO);
  const maxConsec = nurse.max_consecutive_days || DEFAULT_MAX_CONSEC_DAYS;
  
  return consecutive <= maxConsec;
}

/**
 * Prüft PDL/stPDL nur Office Regel
 */
export function checkPDLOfficeOnly(nurse: Nurse, demand: DemandRow): boolean {
  const role = nurse.role.toLowerCase();
  if (!['pdl', 'stpdl'].includes(role)) return true;
  
  const unit = String(demand.unit_name || '').toLowerCase();
  const notes = String(demand.notes || '').toLowerCase();
  
  // PDL/stPDL nur Office, außer "emergency"
  if (unit !== 'office' && !notes.includes('emergency')) return false;
  
  // Office-Fenster prüfen
  if (nurse.office_from && demand.start_time) {
    return coversWindow(
      nurse.office_from, 
      '23:59', 
      demand.start_time, 
      demand.end_time || demand.start_time
    );
  }
  
  return true;
}

/**
 * Prüft Spätdienst-Limit pro Monat
 */
export function checkLateShiftLimit(nurse: Nurse, shift: string, lateCount: number): boolean {
  if (shift !== 'Spät') return true;
  if (!nurse.max_sd_per_month) return true;
  
  return lateCount < 1; // Max 1 Spätdienst pro Woche wenn Limit gesetzt
}

/**
 * Hauptfunktion: Prüft alle Regeln für eine Pflegekraft
 */
export function checkAllRules(
  nurse: Nurse, 
  demand: DemandRow, 
  state: {
    assignedHours: Record<string, number>;
    assignedByDay: Record<string, Record<string, boolean>>;
    lastShiftByEmail: Record<string, { date: string; shift: string; endDT?: Date }>;
    nightCount: Record<string, number>;
    workDays: Record<string, Record<string, boolean>>;
    lateCount: Record<string, number>;
  }
): boolean {
  const currentHours = state.assignedHours[nurse.email] || 0;
  const additionalHours = demand.start_time && demand.end_time ? 
    Math.max(0, hoursBetween(
      parseDateTime(demand.date, demand.start_time) || new Date(),
      parseDateTime(demand.date, demand.end_time) || new Date()
    ) - (demand.break_minutes || 0) / 60) : 
    (SHIFT_LENGTHS[demand.shift] || 8);
  
  // Alle Regeln prüfen
  return (
    checkSkills(nurse, demand) &&
    checkOfficeWindow(nurse, demand) &&
    checkSaturdayOff(nurse, demand.date) &&
    checkOnlyFD(nurse, demand.shift) &&
    checkWeeklyHours(nurse, currentHours, additionalHours) &&
    checkOneShiftPerDay(nurse, demand.date, state.assignedByDay) &&
    checkRestTime(nurse, demand, state.lastShiftByEmail[nurse.email] || null) &&
    checkEarlyAfterNight(nurse, demand, state.lastShiftByEmail[nurse.email] || null) &&
    checkNightLimit(nurse, demand.shift, state.nightCount[nurse.email] || 0) &&
    checkConsecutiveDays(nurse, demand.date, state.workDays[nurse.email] || {}) &&
    checkPDLOfficeOnly(nurse, demand) &&
    checkLateShiftLimit(nurse, demand.shift, state.lateCount[nurse.email] || 0)
  );
}

/**
 * Generiert Begründung für offene Slots
 */
export function getReasonForOpenSlot(
  nurses: Nurse[], 
  demand: DemandRow, 
  state: {
    assignedHours: Record<string, number>;
    assignedByDay: Record<string, Record<string, boolean>>;
    lastShiftByEmail: Record<string, { date: string; shift: string; endDT?: Date }>;
    nightCount: Record<string, number>;
    workDays: Record<string, Record<string, boolean>>;
    lateCount: Record<string, number>;
  }
): string {
  const activeNurses = nurses.filter(n => n.active);
  
  // Filter 1: Unit/Office/Flags
  const f1 = activeNurses.filter(nurse => {
    const unit = String(demand.unit_name || '').toLowerCase();
    if (unit === 'office') {
      if (nurse.office_from && demand.start_time) {
        if (!coversWindow(nurse.office_from, '23:59', demand.start_time, demand.end_time || demand.start_time)) {
          return false;
        }
      }
    }
    
    const weekday = new Date(demand.date + 'T12:00:00').getDay();
    if (nurse.saturday_off && weekday === 6) return false;
    if (nurse.only_fd && demand.shift !== 'Früh') return false;
    
    return true;
  });
  
  if (!f1.length) return 'Unit/Office/Flags passen nicht';
  
  // Filter 2: Rolle/Skills/Zertifikate
  const f2 = f1.filter(nurse => checkSkills(nurse, demand));
  if (!f2.length) return 'Rolle/Skill/Zertifikat fehlt';
  
  // Filter 3: Harte Regeln
  const f3 = f2.filter(nurse => checkAllRules(nurse, demand, state));
  if (!f3.length) return 'Regeln (Stunden/Ruhe/Nacht/Consecutive/PDL)';
  
  return 'Unbekannter Fehler';
}





