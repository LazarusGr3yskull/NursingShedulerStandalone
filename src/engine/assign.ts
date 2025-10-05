// Manuelle Zuweisung für Pflege-Kopilot Engine
// Dry-Run und Commit-Funktionen für manuelle Schichtzuweisungen

import { Nurse, DemandRow, RotaRow, AssignmentMeta } from './types';
import { checkAllRules, getReasonForOpenSlot } from './rules';
import { parseDateTime, hoursBetween, isNextDay } from './dateFns';
import { SHIFT_LENGTHS } from './constants';
import { debugLogger } from '../lib/logger';
import { v4 as uuidv4 } from 'uuid';

export interface RuleFail {
  rule: string;
  reason: string;
  details?: string;
}

export interface DryRunResult {
  ok: boolean;
  reasons: RuleFail[];
  hours: number;
  prefMatch: boolean;
}

export interface AssignContext {
  assignedHours: Record<string, number>;
  assignedByDay: Record<string, Record<string, boolean>>;
  lastShiftByEmail: Record<string, { date: string; shift: string; endDT?: Date }>;
  nightCount: Record<string, number>;
  workDays: Record<string, Record<string, boolean>>;
  lateCount: Record<string, number>;
}

/**
 * Führt einen Dry-Run für eine manuelle Zuweisung durch
 */
