// Bedarfsvorlagen für Pflege-Kopilot Engine
// Portiert von Google Apps Script Code.gs
import { weekDates, mondaysCoveringMonth } from './dateFns.js';
/**
 * Erstellt Standard-Bedarf für eine Woche (Eldebna-Defaults)
 */
export function createStandardWeekDemand(mondayISO) {
    const monday = new Date(mondayISO + 'T12:00:00');
    const days = weekDates(monday);
    const rows = [];
    days.forEach(date => {
        const iso = date.toISOString().split('T')[0];
        const weekday = date.getDay(); // 0=So, 6=Sa
        const isWeekend = (weekday === 0 || weekday === 6);
        // Basis-Block: PFK & PHK Touren
        const pfkFD = isWeekend ? 1 : 2;
        pushRow(rows, iso, 'Früh', '06:00', '14:00', pfkFD, ['PFK'], [], 'Tour', 'normal', 30, '');
        const phkFD = isWeekend ? 2 : 3;
        const phkSD = 2;
        pushRow(rows, iso, 'Früh', '06:00', '14:00', phkFD, ['PHK'], [], 'Tour', 'normal', 30, '');
        pushRow(rows, iso, 'Spät', '14:00', '22:00', phkSD, ['PHK'], [], 'Tour', 'normal', 30, '');
        // HW Mo–Fr
        if (!isWeekend) {
            pushRow(rows, iso, 'Früh', '06:00', '14:00', 2, ['HW'], [], 'Haushalt', 'normal', 30, '');
        }
        // Büro Mo–Fr (PDL, stPDL, BrüK)
        if (!isWeekend) {
            pushRow(rows, iso, 'Früh', '08:00', '16:00', 1, ['PDL'], [], 'Office', 'normal', 30, 'Büro PDL');
            pushRow(rows, iso, 'Früh', '08:00', '16:00', 1, ['stPDL'], [], 'Office', 'normal', 30, 'Büro stv. PDL');
            pushRow(rows, iso, 'Früh', '08:00', '16:00', 2, ['BrüK'], [], 'Office', 'normal', 30, 'Bürokräfte');
        }
    });
    return rows;
}
/**
 * Erstellt Zufalls-Bedarf für eine Woche (Stress-Test)
 */
export function createRandomWeekDemand(mondayISO) {
    const monday = new Date(mondayISO + 'T12:00:00');
    const days = weekDates(monday);
    const rows = [];
    // Helper-Funktionen
    const randomInt = (min, max) => Math.floor(Math.random() * (max - min + 1)) + min;
    const randomPick = (arr) => arr[Math.floor(Math.random() * arr.length)];
    days.forEach(date => {
        const iso = date.toISOString().split('T')[0];
        const weekday = date.getDay();
        const isWeekend = (weekday === 0 || weekday === 6);
        // Touren PFK/PHK
        const pfkFD = isWeekend ? randomInt(0, 2) : randomInt(1, 3);
        const phkFD = isWeekend ? randomInt(1, 3) : randomInt(2, 4);
        const phkSD = isWeekend ? randomInt(0, 2) : randomInt(1, 3);
        if (pfkFD > 0) {
            pushRow(rows, iso, 'Früh', '06:00', '14:00', pfkFD, ['PFK'], [], 'Tour', randomPick(['normal', 'high']), 30, '');
        }
        if (phkFD > 0) {
            pushRow(rows, iso, 'Früh', '06:00', '14:00', phkFD, ['PHK'], [], 'Tour', randomPick(['normal', 'high']), 30, '');
        }
        if (phkSD > 0) {
            pushRow(rows, iso, 'Spät', '14:00', '22:00', phkSD, ['PHK'], [], 'Tour', randomPick(['normal', 'high']), 30, '');
        }
        // Optional Nacht an 2–3 Tagen/Woche
        if (randomInt(1, 7) <= 3) {
            pushRow(rows, iso, 'Nacht', '22:00', '08:00+1', randomInt(0, 1), ['PFK'], [], 'Tour', 'normal', 60, '');
        }
        // HW Mo–Fr
        if (!isWeekend) {
            pushRow(rows, iso, 'Früh', '06:00', '14:00', randomInt(1, 2), ['HW'], [], 'Haushalt', 'normal', 30, '');
        }
        // Office Mo–Fr – variable BrüK
        if (!isWeekend) {
            pushRow(rows, iso, 'Früh', '08:00', '16:00', 1, ['PDL'], [], 'Office', 'normal', 30, 'Büro PDL');
            pushRow(rows, iso, 'Früh', '08:00', '16:00', 1, ['stPDL'], [], 'Office', 'normal', 30, 'Büro stv. PDL');
            pushRow(rows, iso, 'Früh', '08:00', '16:00', randomInt(1, 2), ['BrüK'], [], 'Office', 'normal', 30, 'Bürokräfte');
        }
    });
    return rows;
}
/**
 * Hilfsfunktion zum Hinzufügen einer Bedarfszeile
 */
