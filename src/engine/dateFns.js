// Datumsfunktionen für Pflege-Kopilot Engine
// Portiert von Google Apps Script Code.gs
/**
 * Konvertiert ein Datum zu ISO-Format (YYYY-MM-DD)
 */
export function toISO(date) {
    if (!date)
        return '';
    if (date instanceof Date && !isNaN(date.getTime())) {
        return date.toISOString().split('T')[0];
    }
    const s = String(date || '').trim();
    // Bereits ISO-Format?
    let m = s.match(/^(\d{4})-(\d{2})-(\d{2})$/);
    if (m)
        return s;
    // DD.MM.YYYY Format?
    m = s.match(/^(\d{1,2})\.(\d{1,2})\.(\d{4})$/);
    if (m) {
        const year = m[3];
        const month = ('0' + m[2]).slice(-2);
        const day = ('0' + m[1]).slice(-2);
        return `${year}-${month}-${day}`;
    }
    return '';
}
/**
 * Parst ein Datum mit Zeit zu Date-Objekt
 */
export function parseDateTime(dateISO, hhmm) {
    if (!dateISO || !hhmm)
        return null;
    const plusDay = /\+1$/.test(hhmm);
    const timeStr = hhmm.replace('+1', '');
    const parts = timeStr.split(':');
    if (parts.length !== 2)
        return null;
    const hours = parseInt(parts[0], 10);
    const minutes = parseInt(parts[1], 10);
    if (isNaN(hours) || isNaN(minutes))
        return null;
    const date = new Date(dateISO + 'T' +
        ('0' + hours).slice(-2) + ':' +
        ('0' + minutes).slice(-2) + ':00');
    if (plusDay) {
        date.setDate(date.getDate() + 1);
    }
    return date;
}
/**
 * Berechnet Stunden zwischen zwei Datums-Objekten
 */
export function hoursBetween(start, end) {
    return (end.getTime() - start.getTime()) / (1000 * 60 * 60);
}
/**
 * Berechnet ISO-Woche für ein Datum
 */
export function isoWeek(date) {
    const d = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
    d.setUTCDate(d.getUTCDate() + 4 - (d.getUTCDay() || 7));
    const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
    const week = Math.ceil((((d.getTime() - yearStart.getTime()) / 86400000) + 1) / 7);
    return { week, year: d.getUTCFullYear() };
}
/**
 * Generiert alle Wochentage (7 Tage) ab einem Montag
 */
export function weekDates(monday) {
    const dates = [];
    for (let i = 0; i < 7; i++) {
        const date = new Date(monday);
        date.setDate(monday.getDate() + i);
        date.setHours(12, 0, 0, 0);
        dates.push(date);
    }
    return dates;
}
/**
 * Findet alle Montage, die einen Monat abdecken
 */
export function mondaysCoveringMonth(year, month) {
    const first = new Date(year, month, 1);
    first.setHours(12, 0, 0, 0);
    const last = new Date(year, month + 1, 0);
    last.setHours(12, 0, 0, 0);
    // Finde den ersten Montag des Monats oder davor
    const firstMonday = new Date(first);
    const dayOfWeek = firstMonday.getDay();
    const daysToMonday = (dayOfWeek + 6) % 7; // Montag = 1, Sonntag = 0
    firstMonday.setDate(first.getDate() - daysToMonday);
    const mondays = [];
    const current = new Date(firstMonday);
    // Alle Montage bis einschließlich des letzten Tages des Monats
    while (current <= last || current < new Date(year, month + 1, 1)) {
        mondays.push({ monday: new Date(current) });
        current.setDate(current.getDate() + 7);
    }
    return mondays;
}
/**
 * Nächster Monat
 */
export function nextMonth() {
    const now = new Date();
    const year = now.getFullYear();
    const month = now.getMonth();
    const nextMonth = (month + 1) % 12;
    const nextYear = year + (month === 11 ? 1 : 0);
    return { year: nextYear, month: nextMonth };
}
/**
 * Prüft ob ein Datum der Folgetag ist
 */
export function isNextDay(date1, date2) {
    const d1 = new Date(date1 + 'T12:00:00');
    const d2 = new Date(date2 + 'T12:00:00');
    return Math.round((d2.getTime() - d1.getTime()) / 86400000) === 1;
}
/**
 * Berechnet aufeinanderfolgende Arbeitstage wenn ein Tag hinzugefügt wird
 */
export function consecutiveIfAdded(workDaysMap, dateISO) {
    function shiftISO(dateStr, days) {
        const d = new Date(dateStr + 'T12:00:00');
        d.setDate(d.getDate() + days);
        return d.toISOString().split('T')[0];
    }
    let left = 0;
    let right = 0;
    // Zähle Tage nach links
    let d = shiftISO(dateISO, -1);
    while (workDaysMap && workDaysMap[d]) {
        left++;
        d = shiftISO(d, -1);
    }
    // Zähle Tage nach rechts
    d = shiftISO(dateISO, +1);
    while (workDaysMap && workDaysMap[d]) {
        right++;
        d = shiftISO(d, +1);
    }
    return 1 + left + right;
}
/**
 * Prüft ob ein Zeitfenster ein anderes abdeckt
 */
export function coversWindow(fromHHMM, toHHMM, startHHMM, endHHMM) {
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
/**
 * Konvertiert zu HH:MM Format
 */
export function asHHMM(value) {
    if (value == null || value === '')
        return '';
    if (value instanceof Date && !isNaN(value.getTime())) {
        return ('0' + value.getHours()).slice(-2) + ':' + ('0' + value.getMinutes()).slice(-2);
    }
    const s = String(value).trim();
    let m = s.match(/^(\d{1,2}):(\d{1,2})(?:\s*(?:\+1)?)?$/);
    if (m) {
        const hours = ('0' + parseInt(m[1], 10)).slice(-2);
        const minutes = ('0' + parseInt(m[2], 10)).slice(-2);
        return `${hours}:${minutes}`;
    }
    const n = Number(s.replace(',', '.'));
    if (!isNaN(n)) {
        const hours = Math.floor(n);
        const minutes = Math.round((n - hours) * 60);
        return ('0' + hours).slice(-2) + ':' + ('0' + minutes).slice(-2);
    }
    return s;
}
/**
 * Konvertiert zu Date oder null
 */
export function toDateOrNull(value) {
    if (!value)
        return null;
    if (value instanceof Date && !isNaN(value.getTime()))
        return value;
    const s = String(value).trim();
    // DD.MM.YYYY
    let m = s.match(/^(\d{1,2})\.(\d{1,2})\.(\d{4})$/);
    if (m) {
        return new Date(parseInt(m[3], 10), parseInt(m[2], 10) - 1, parseInt(m[1], 10));
    }
    // YYYY-MM-DD
    m = s.match(/^(\d{4})-(\d{2})-(\d{2})$/);
    if (m) {
        return new Date(parseInt(m[1], 10), parseInt(m[2], 10) - 1, parseInt(m[3], 10));
    }
    const d = new Date(s);
    return isNaN(d.getTime()) ? null : d;
}
/**
 * Hilfsfunktion für 2-stellige Zahlen
 */
export function pad2(n) {
    return (n < 10 ? '0' : '') + n;
}