export function dryRunAssign(
  nurse: Nurse,
  demandSlot: DemandRow,
  context: AssignContext
): DryRunResult {
  const startTime = Date.now();
  debugLogger.functionCall('dryRunAssign', [nurse.email, demandSlot], { context });
  
  const reasons: RuleFail[] = [];
  
  // Berechne Stunden
  debugLogger.functionCall('calculateHours', [demandSlot]);
  const startDT = demandSlot.start_time ? parseDateTime(demandSlot.date, demandSlot.start_time) : null;
  const endDT = demandSlot.end_time ? parseDateTime(demandSlot.date, demandSlot.end_time) : null;
  const hours = (startDT && endDT) ?
    Math.max(0, hoursBetween(startDT, endDT) - (demandSlot.break_minutes || 0) / 60) :
    (SHIFT_LENGTHS[demandSlot.shift] || 8);
  debugLogger.functionReturn('calculateHours', hours);
  
  // Prüfe Präferenz-Match
  debugLogger.functionCall('checkPreferenceMatch', [nurse.preferred_shift_types, demandSlot.shift]);
  const prefMatch = (nurse.preferred_shift_types || []).includes(demandSlot.shift);
  debugLogger.functionReturn('checkPreferenceMatch', prefMatch);
  
  // Prüfe alle Regeln
  const state = {
    assignedHours: context.assignedHours,
    assignedByDay: context.assignedByDay,
    lastShiftByEmail: context.lastShiftByEmail,
    nightCount: context.nightCount,
    workDays: context.workDays,
    lateCount: context.lateCount
  };
  
  // Einzelne Regelprüfungen für detaillierte Fehlermeldungen
  debugLogger.functionCall('checkSkills', [nurse, demandSlot]);
  if (!checkSkills(nurse, demandSlot)) {
    debugLogger.functionReturn('checkSkills', false);
    reasons.push({
      rule: 'Skills',
      reason: 'Rolle/Skill/Zertifikat fehlt',
      details: `Benötigt: ${demandSlot.required_skill.join(', ')}`
    });
  } else {
    debugLogger.functionReturn('checkSkills', true);
  }
  
  debugLogger.functionCall('checkOfficeWindow', [nurse, demandSlot]);
  if (!checkOfficeWindow(nurse, demandSlot)) {
    debugLogger.functionReturn('checkOfficeWindow', false);
    reasons.push({
      rule: 'Office',
      reason: 'Office-Fenster nicht verfügbar',
      details: `Office ab: ${nurse.office_from || 'nicht gesetzt'}`
    });
  } else {
    debugLogger.functionReturn('checkOfficeWindow', true);
  }
  
  debugLogger.functionCall('checkSaturdayOff', [nurse, demandSlot.date]);
  if (!checkSaturdayOff(nurse, demandSlot.date)) {
    debugLogger.functionReturn('checkSaturdayOff', false);
    reasons.push({
      rule: 'SaturdayOff',
      reason: 'Samstags-Frei aktiviert',
      details: 'Pflegekraft arbeitet nicht samstags'
    });
  } else {
    debugLogger.functionReturn('checkSaturdayOff', true);
  }
  
  debugLogger.functionCall('checkOnlyFD', [nurse, demandSlot.shift]);
  if (!checkOnlyFD(nurse, demandSlot.shift)) {
    debugLogger.functionReturn('checkOnlyFD', false);
    reasons.push({
      rule: 'OnlyFD',
      reason: 'Nur Frühdienst aktiviert',
      details: 'Pflegekraft arbeitet nur Frühdienst'
    });
  } else {
    debugLogger.functionReturn('checkOnlyFD', true);
  }
  
  const currentHours = context.assignedHours[nurse.email] || 0;
  debugLogger.functionCall('checkWeeklyHours', [nurse, currentHours, hours]);
  if (!checkWeeklyHours(nurse, currentHours, hours)) {
    debugLogger.functionReturn('checkWeeklyHours', false);
    reasons.push({
      rule: 'WeeklyHours',
      reason: 'Wochenstunden-Limit überschritten',
      details: `Aktuell: ${currentHours}h, Zusätzlich: ${hours}h, Max: ${nurse.max_weekly_hours || 'unbegrenzt'}h`
    });
  } else {
    debugLogger.functionReturn('checkWeeklyHours', true);
  }
  
  debugLogger.functionCall('checkOneShiftPerDay', [nurse, demandSlot.date, context.assignedByDay]);
  if (!checkOneShiftPerDay(nurse, demandSlot.date, context.assignedByDay)) {
    debugLogger.functionReturn('checkOneShiftPerDay', false);
    reasons.push({
      rule: 'OneShiftPerDay',
      reason: 'Bereits eine Schicht an diesem Tag',
      details: 'Maximal eine Schicht pro Tag erlaubt'
    });
  } else {
    debugLogger.functionReturn('checkOneShiftPerDay', true);
  }
  
  const lastShift = context.lastShiftByEmail[nurse.email] || null;
  debugLogger.functionCall('checkRestTime', [nurse, demandSlot, lastShift]);
  if (!checkRestTime(nurse, demandSlot, lastShift)) {
    debugLogger.functionReturn('checkRestTime', false);
    const restHours = lastShift ? 
      (lastShift.endDT ? hoursBetween(lastShift.endDT, startDT || new Date()) : 0) : 0;
    reasons.push({
      rule: 'RestTime',
      reason: 'Ruhezeit nicht eingehalten',
      details: `Ruhezeit: ${restHours.toFixed(1)}h, Mindestens: ${nurse.min_rest_hours || 12}h`
    });
  } else {
    debugLogger.functionReturn('checkRestTime', true);
  }
  
  debugLogger.functionCall('checkEarlyAfterNight', [nurse, demandSlot, lastShift]);
  if (!checkEarlyAfterNight(nurse, demandSlot, lastShift)) {
    debugLogger.functionReturn('checkEarlyAfterNight', false);
    reasons.push({
      rule: 'EarlyAfterNight',
      reason: 'Früh nach Nacht nicht erlaubt',
      details: 'Frühdienst am Folgetag nach Nachtdienst verboten'
    });
  } else {
    debugLogger.functionReturn('checkEarlyAfterNight', true);
  }
  
  debugLogger.functionCall('checkNightLimit', [nurse, demandSlot.shift, context.nightCount[nurse.email] || 0]);
  if (!checkNightLimit(nurse, demandSlot.shift, context.nightCount[nurse.email] || 0)) {
    debugLogger.functionReturn('checkNightLimit', false);
    reasons.push({
      rule: 'NightLimit',
      reason: 'Nachtlimit überschritten',
      details: `Nächte diese Woche: ${context.nightCount[nurse.email] || 0}, Max: ${nurse.max_night_shifts_week || 'unbegrenzt'}`
    });
  } else {
    debugLogger.functionReturn('checkNightLimit', true);
  }
  
  debugLogger.functionCall('checkConsecutiveDays', [nurse, demandSlot.date, context.workDays[nurse.email] || {}]);
  if (!checkConsecutiveDays(nurse, demandSlot.date, context.workDays[nurse.email] || {})) {
    debugLogger.functionReturn('checkConsecutiveDays', false);
    const consecutive = consecutiveIfAdded(context.workDays[nurse.email] || {}, demandSlot.date);
    reasons.push({
      rule: 'ConsecutiveDays',
      reason: 'Aufeinanderfolgende Tage überschritten',
      details: `Würde ${consecutive} aufeinanderfolgende Tage ergeben, Max: ${nurse.max_consecutive_days || 7}`
    });
  } else {
    debugLogger.functionReturn('checkConsecutiveDays', true);
  }
  
  debugLogger.functionCall('checkPDLOfficeOnly', [nurse, demandSlot]);
  if (!checkPDLOfficeOnly(nurse, demandSlot)) {
    debugLogger.functionReturn('checkPDLOfficeOnly', false);
    reasons.push({
      rule: 'PDLOfficeOnly',
      reason: 'PDL nur Office erlaubt',
      details: 'PDL/stPDL nur für Office-Schichten (außer Emergency)'
    });
  } else {
    debugLogger.functionReturn('checkPDLOfficeOnly', true);
  }
  
  debugLogger.functionCall('checkLateShiftLimit', [nurse, demandSlot.shift, context.lateCount[nurse.email] || 0]);
  if (!checkLateShiftLimit(nurse, demandSlot.shift, context.lateCount[nurse.email] || 0)) {
    debugLogger.functionReturn('checkLateShiftLimit', false);
    reasons.push({
      rule: 'LateShiftLimit',
      reason: 'Spätdienst-Limit überschritten',
      details: `Spätdienste diese Woche: ${context.lateCount[nurse.email] || 0}, Max: ${nurse.max_sd_per_month || 'unbegrenzt'}`
    });
  } else {
    debugLogger.functionReturn('checkLateShiftLimit', true);
  }
  
  const result = {
    ok: reasons.length === 0,
    reasons,
    hours,
    prefMatch
  };
  
  debugLogger.performance('dryRunAssign', startTime, { result });
  debugLogger.functionReturn('dryRunAssign', result);
  
  return result;
}