function pushRow(rows, date, shift, startTime, endTime, needed, requiredSkill, preferredSkills, unitName, priority, breakMinutes, notes) {
    rows.push({
        date,
        shift,
        start_time: startTime,
        end_time: endTime,
        needed,
        required_skill: requiredSkill,
        preferred_skills: preferredSkills,
        unit_name: unitName,
        priority,
        break_minutes: breakMinutes,
        notes
    });
}
/**
 * Erstellt leeren Bedarf für eine Woche
 */
export function createEmptyWeekDemand(mondayISO) {
    return [];
}
/**
 * Validiert Bedarfsdaten
 */
export function validateDemandRow(row) {
    const errors = [];
    if (!row.date || !/^\d{4}-\d{2}-\d{2}$/.test(row.date)) {
        errors.push('Ungültiges Datum');
    }
    if (!['Früh', 'Spät', 'Nacht'].includes(row.shift)) {
        errors.push('Ungültige Schicht');
    }
    if (!row.start_time || !/^\d{2}:\d{2}$/.test(row.start_time)) {
        errors.push('Ungültige Startzeit');
    }
    if (!row.end_time || !/^\d{2}:\d{2}(\+1)?$/.test(row.end_time)) {
        errors.push('Ungültige Endzeit');
    }
    if (!Number.isInteger(row.needed) || row.needed < 0) {
        errors.push('Ungültige Anzahl benötigter Personen');
    }
    if (!Array.isArray(row.required_skill)) {
        errors.push('Required_skill muss Array sein');
    }
    if (!Array.isArray(row.preferred_skills)) {
        errors.push('Preferred_skills muss Array sein');
    }
    if (!row.unit_name) {
        errors.push('Unit_name ist erforderlich');
    }
    if (!['normal', 'high', 'low'].includes(row.priority)) {
        errors.push('Ungültige Priorität');
    }
    if (!Number.isInteger(row.break_minutes) || row.break_minutes < 0) {
        errors.push('Ungültige Pausenzeit');
    }
    return errors;
}
/**
 * Filtert Bedarf nach Datum
 */
export function filterDemandByDate(demand, startDate, endDate) {
    return demand.filter(row => {
        const rowDate = new Date(row.date);
        const start = new Date(startDate);
        const end = new Date(endDate);
        return rowDate >= start && rowDate <= end;
    });
}
/**
 * Gruppiert Bedarf nach Datum
 */
export function groupDemandByDate(demand) {
    const grouped = {};
    demand.forEach(row => {
        if (!grouped[row.date]) {
            grouped[row.date] = [];
        }
        grouped[row.date].push(row);
    });
    return grouped;
}
/**
 * Erstellt Standard-Bedarf für einen ganzen Monat
 */
export function createMonthDemandStandard(year, month) {
    const mondays = mondaysCoveringMonth(year, month);
    const allRows = [];
    mondays.forEach(({ monday }) => {
        const mondayISO = monday.toISOString().split('T')[0];
        const weekDemand = createStandardWeekDemand(mondayISO);
        allRows.push(...weekDemand);
    });
    return ensureUniqueDemandRows(allRows);
}
/**
 * Erstellt Zufalls-Bedarf für einen ganzen Monat
 */
export function createMonthDemandRandom(year, month) {
    const mondays = mondaysCoveringMonth(year, month);
    const allRows = [];
    mondays.forEach(({ monday }) => {
        const mondayISO = monday.toISOString().split('T')[0];
        const weekDemand = createRandomWeekDemand(mondayISO);
        allRows.push(...weekDemand);
    });
    return ensureUniqueDemandRows(allRows);
}
/**
 * Entfernt Duplikate und sortiert Bedarfszeilen
 */
export function ensureUniqueDemandRows(rows) {
    const seen = new Set();
    const unique = [];
    rows.forEach(row => {
        const key = `${row.date}_${row.shift}_${row.start_time}_${row.end_time}_${row.unit_name}`;
        if (!seen.has(key)) {
            seen.add(key);
            unique.push(row);
        }
    });
    // Sortierung: Datum aufsteigend, dann Schicht-Reihenfolge
    return unique.sort((a, b) => {
        if (a.date === b.date) {
            const shiftOrder = ['Früh', 'Spät', 'Nacht'];
            return shiftOrder.indexOf(a.shift) - shiftOrder.indexOf(b.shift);
        }
        return a.date < b.date ? -1 : 1;
    });
}
/**
 * Berechnet Gesamtbedarf pro Schicht
 */
export function calculateDemandSummary(demand) {
    const summary = {};
    demand.forEach(row => {
        const key = `${row.date}_${row.shift}`;
        summary[key] = (summary[key] || 0) + row.needed;
    });
    return summary;
}
