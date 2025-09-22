// Manuelle Zuweisung für Pflege-Kopilot Engine
// Dry-Run und Commit-Funktionen für manuelle Schichtzuweisungen
import { parseDateTime, hoursBetween } from './dateFns.js';
import { SHIFT_LENGTHS } from './constants.js';
import { debugLogger } from '../lib/logger.js';
/**
 * Führt einen Dry-Run für eine manuelle Zuweisung durch
 */
export function dryRunAssign(nurse, demandSlot, context) {
    const startTime = Date.now();
    debugLogger.functionCall('dryRunAssign', [nurse.email, demandSlot], { context });
    const reasons = [];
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
    }
    else {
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
    }
    else {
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
    }
    else {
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
    }
    else {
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
    }
    else {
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
    }
    else {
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
    }
    else {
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
    }
    else {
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
    }
    else {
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
    }
    else {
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
    }
    else {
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
    }
    else {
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
export function commitAssign(nurse, demandSlot, slot, context, rotaRows) {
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
        endDT
    };
    debugLogger.functionReturn('updateContext', context);
    debugLogger.functionCall('createRotaRow', [nurse, demandSlot, slot, hours, prefMatch]);
    // Erstelle Rota-Eintrag
    const rotaRow = {
        date: demandSlot.date,
        shift: demandSlot.shift,
        slot,
        nurse_email: nurse.email,
        nurse_name: name,
        skills_ok: demandSlot.required_skill.length > 0 ? true : 'n/a',
        pref_match: prefMatch,
        hours,
        comment: demandSlot.notes || ''
    };
    rotaRows.push(rotaRow);
    debugLogger.functionReturn('createRotaRow', rotaRow);
    debugLogger.performance('commitAssign', startTime, { result: 'success' });
    debugLogger.functionReturn('commitAssign', 'success');
}
// Import der Regelprüfungen (vereinfacht für bessere Lesbarkeit)
function checkSkills(nurse, demand) {
    if (!demand.required_skill.length)
        return true;
    return demand.required_skill.every(skill => {
        const s = skill.toLowerCase();
        if (['pfk', 'phk', 'pdl', 'stpdl', 'brük', 'hw'].includes(s)) {
            return nurse.role.toLowerCase() === s;
        }
        if (s === 'bls' || s === 'acls') {
            const col = s === 'acls' ? 'cert_ACLS_until' : 'cert_BLS_until';
            const until = nurse[col];
            if (!until)
                return false;
            const untilDate = new Date(until);
            const checkDate = new Date(demand.date + 'T12:00:00');
            return untilDate >= checkDate;
        }
        return nurse.qualifications.map(q => q.toLowerCase()).includes(s);
    });
}
function checkOfficeWindow(nurse, demand) {
    if (String(demand.unit_name || '').toLowerCase() !== 'office')
        return true;
    if (nurse.office_from && demand.start_time) {
        return coversWindow(nurse.office_from, '23:59', demand.start_time, demand.end_time || demand.start_time);
    }
    return true;
}
function checkSaturdayOff(nurse, dateISO) {
    if (!nurse.saturday_off)
        return true;
    const weekday = new Date(dateISO + 'T12:00:00').getDay();
    return weekday !== 6;
}
function checkOnlyFD(nurse, shift) {
    if (!nurse.only_fd)
        return true;
    return shift === 'Früh';
}
function checkWeeklyHours(nurse, currentHours, additionalHours) {
    const max = nurse.max_weekly_hours;
    if (!isFinite(max || 0))
        return true;
    return (currentHours + additionalHours) <= (max || Infinity);
}
function checkOneShiftPerDay(nurse, dateISO, assignedByDay) {
    return !(assignedByDay[dateISO] && assignedByDay[dateISO][nurse.email]);
}
function checkRestTime(nurse, demand, lastShift) {
    if (!lastShift)
        return true;
    const startDT = demand.start_time ? parseDateTime(demand.date, demand.start_time) : null;
    if (!startDT)
        return true;
    const lastEndDT = lastShift.endDT || (demand.shift === 'Nacht' ?
        parseDateTime(lastShift.date, '08:00+1') :
        parseDateTime(lastShift.date, '22:00'));
    if (!lastEndDT)
        return true;
    const restHours = hoursBetween(lastEndDT, startDT);
    const minRest = nurse.min_rest_hours || 12;
    return restHours >= minRest;
}
function checkEarlyAfterNight(nurse, demand, lastShift) {
    if (!lastShift)
        return true;
    const isNextDay = (date1, date2) => {
        const d1 = new Date(date1 + 'T12:00:00');
        const d2 = new Date(date2 + 'T12:00:00');
        return Math.round((d2.getTime() - d1.getTime()) / 86400000) === 1;
    };
    return !(lastShift.shift === 'Nacht' &&
        demand.shift === 'Früh' &&
        isNextDay(lastShift.date, demand.date));
}
function checkNightLimit(nurse, shift, nightCount) {
    if (shift !== 'Nacht')
        return true;
    const maxNight = nurse.max_night_shifts_week || 999;
    return nightCount < maxNight;
}
function checkConsecutiveDays(nurse, dateISO, workDays) {
    const consecutive = consecutiveIfAdded(workDays, dateISO);
    const maxConsec = nurse.max_consecutive_days || 7;
    return consecutive <= maxConsec;
}
function checkPDLOfficeOnly(nurse, demand) {
    const role = nurse.role.toLowerCase();
    if (!['pdl', 'stpdl'].includes(role))
        return true;
    const unit = String(demand.unit_name || '').toLowerCase();
    const notes = String(demand.notes || '').toLowerCase();
    if (unit !== 'office' && !notes.includes('emergency'))
        return false;
    if (nurse.office_from && demand.start_time) {
        return coversWindow(nurse.office_from, '23:59', demand.start_time, demand.end_time || demand.start_time);
    }
    return true;
}
function checkLateShiftLimit(nurse, shift, lateCount) {
    if (shift !== 'Spät')
        return true;
    if (!nurse.max_sd_per_month)
        return true;
    return lateCount < 1;
}
function coversWindow(fromHHMM, toHHMM, startHHMM, endHHMM) {
    if (!fromHHMM || !toHHMM)
        return true;
    function toMinutes(timeStr) {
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
function consecutiveIfAdded(workDaysMap, dateISO) {
    function shiftISO(dateStr, days) {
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