/**
 * Führt eine manuelle Zuweisung durch (Commit)
 */
export function commitAssign(
  nurse: Nurse,
  demandSlot: DemandRow,
  slot: number,
  context: AssignContext,
  rotaRows?: RotaRow[]
): string {
  const startTime = Date.now();
  debugLogger.functionCall('commitAssign', [nurse.email, demandSlot, slot], { context });
  
  const startDT = demandSlot.start_time ? parseDateTime(demandSlot.date, demandSlot.start_time) : null;
  const endDT = demandSlot.end_time ? parseDateTime(demandSlot.date, demandSlot.end_time) : null;
  const hours = (startDT && endDT) ?
    Math.max(0, hoursBetween(startDT, endDT) - (demandSlot.break_minutes || 0) / 60) :
    (SHIFT_LENGTHS[demandSlot.shift] || 8);
  
  const prefMatch = (nurse.preferred_shift_types || []).includes(demandSlot.shift);
  const name = nurse.name || nurse.email;
  
  debugLogger.functionCall('updateContext', [context, nurse.email, hours, demandSlot]);
  // Aktualisiere Kontext
  context.assignedHours[nurse.email] = (context.assignedHours[nurse.email] || 0) + hours;
  
  if (!context.assignedByDay[demandSlot.date]) {
    context.assignedByDay[demandSlot.date] = {};
  }
  context.assignedByDay[demandSlot.date][nurse.email] = true;
  
  if (!context.workDays[nurse.email]) {
    context.workDays[nurse.email] = {};
  }
  context.workDays[nurse.email][demandSlot.date] = true;
  
  if (demandSlot.shift === 'Nacht') {
    context.nightCount[nurse.email] = (context.nightCount[nurse.email] || 0) + 1;
  }
  
  if (demandSlot.shift === 'Spät') {
    context.lateCount[nurse.email] = (context.lateCount[nurse.email] || 0) + 1;
  }
  
  context.lastShiftByEmail[nurse.email] = {
    date: demandSlot.date,
    shift: demandSlot.shift,
    endDT: endDT || undefined
  };
  debugLogger.functionReturn('updateContext', context);
  
  debugLogger.functionCall('createRotaRow', [nurse, demandSlot, slot, hours, prefMatch]);
  // Erstelle Rota-Eintrag
  const rotaRow: RotaRow = {
    date: demandSlot.date,
    shift: demandSlot.shift,
    slot,
    nurse_email: nurse.email,
    nurse_name: name,
    skills_ok: demandSlot.required_skill.length > 0 ? true : 'n/a',
    pref_match: prefMatch,
    hours,
    comment: demandSlot.notes || '',
    meta: {
      id: uuidv4(),
      source: 'manual',
      createdAt: new Date().toISOString()
    }
  };
  
  if (rotaRows) {
    rotaRows.push(rotaRow);
  }
  debugLogger.functionReturn('createRotaRow', rotaRow);
  
  // Push to undo stack
  pushUndo({
    type: 'assign',
    assignmentId: rotaRow.meta!.id,
    context: context
  });
  
  debugLogger.performance('commitAssign', startTime, { result: 'success' });
  debugLogger.functionReturn('commitAssign', 'success');
  
  return rotaRow.meta!.id;
}

// Import der Regelprüfungen (vereinfacht für bessere Lesbarkeit)
function checkSkills(nurse: Nurse, demand: DemandRow): boolean {
  if (!demand.required_skill.length) return true;
  
  return demand.required_skill.every(skill => {
    const s = skill.toLowerCase();
    
    if (['pfk', 'phk', 'pdl', 'stpdl', 'brük', 'hw'].includes(s)) {
      return nurse.role.toLowerCase() === s;
    }
    
    if (s === 'bls' || s === 'acls') {
      const col = s === 'acls' ? 'cert_ACLS_until' : 'cert_BLS_until';
      const until = nurse[col];
      if (!until) return false;
      
      const untilDate = new Date(until);
      const checkDate = new Date(demand.date + 'T12:00:00');
      return untilDate >= checkDate;
    }
    
    return nurse.qualifications.map(q => q.toLowerCase()).includes(s);
  });
}

function checkOfficeWindow(nurse: Nurse, demand: DemandRow): boolean {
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

function checkSaturdayOff(nurse: Nurse, dateISO: string): boolean {
  if (!nurse.saturday_off) return true;
  
  const weekday = new Date(dateISO + 'T12:00:00').getDay();
  return weekday !== 6;
}

function checkOnlyFD(nurse: Nurse, shift: string): boolean {
  if (!nurse.only_fd) return true;
  return shift === 'Früh';
}

function checkWeeklyHours(nurse: Nurse, currentHours: number, additionalHours: number): boolean {
  const max = nurse.max_weekly_hours;
  if (!isFinite(max || 0)) return true;
  
  return (currentHours + additionalHours) <= (max || Infinity);
}

function checkOneShiftPerDay(nurse: Nurse, dateISO: string, assignedByDay: Record<string, Record<string, boolean>>): boolean {
  return !(assignedByDay[dateISO] && assignedByDay[dateISO][nurse.email]);
}

function checkRestTime(nurse: Nurse, demand: DemandRow, lastShift: { date: string; shift: string; endDT?: Date } | null): boolean {
  if (!lastShift) return true;
  
  const startDT = demand.start_time ? parseDateTime(demand.date, demand.start_time) : null;
  if (!startDT) return true;
  
  const lastEndDT = lastShift.endDT || (demand.shift === 'Nacht' ? 
    parseDateTime(lastShift.date, '08:00+1') : 
    parseDateTime(lastShift.date, '22:00'));
  
  if (!lastEndDT) return true;
  
  const restHours = hoursBetween(lastEndDT, startDT);
  const minRest = nurse.min_rest_hours || 12;
  
  return restHours >= minRest;
}

function checkEarlyAfterNight(nurse: Nurse, demand: DemandRow, lastShift: { date: string; shift: string } | null): boolean {
  if (!lastShift) return true;
  
  const isNextDay = (date1: string, date2: string): boolean => {
    const d1 = new Date(date1 + 'T12:00:00');
    const d2 = new Date(date2 + 'T12:00:00');
    return Math.round((d2.getTime() - d1.getTime()) / 86400000) === 1;
  };
  
  return !(lastShift.shift === 'Nacht' && 
           demand.shift === 'Früh' && 
           isNextDay(lastShift.date, demand.date));
}

function checkNightLimit(nurse: Nurse, shift: string, nightCount: number): boolean {
  if (shift !== 'Nacht') return true;
  
  const maxNight = nurse.max_night_shifts_week || 999;
  return nightCount < maxNight;
}

function checkConsecutiveDays(nurse: Nurse, dateISO: string, workDays: Record<string, boolean>): boolean {
  const consecutive = consecutiveIfAdded(workDays, dateISO);
  const maxConsec = nurse.max_consecutive_days || 7;
  
  return consecutive <= maxConsec;
}

function checkPDLOfficeOnly(nurse: Nurse, demand: DemandRow): boolean {
  const role = nurse.role.toLowerCase();
  if (!['pdl', 'stpdl'].includes(role)) return true;
  
  const unit = String(demand.unit_name || '').toLowerCase();
  const notes = String(demand.notes || '').toLowerCase();
  
  if (unit !== 'office' && !notes.includes('emergency')) return false;
  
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

function checkLateShiftLimit(nurse: Nurse, shift: string, lateCount: number): boolean {
  if (shift !== 'Spät') return true;
  if (!nurse.max_sd_per_month) return true;
  
  return lateCount < 1;
}

function coversWindow(fromHHMM: string, toHHMM: string, startHHMM: string, endHHMM: string): boolean {
  if (!fromHHMM || !toHHMM) return true;
  
  function toMinutes(timeStr: string): number {
    const plusDay = /\+1$/.test(timeStr);
    const time = timeStr.replace('+1', '');
    const parts = time.split(':');
    const hours = parseInt(parts[0], 10);
    const minutes = parseInt(parts[1], 10);
    return (plusDay ? 1440 : 0) + hours * 60 + minutes;
  }
  
  const from = toMinutes(fromHHMM);
  const to = toMinutes(toHHMM);
  const start = toMinutes(startHHMM);
  const end = toMinutes(endHHMM || startHHMM);
  
  return from <= start && end <= to;
}

function consecutiveIfAdded(workDaysMap: Record<string, boolean>, dateISO: string): number {
  function shiftISO(dateStr: string, days: number): string {
    const d = new Date(dateStr + 'T12:00:00');
    d.setDate(d.getDate() + days);
    return d.toISOString().split('T')[0];
  }
  
  let left = 0;
  let right = 0;
  
  let d = shiftISO(dateISO, -1);
  while (workDaysMap && workDaysMap[d]) {
    left++;
    d = shiftISO(d, -1);
  }
  
  d = shiftISO(dateISO, +1);
  while (workDaysMap && workDaysMap[d]) {
    right++;
    d = shiftISO(d, +1);
  }
  
  return 1 + left + right;
}

// Undo/Redo Stack Management
interface UndoOperation {
  type: 'assign' | 'remove' | 'swap';
  timestamp: string;
  assignmentId?: string;
  aId?: string;
  bId?: string;
  assignment?: RotaRow;
  assignmentA?: RotaRow;
  assignmentB?: RotaRow;
  context: AssignContext;
}

let undoStack: UndoOperation[] = [];
let redoStack: UndoOperation[] = [];
const MAX_UNDO_STACK = 50;

function pushUndo(operation: Omit<UndoOperation, 'timestamp'>): void {
  const fullOperation: UndoOperation = {
    ...operation,
    timestamp: new Date().toISOString()
  };
  
  undoStack.push(fullOperation);
  redoStack = []; // Clear redo stack when new operation is added
  
  // Limit stack size
  if (undoStack.length > MAX_UNDO_STACK) {
    undoStack = undoStack.slice(-MAX_UNDO_STACK);
  }
  
  debugLogger.functionCall('pushUndo', [operation.type], { stackSize: undoStack.length });
}

/**
 * Entfernt eine Zuweisung aus der Rota
 */
export function commitRemove(
  assignmentId: string,
  context: AssignContext,
  rotaRows?: RotaRow[]
): { success: boolean; message: string } {
  const startTime = Date.now();
  debugLogger.functionCall('commitRemove', [assignmentId], { context });
  
  // Finde die Zuweisung
  if (!rotaRows) {
    const message = 'ASSIGN.REMOVE.FAIL - Keine RotaRows verfügbar';
    debugLogger.functionReturn('commitRemove', { success: false, message });
    return { success: false, message };
  }
  
  const assignmentIndex = rotaRows.findIndex(row => row.meta?.id === assignmentId);
  if (assignmentIndex === -1) {
    const message = 'ASSIGN.REMOVE.NOT_FOUND';
    debugLogger.functionReturn('commitRemove', { success: false, message });
    return { success: false, message };
  }
  
  const assignment = rotaRows[assignmentIndex];
  
  // Push to undo stack before removal
  pushUndo({
    type: 'remove',
    assignmentId,
    assignment: { ...assignment },
    context: JSON.parse(JSON.stringify(context))
  });
  
  // Rollback Zähler
  context.assignedHours[assignment.nurse_email] = 
    (context.assignedHours[assignment.nurse_email] || 0) - assignment.hours;
  
  if (context.assignedByDay[assignment.date]) {
    delete context.assignedByDay[assignment.date][assignment.nurse_email];
  }
  
  if (context.workDays[assignment.nurse_email]) {
    delete context.workDays[assignment.nurse_email][assignment.date];
  }
  
  if (assignment.shift === 'Nacht') {
    context.nightCount[assignment.nurse_email] = 
      Math.max(0, (context.nightCount[assignment.nurse_email] || 0) - 1);
  }
  
  if (assignment.shift === 'Spät') {
    context.lateCount[assignment.nurse_email] = 
      Math.max(0, (context.lateCount[assignment.nurse_email] || 0) - 1);
  }
  
  // Recalculate lastShiftByEmail
  const remainingShifts = rotaRows
    .filter((_, index) => index !== assignmentIndex)
    .filter(row => row.nurse_email === assignment.nurse_email)
    .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  
  if (remainingShifts.length > 0) {
    const lastShift = remainingShifts[0];
    const endDT = lastShift.shift === 'Nacht' ? 
      parseDateTime(lastShift.date, '08:00+1') : 
      parseDateTime(lastShift.date, '22:00');
    context.lastShiftByEmail[assignment.nurse_email] = {
      date: lastShift.date,
      shift: lastShift.shift,
      endDT: endDT || undefined
    };
  } else {
    delete context.lastShiftByEmail[assignment.nurse_email];
  }
  
  // Remove from rota
  rotaRows.splice(assignmentIndex, 1);
  
  const message = 'ASSIGN.REMOVE.OK';
  debugLogger.performance('commitRemove', startTime, { result: 'success' });
  debugLogger.functionReturn('commitRemove', { success: true, message });
  
  return { success: true, message };
}

/**
 * Führt einen Dry-Run für einen Swap durch
 */
export function dryRunSwap(
  aId: string,
  bId: string,
  context: AssignContext,
  rotaRows?: RotaRow[]
): { ok: boolean; reasons: RuleFail[] } {
  const startTime = Date.now();
  debugLogger.functionCall('dryRunSwap', [aId, bId], { context });
  
  const reasons: RuleFail[] = [];
  
  // Finde beide Assignments
  if (!rotaRows) {
    reasons.push({
      rule: 'ROTA_ROWS_MISSING',
      reason: 'Keine RotaRows verfügbar',
      details: 'RotaRows Parameter fehlt'
    });
    return { ok: false, reasons };
  }
  
  const assignmentA = rotaRows.find(row => row.meta?.id === aId);
  const assignmentB = rotaRows.find(row => row.meta?.id === bId);
  
  if (!assignmentA || !assignmentB) {
    reasons.push({
      rule: 'HARD_RULES',
      reason: 'Assignment nicht gefunden',
      details: `A: ${assignmentA ? 'OK' : 'NICHT GEFUNDEN'}, B: ${assignmentB ? 'OK' : 'NICHT GEFUNDEN'}`
    });
    debugLogger.functionReturn('dryRunSwap', { ok: false, reasons });
    return { ok: false, reasons };
  }
  
  // Erstelle temporäre Demand-Slots für die Regelprüfung
  const demandA: DemandRow = {
    date: assignmentA.date,
    shift: assignmentA.shift,
    start_time: '06:00', // Default
    end_time: '14:00',
    needed: 1,
    required_skill: [],
    preferred_skills: [],
    unit_name: 'Tour',
    priority: 'normal',
    break_minutes: 30,
    notes: ''
  };
  
  const demandB: DemandRow = {
    date: assignmentB.date,
    shift: assignmentB.shift,
    start_time: '06:00', // Default
    end_time: '14:00',
    needed: 1,
    required_skill: [],
    preferred_skills: [],
    unit_name: 'Tour',
    priority: 'normal',
    break_minutes: 30,
    notes: ''
  };
  
  // Erstelle temporäre Nurse-Objekte (vereinfacht)
  const nurseA: Nurse = {
    email: assignmentA.nurse_email,
    name: assignmentA.nurse_name,
    role: 'PFK', // Default, sollte aus DB kommen
    unit: 'Tour',
    qualifications: [],
    desired_weekly_hours: 40,
    max_weekly_hours: 40,
    min_rest_hours: 12,
    max_night_shifts_week: 3,
    max_consecutive_days: 7,
    preferred_shift_types: [],
    preferred_units: [],
    saturday_off: false,
    only_fd: false,
    active: true
  };
  
  const nurseB: Nurse = {
    email: assignmentB.nurse_email,
    name: assignmentB.nurse_name,
    role: 'PFK', // Default, sollte aus DB kommen
    unit: 'Tour',
    qualifications: [],
    desired_weekly_hours: 40,
    max_weekly_hours: 40,
    min_rest_hours: 12,
    max_night_shifts_week: 3,
    max_consecutive_days: 7,
    preferred_shift_types: [],
    preferred_units: [],
    saturday_off: false,
    only_fd: false,
    active: true
  };
  
  // Simuliere Swap: A bekommt B's Slot, B bekommt A's Slot
  const tempContextA = JSON.parse(JSON.stringify(context));
  const tempContextB = JSON.parse(JSON.stringify(context));
  
  // Entferne beide aus dem Kontext
  tempContextA.assignedHours[assignmentA.nurse_email] = 
    (tempContextA.assignedHours[assignmentA.nurse_email] || 0) - assignmentA.hours;
  tempContextA.assignedHours[assignmentB.nurse_email] = 
    (tempContextA.assignedHours[assignmentB.nurse_email] || 0) - assignmentB.hours;
  
  if (tempContextA.assignedByDay[assignmentA.date]) {
    delete tempContextA.assignedByDay[assignmentA.date][assignmentA.nurse_email];
  }
  if (tempContextA.assignedByDay[assignmentB.date]) {
    delete tempContextA.assignedByDay[assignmentB.date][assignmentB.nurse_email];
  }
  
  // Prüfe A in B's Slot
  const dryRunA = dryRunAssign(nurseA, demandB, tempContextA);
  if (!dryRunA.ok) {
    reasons.push(...dryRunA.reasons.map(r => ({
      ...r,
      rule: `A→B: ${r.rule}`,
      reason: `A kann nicht in B's Slot: ${r.reason}`
    })));
  }
  
  // Prüfe B in A's Slot
  const dryRunB = dryRunAssign(nurseB, demandA, tempContextB);
  if (!dryRunB.ok) {
    reasons.push(...dryRunB.reasons.map(r => ({
      ...r,
      rule: `B→A: ${r.rule}`,
      reason: `B kann nicht in A's Slot: ${r.reason}`
    })));
  }
  
  const result = { ok: reasons.length === 0, reasons };
  debugLogger.performance('dryRunSwap', startTime, { result });
  debugLogger.functionReturn('dryRunSwap', result);
  
  return result;
}

/**
 * Führt einen Swap durch
 */
export function commitSwap(
  aId: string,
  bId: string,
  context: AssignContext,
  rotaRows?: RotaRow[]
): { success: boolean; message: string } {
  const startTime = Date.now();
  debugLogger.functionCall('commitSwap', [aId, bId], { context });
  
  // Finde beide Assignments
  if (!rotaRows) {
    const message = 'ASSIGN.SWAP.FAIL - Keine RotaRows verfügbar';
    debugLogger.functionReturn('commitSwap', { success: false, message });
    return { success: false, message };
  }
  
  const assignmentAIndex = rotaRows.findIndex(row => row.meta?.id === aId);
  const assignmentBIndex = rotaRows.findIndex(row => row.meta?.id === bId);
  
  if (assignmentAIndex === -1 || assignmentBIndex === -1) {
    const message = 'ASSIGN.SWAP.FAIL - Assignment nicht gefunden';
    debugLogger.functionReturn('commitSwap', { success: false, message });
    return { success: false, message };
  }
  
  const assignmentA = rotaRows[assignmentAIndex];
  const assignmentB = rotaRows[assignmentBIndex];
  
  // Push to undo stack before swap
  pushUndo({
    type: 'swap',
    aId,
    bId,
    assignmentA: { ...assignmentA },
    assignmentB: { ...assignmentB },
    context: JSON.parse(JSON.stringify(context))
  });
  
  // Tausche nurse_email und nurse_name
  const tempEmail = assignmentA.nurse_email;
  const tempName = assignmentA.nurse_name;
  
  assignmentA.nurse_email = assignmentB.nurse_email;
  assignmentA.nurse_name = assignmentB.nurse_name;
  assignmentA.meta = {
    ...assignmentA.meta,
    id: assignmentA.meta?.id || uuidv4(),
    source: 'swap',
    createdAt: assignmentA.meta?.createdAt || new Date().toISOString(),
    updatedAt: new Date().toISOString()
  };
  
  assignmentB.nurse_email = tempEmail;
  assignmentB.nurse_name = tempName;
  assignmentB.meta = {
    ...assignmentB.meta,
    id: assignmentB.meta?.id || uuidv4(),
    source: 'swap',
    createdAt: assignmentB.meta?.createdAt || new Date().toISOString(),
    updatedAt: new Date().toISOString()
  };
  
  // Update context counters
  // A bekommt B's Stunden
  context.assignedHours[assignmentA.nurse_email] = 
    (context.assignedHours[assignmentA.nurse_email] || 0) + assignmentA.hours;
  context.assignedHours[assignmentB.nurse_email] = 
    (context.assignedHours[assignmentB.nurse_email] || 0) + assignmentB.hours;
  
  // Update assignedByDay
  if (!context.assignedByDay[assignmentA.date]) {
    context.assignedByDay[assignmentA.date] = {};
  }
  if (!context.assignedByDay[assignmentB.date]) {
    context.assignedByDay[assignmentB.date] = {};
  }
  
  context.assignedByDay[assignmentA.date][assignmentA.nurse_email] = true;
  context.assignedByDay[assignmentB.date][assignmentB.nurse_email] = true;
  
  // Update workDays
  if (!context.workDays[assignmentA.nurse_email]) {
    context.workDays[assignmentA.nurse_email] = {};
  }
  if (!context.workDays[assignmentB.nurse_email]) {
    context.workDays[assignmentB.nurse_email] = {};
  }
  
  context.workDays[assignmentA.nurse_email][assignmentA.date] = true;
  context.workDays[assignmentB.nurse_email][assignmentB.date] = true;
  
  // Update night/late counts
  if (assignmentA.shift === 'Nacht') {
    context.nightCount[assignmentA.nurse_email] = (context.nightCount[assignmentA.nurse_email] || 0) + 1;
  }
  if (assignmentB.shift === 'Nacht') {
    context.nightCount[assignmentB.nurse_email] = (context.nightCount[assignmentB.nurse_email] || 0) + 1;
  }
  
  if (assignmentA.shift === 'Spät') {
    context.lateCount[assignmentA.nurse_email] = (context.lateCount[assignmentA.nurse_email] || 0) + 1;
  }
  if (assignmentB.shift === 'Spät') {
    context.lateCount[assignmentB.nurse_email] = (context.lateCount[assignmentB.nurse_email] || 0) + 1;
  }
  
  // Update lastShiftByEmail
  const endDTA = assignmentA.shift === 'Nacht' ? 
    parseDateTime(assignmentA.date, '08:00+1') : 
    parseDateTime(assignmentA.date, '22:00');
  const endDTB = assignmentB.shift === 'Nacht' ? 
    parseDateTime(assignmentB.date, '08:00+1') : 
    parseDateTime(assignmentB.date, '22:00');
  
  context.lastShiftByEmail[assignmentA.nurse_email] = {
    date: assignmentA.date,
    shift: assignmentA.shift,
    endDT: endDTA || undefined
  };
  context.lastShiftByEmail[assignmentB.nurse_email] = {
    date: assignmentB.date,
    shift: assignmentB.shift,
    endDT: endDTB || undefined
  };
  
  const message = 'ASSIGN.SWAP.OK';
  debugLogger.performance('commitSwap', startTime, { result: 'success' });
  debugLogger.functionReturn('commitSwap', { success: true, message });
  
  return { success: true, message };
}

/**
 * Erstellt AssignmentMeta für neue Zuweisungen
 */
export function createAssignmentMeta(source: 'auto' | 'manual' | 'swap', audit?: string): AssignmentMeta {
  return {
    id: uuidv4(),
    source,
    createdAt: new Date().toISOString(),
    audit
  };
}

// Undo/Redo functionality
function undo(): boolean {
  if (undoStack.length === 0) {
    debugLogger.functionCall('undo', [], { result: 'stack_empty' });
    return false;
  }
  
  const operation = undoStack.pop();
  if (!operation) return false;
  
  try {
    // Execute undo operation
    switch (operation.type) {
      case 'assign':
        // Remove the assignment that was added
        if (operation.assignmentId) {
          commitRemove(operation.assignmentId, operation.context);
        }
        break;
      case 'remove':
        // Re-add the assignment that was removed
        if (operation.assignment) {
          // Create a mock nurse and demand from the RotaRow
          const mockNurse: Nurse = {
            email: operation.assignment.nurse_email,
            name: operation.assignment.nurse_name,
            role: 'PFK',
            unit: 'Tour',
            qualifications: [],
            desired_weekly_hours: 40,
            max_weekly_hours: 40,
            min_rest_hours: 12,
            max_night_shifts_week: 3,
            max_consecutive_days: 7,
            preferred_shift_types: [],
            preferred_units: [],
            saturday_off: false,
            only_fd: false,
            active: true
          };
          const mockDemand: DemandRow = {
            date: operation.assignment.date,
            shift: operation.assignment.shift,
            start_time: '06:00',
            end_time: '14:00',
            needed: 1,
            required_skill: [],
            preferred_skills: [],
            unit_name: 'Tour',
            priority: 'normal',
            break_minutes: 30,
            notes: operation.assignment.comment
          };
          commitAssign(mockNurse, mockDemand, operation.assignment.slot, operation.context);
        }
        break;
      case 'swap':
        // Swap back the assignments
        if (operation.aId && operation.bId) {
          commitSwap(operation.aId, operation.bId, operation.context);
        }
        break;
    }
    
    // Move to redo stack
    redoStack.push(operation);
    debugLogger.functionCall('undo', [operation.type], { result: 'executed' });
    return true;
  } catch (error) {
    debugLogger.errorAnalysis(new Error(String(error)), { operation: operation.type });
    return false;
  }
}

function redo(): boolean {
  if (redoStack.length === 0) {
    debugLogger.functionCall('redo', [], { result: 'stack_empty' });
    return false;
  }
  
  const operation = redoStack.pop();
  if (!operation) return false;
  
  try {
    // Execute redo operation
    switch (operation.type) {
      case 'assign':
        // Re-add the assignment
        if (operation.assignment) {
          // Create a mock nurse and demand from the RotaRow
          const mockNurse: Nurse = {
            email: operation.assignment.nurse_email,
            name: operation.assignment.nurse_name,
            role: 'PFK',
            unit: 'Tour',
            qualifications: [],
            desired_weekly_hours: 40,
            max_weekly_hours: 40,
            min_rest_hours: 12,
            max_night_shifts_week: 3,
            max_consecutive_days: 7,
            preferred_shift_types: [],
            preferred_units: [],
            saturday_off: false,
            only_fd: false,
            active: true
          };
          const mockDemand: DemandRow = {
            date: operation.assignment.date,
            shift: operation.assignment.shift,
            start_time: '06:00',
            end_time: '14:00',
            needed: 1,
            required_skill: [],
            preferred_skills: [],
            unit_name: 'Tour',
            priority: 'normal',
            break_minutes: 30,
            notes: operation.assignment.comment
          };
          commitAssign(mockNurse, mockDemand, operation.assignment.slot, operation.context);
        }
        break;
      case 'remove':
        // Remove the assignment again
        if (operation.assignmentId) {
          commitRemove(operation.assignmentId, operation.context);
        }
        break;
      case 'swap':
        // Swap the assignments again
        if (operation.aId && operation.bId) {
          commitSwap(operation.aId, operation.bId, operation.context);
        }
        break;
    }
    
    // Move back to undo stack
    undoStack.push(operation);
    debugLogger.functionCall('redo', [operation.type], { result: 'executed' });
    return true;
  } catch (error) {
    debugLogger.errorAnalysis(new Error(String(error)), { operation: operation.type });
    return false;
  }
}

// Export all functions
export {
  pushUndo,
  undo,
  redo
};
