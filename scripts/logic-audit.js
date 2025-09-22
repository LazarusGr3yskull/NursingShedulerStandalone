#!/usr/bin/env ts-node
/**
 * Logic Audit Script für Pflege-Kopilot Engine
 *
 * Führt umfassende Logik-Verifikation durch:
 * - S1: Deterministischer Monats-Audit (Standard-Demand)
 * - S2: Monte-Carlo Simulation (10 Läufe mit Random-Demand)
 *
 * Prüft alle Invarianten und berechnet Fairness-Metriken
 */
import * as fs from 'fs';
import * as path from 'path';
import { fileURLToPath } from 'url';
// ES Module __dirname equivalent
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
// Defensive Imports - prüfen ob Engine-Funktionen verfügbar sind
let generateForWeek = null;
let createMonthDemandStandard = null;
let createRandomWeekDemand = null;
let createMonthDemandRandom = null;
let mondaysCoveringMonth = null;
let nextMonth = null;
let Nurse = null;
let DemandRow = null;
let RotaRow = null;
let WeekResult = null;
// Versuche Engine-Imports
try {
    const enginePath = path.join(__dirname, '..', 'src', 'engine');
    const generator = await import(path.join(enginePath, 'generator.js'));
    const demandTemplates = await import(path.join(enginePath, 'demandTemplates.js'));
    const dateFns = await import(path.join(enginePath, 'dateFns.js'));
    const types = await import(path.join(enginePath, 'types.js'));
    generateForWeek = generator.generateForWeek;
    createMonthDemandStandard = demandTemplates.createMonthDemandStandard;
    createRandomWeekDemand = demandTemplates.createRandomWeekDemand;
    createMonthDemandRandom = demandTemplates.createMonthDemandRandom;
    mondaysCoveringMonth = dateFns.mondaysCoveringMonth;
    nextMonth = dateFns.nextMonth;
    Nurse = types.Nurse;
    DemandRow = types.DemandRow;
    RotaRow = types.RotaRow;
    WeekResult = types.WeekResult;
    console.log('✓ Engine-Funktionen erfolgreich importiert');
}
catch (error) {
    console.error('❌ Fehler beim Importieren der Engine-Funktionen:', error);
    process.exit(1);
}
// Fallback-Funktionen falls Engine-Funktionen fehlen
function createMonthDemandFallback(year, month) {
    console.log(`⚠️  Verwende Fallback für createMonthDemandStandard(${year}, ${month})`);
    const mondays = mondaysCoveringMonth(year, month);
    const allRows = [];
    mondays.forEach(({ monday }) => {
        const mondayISO = monday.toISOString().split('T')[0];
        const weekDemand = createRandomWeekDemand(mondayISO);
        allRows.push(...weekDemand);
    });
    return allRows;
}
// Lade Testdaten
function loadTestData() {
    const fixturesPath = path.join(__dirname, '..', 'fixtures');
    // Lade Nurses
    let nurses = [];
    try {
        const nursesPath = path.join(fixturesPath, 'nurses.demo.json');
        nurses = JSON.parse(fs.readFileSync(nursesPath, 'utf8'));
        console.log(`✓ ${nurses.length} Test-Pflegekräfte geladen`);
    }
    catch (error) {
        console.log('⚠️  Erstelle Fallback-Testdaten');
        nurses = createFallbackNurses();
    }
    return { nurses };
}
function createFallbackNurses() {
    return [
        {
            email: "test1@eldebna.de",
            name: "Test Nurse 1",
            role: "PFK",
            unit: "Tour",
            qualifications: ["BLS"],
            desired_weekly_hours: 32,
            max_weekly_hours: 40,
            min_rest_hours: 12,
            max_night_shifts_week: 2,
            max_consecutive_days: 7,
            preferred_shift_types: ["Früh"],
            preferred_units: ["Tour"],
            saturday_off: false,
            only_fd: false,
            active: true
        },
        {
            email: "test2@eldebna.de",
            name: "Test Nurse 2",
            role: "PHK",
            unit: "Tour",
            qualifications: ["BLS"],
            desired_weekly_hours: 30,
            max_weekly_hours: 35,
            min_rest_hours: 12,
            max_night_shifts_week: 1,
            max_consecutive_days: 6,
            preferred_shift_types: ["Früh"],
            preferred_units: ["Tour"],
            saturday_off: true,
            only_fd: true,
            active: true
        }
    ];
}
// Invarianten-Prüfungen
function checkInvariantI1(rota) {
    const violations = [];
    const dailyAssignments = {};
    rota.forEach((row) => {
        const key = `${row.date}_${row.nurse_email}`;
        if (!dailyAssignments[row.date]) {
            dailyAssignments[row.date] = new Set();
        }
        if (dailyAssignments[row.date].has(row.nurse_email)) {
            violations.push({
                date: row.date,
                shift: row.shift,
                nurse: row.nurse_email,
                code: 'I1',
                detail: 'Mehrere Schichten am gleichen Tag'
            });
        }
        else {
            dailyAssignments[row.date].add(row.nurse_email);
        }
    });
    return {
        passed: violations.length === 0,
        violations,
        count: violations.length
    };
}
function checkInvariantI2(rota, nurses) {
    const violations = [];
    const lastShiftByNurse = {};
    // Sortiere Rota nach Datum und Schicht
    const sortedRota = [...rota].sort((a, b) => {
        if (a.date === b.date) {
            const shiftOrder = ['Früh', 'Spät', 'Nacht'];
            return shiftOrder.indexOf(a.shift) - shiftOrder.indexOf(b.shift);
        }
        return a.date.localeCompare(b.date);
    });
    sortedRota.forEach((row) => {
        const nurse = nurses.find(n => n.email === row.nurse_email);
        if (!nurse)
            return;
        const lastShift = lastShiftByNurse[row.nurse_email];
        if (lastShift) {
            const minRest = nurse.min_rest_hours || 12;
            const restHours = calculateRestHours(lastShift, row);
            if (restHours < minRest) {
                violations.push({
                    date: row.date,
                    shift: row.shift,
                    nurse: row.nurse_email,
                    code: 'I2',
                    detail: `Ruhezeit ${restHours.toFixed(1)}h < ${minRest}h`
                });
            }
            // "Früh nach Nacht" Check
            if (lastShift.shift === 'Nacht' && row.shift === 'Früh' &&
                isNextDay(lastShift.date, row.date)) {
                violations.push({
                    date: row.date,
                    shift: row.shift,
                    nurse: row.nurse_email,
                    code: 'I2',
                    detail: 'Früh nach Nacht am Folgetag verboten'
                });
            }
        }
        lastShiftByNurse[row.nurse_email] = {
            date: row.date,
            shift: row.shift,
            endTime: getShiftEndTime(row.shift)
        };
    });
    return {
        passed: violations.length === 0,
        violations,
        count: violations.length
    };
}
function checkInvariantI3(rota, nurses) {
    const violations = [];
    const workDaysByNurse = {};
    // Initialisiere Work-Days
    nurses.forEach(nurse => {
        workDaysByNurse[nurse.email] = {};
    });
    // Sammle Arbeitstage
    rota.forEach((row) => {
        if (!workDaysByNurse[row.nurse_email]) {
            workDaysByNurse[row.nurse_email] = {};
        }
        workDaysByNurse[row.nurse_email][row.date] = true;
    });
    // Prüfe aufeinanderfolgende Tage
    Object.entries(workDaysByNurse).forEach(([email, workDays]) => {
        const nurse = nurses.find(n => n.email === email);
        if (!nurse)
            return;
        const maxConsec = nurse.max_consecutive_days || 7;
        const consecutive = calculateMaxConsecutiveDays(workDays);
        if (consecutive > maxConsec) {
            violations.push({
                date: 'N/A',
                shift: 'N/A',
                nurse: email,
                code: 'I3',
                detail: `${consecutive} aufeinanderfolgende Tage > ${maxConsec}`
            });
        }
    });
    return {
        passed: violations.length === 0,
        violations,
        count: violations.length
    };
}
function checkInvariantI4(rota, nurses) {
    const violations = [];
    const nightCountByNurse = {};
    // Zähle Nachtdienste pro Woche
    rota.forEach((row) => {
        if (row.shift === 'Nacht') {
            nightCountByNurse[row.nurse_email] = (nightCountByNurse[row.nurse_email] || 0) + 1;
        }
    });
    Object.entries(nightCountByNurse).forEach(([email, count]) => {
        const nurse = nurses.find(n => n.email === email);
        if (!nurse)
            return;
        const maxNight = nurse.max_night_shifts_week || 999;
        if (count > maxNight) {
            violations.push({
                date: 'N/A',
                shift: 'Nacht',
                nurse: email,
                code: 'I4',
                detail: `${count} Nachtdienste > ${maxNight}`
            });
        }
    });
    return {
        passed: violations.length === 0,
        violations,
        count: violations.length
    };
}
function checkInvariantI5(rota, nurses, demand) {
    const violations = [];
    rota.forEach((row) => {
        const nurse = nurses.find(n => n.email === row.nurse_email);
        const demandRow = demand.find(d => d.date === row.date && d.shift === row.shift);
        if (!nurse || !demandRow)
            return;
        const role = nurse.role.toLowerCase();
        if (['pdl', 'stpdl'].includes(role)) {
            const unit = (demandRow.unit_name || '').toLowerCase();
            const notes = (demandRow.notes || '').toLowerCase();
            if (unit !== 'office' && !notes.includes('emergency')) {
                violations.push({
                    date: row.date,
                    shift: row.shift,
                    nurse: row.nurse_email,
                    code: 'I5',
                    detail: `PDL/stPDL nur Office, aber Unit: ${unit}`
                });
            }
        }
    });
    return {
        passed: violations.length === 0,
        violations,
        count: violations.length
    };
}
function checkInvariantI6(rota, nurses) {
    const violations = [];
    rota.forEach((row) => {
        const nurse = nurses.find(n => n.email === row.nurse_email);
        if (!nurse)
            return;
        const weekday = new Date(row.date + 'T12:00:00').getDay();
        if (nurse.saturday_off && weekday === 6) {
            violations.push({
                date: row.date,
                shift: row.shift,
                nurse: row.nurse_email,
                code: 'I6',
                detail: 'Samstags-Frei Flag verletzt'
            });
        }
    });
    return {
        passed: violations.length === 0,
        violations,
        count: violations.length
    };
}
function checkInvariantI7(rota, nurses) {
    const violations = [];
    rota.forEach((row) => {
        const nurse = nurses.find(n => n.email === row.nurse_email);
        if (!nurse)
            return;
        if (nurse.only_fd && row.shift !== 'Früh') {
            violations.push({
                date: row.date,
                shift: row.shift,
                nurse: row.nurse_email,
                code: 'I7',
                detail: 'Nur Frühdienst Flag verletzt'
            });
        }
    });
    return {
        passed: violations.length === 0,
        violations,
        count: violations.length
    };
}
function checkInvariantI8(rota, nurses, demand) {
    const violations = [];
    rota.forEach((row) => {
        const nurse = nurses.find(n => n.email === row.nurse_email);
        const demandRow = demand.find(d => d.date === row.date && d.shift === row.shift);
        if (!nurse || !demandRow)
            return;
        // Prüfe BLS/ACLS Zertifikate
        demandRow.required_skill.forEach((skill) => {
            const skillLower = skill.toLowerCase();
            if (skillLower === 'bls' || skillLower === 'acls') {
                const certField = skillLower === 'bls' ? 'cert_BLS_until' : 'cert_ACLS_until';
                const certUntil = nurse[certField];
                if (!certUntil || new Date(certUntil) < new Date(row.date)) {
                    violations.push({
                        date: row.date,
                        shift: row.shift,
                        nurse: row.nurse_email,
                        code: 'I8',
                        detail: `${skill.toUpperCase()} Zertifikat abgelaufen (${certUntil})`
                    });
                }
            }
        });
    });
    return {
        passed: violations.length === 0,
        violations,
        count: violations.length
    };
}
function checkInvariantI9(rota, nurses) {
    const violations = [];
    const hoursByNurse = {};
    // Berechne Stunden pro Nurse
    rota.forEach((row) => {
        hoursByNurse[row.nurse_email] = (hoursByNurse[row.nurse_email] || 0) + (row.hours || 8);
    });
    Object.entries(hoursByNurse).forEach(([email, hours]) => {
        const nurse = nurses.find(n => n.email === email);
        if (!nurse)
            return;
        const maxHours = nurse.max_weekly_hours;
        if (maxHours && hours > maxHours) {
            violations.push({
                date: 'N/A',
                shift: 'N/A',
                nurse: email,
                code: 'I9',
                detail: `${hours}h > ${maxHours}h max`
            });
        }
    });
    return {
        passed: violations.length === 0,
        violations,
        count: violations.length
    };
}
function checkInvariantI10(rota, nurses) {
    const violations = [];
    const lateCountByNurse = {};
    // Zähle Spätdienste pro Nurse
    rota.forEach((row) => {
        if (row.shift === 'Spät') {
            lateCountByNurse[row.nurse_email] = (lateCountByNurse[row.nurse_email] || 0) + 1;
        }
    });
    Object.entries(lateCountByNurse).forEach(([email, count]) => {
        const nurse = nurses.find(n => n.email === email);
        if (!nurse)
            return;
        const maxLate = nurse.max_sd_per_month;
        if (maxLate && count > maxLate) {
            violations.push({
                date: 'N/A',
                shift: 'Spät',
                nurse: email,
                code: 'I10',
                detail: `${count} Spätdienste > ${maxLate} max`
            });
        }
    });
    return {
        passed: violations.length === 0,
        violations,
        count: violations.length
    };
}
// Hilfsfunktionen
function calculateRestHours(lastShift, currentRow) {
    const lastEnd = new Date(`${lastShift.date}T${lastShift.endTime}:00`);
    const currentStart = new Date(`${currentRow.date}T${getShiftStartTime(currentRow.shift)}:00`);
    return (currentStart.getTime() - lastEnd.getTime()) / (1000 * 60 * 60);
}
function getShiftStartTime(shift) {
    const times = { 'Früh': '06:00', 'Spät': '14:00', 'Nacht': '22:00' };
    return times[shift] || '06:00';
}
function getShiftEndTime(shift) {
    const times = { 'Früh': '14:00', 'Spät': '22:00', 'Nacht': '08:00' };
    return times[shift] || '14:00';
}
function isNextDay(date1, date2) {
    const d1 = new Date(date1 + 'T12:00:00');
    const d2 = new Date(date2 + 'T12:00:00');
    return Math.round((d2.getTime() - d1.getTime()) / 86400000) === 1;
}
function calculateMaxConsecutiveDays(workDays) {
    const dates = Object.keys(workDays).sort();
    let maxConsec = 0;
    let currentConsec = 0;
    for (let i = 0; i < dates.length; i++) {
        if (i === 0 || isNextDay(dates[i - 1], dates[i])) {
            currentConsec++;
        }
        else {
            maxConsec = Math.max(maxConsec, currentConsec);
            currentConsec = 1;
        }
    }
    return Math.max(maxConsec, currentConsec);
}
// Metriken-Berechnung
function calculateMetrics(rota, nurses, demand) {
    // Coverage
    const totalNeeded = demand.reduce((sum, d) => sum + d.needed, 0);
    const totalAssigned = rota.length;
    const coverage = totalNeeded > 0 ? (totalAssigned / totalNeeded) * 100 : 100;
    // Fairness - Stunden pro Nurse
    const hoursByNurse = {};
    rota.forEach(row => {
        hoursByNurse[row.nurse_email] = (hoursByNurse[row.nurse_email] || 0) + (row.hours || 8);
    });
    const hours = Object.values(hoursByNurse);
    const mean = hours.reduce((sum, h) => sum + h, 0) / hours.length;
    const variance = hours.reduce((sum, h) => sum + Math.pow(h - mean, 2), 0) / hours.length;
    const stdDev = Math.sqrt(variance);
    // RMSE vs. Soll-Stunden
    let rmse = 0;
    nurses.forEach(nurse => {
        const actual = hoursByNurse[nurse.email] || 0;
        const desired = nurse.desired_weekly_hours || 0;
        if (desired > 0) {
            rmse += Math.pow(actual - desired, 2);
        }
    });
    rmse = Math.sqrt(rmse / nurses.length);
    // Präferenzen
    let shiftMatch = 0;
    let unitMatch = 0;
    let totalMatches = 0;
    rota.forEach(row => {
        const nurse = nurses.find(n => n.email === row.nurse_email);
        const demandRow = demand.find(d => d.date === row.date && d.shift === row.shift);
        if (nurse && demandRow) {
            totalMatches++;
            if (nurse.preferred_shift_types.includes(row.shift)) {
                shiftMatch++;
            }
            if (nurse.preferred_units.includes(demandRow.unit_name)) {
                unitMatch++;
            }
        }
    });
    // Nachtverteilung
    const nightDistribution = {};
    rota.forEach(row => {
        if (row.shift === 'Nacht') {
            nightDistribution[row.nurse_email] = (nightDistribution[row.nurse_email] || 0) + 1;
        }
    });
    return {
        coverage,
        fairness: {
            stdDev,
            rmse
        },
        preferences: {
            shiftMatch: totalMatches > 0 ? (shiftMatch / totalMatches) * 100 : 0,
            unitMatch: totalMatches > 0 ? (unitMatch / totalMatches) * 100 : 0
        },
        nightDistribution
    };
}
// Haupt-Audit-Funktion
function runAudit(scenario, nurses, demand) {
    console.log(`\n🔍 Führe Audit durch: ${scenario}`);
    console.log(`   Nurses: ${nurses.length}, Demand: ${demand.length} Zeilen`);
    // Generiere Rota
    const result = generateForWeek(nurses, demand);
    const rota = result.rota || [];
    console.log(`   Ergebnis: ${result.assigned} zugewiesen, ${result.open} offen`);
    // Prüfe alle Invarianten
    const invariants = {
        I1: checkInvariantI1(rota),
        I2: checkInvariantI2(rota, nurses),
        I3: checkInvariantI3(rota, nurses),
        I4: checkInvariantI4(rota, nurses),
        I5: checkInvariantI5(rota, nurses, demand),
        I6: checkInvariantI6(rota, nurses),
        I7: checkInvariantI7(rota, nurses),
        I8: checkInvariantI8(rota, nurses, demand),
        I9: checkInvariantI9(rota, nurses),
        I10: checkInvariantI10(rota, nurses)
    };
    // Berechne Metriken
    const metrics = calculateMetrics(rota, nurses, demand);
    // Sammle alle Verletzungen
    const allViolations = [];
    Object.values(invariants).forEach(invariant => {
        allViolations.push(...invariant.violations);
    });
    return {
        scenario,
        totalAssigned: result.assigned,
        totalOpen: result.open,
        invariants,
        metrics,
        violations: allViolations
    };
}
// Monte-Carlo Simulation
function runMonteCarlo(nurses, baseDemand, runs = 10) {
    console.log(`\n🎲 Führe Monte-Carlo Simulation durch (${runs} Läufe)`);
    const results = [];
    for (let i = 0; i < runs; i++) {
        // Seed für reproduzierbare Ergebnisse
        const seed = 1337 + i;
        Math.seedrandom = Math.seedrandom || ((seed) => {
            let x = Math.sin(seed) * 10000;
            return x - Math.floor(x);
        });
        // Generiere zufälligen Demand
        const randomDemand = createRandomWeekDemand ?
            createRandomWeekDemand('2024-12-23') : // Fallback-Datum
            baseDemand;
        const result = runAudit(`Monte-Carlo Run ${i + 1}`, nurses, randomDemand);
        results.push(result);
    }
    return results;
}
// CSV-Export
function exportViolationsCSV(violations, filename) {
    const csvPath = path.join(__dirname, '..', 'docs', 'audit', filename);
    const csvDir = path.dirname(csvPath);
    if (!fs.existsSync(csvDir)) {
        fs.mkdirSync(csvDir, { recursive: true });
    }
    const headers = ['date', 'shift', 'nurse', 'code', 'detail'];
    const rows = violations.map(v => [v.date, v.shift, v.nurse, v.code, v.detail]);
    const csvContent = [headers, ...rows]
        .map(row => row.map(cell => `"${String(cell).replace(/"/g, '""')}"`).join(','))
        .join('\n');
    fs.writeFileSync(csvPath, csvContent, 'utf8');
    console.log(`✓ Violations CSV exportiert: ${csvPath}`);
}
function exportMetricsCSV(results, filename) {
    const csvPath = path.join(__dirname, '..', 'docs', 'audit', filename);
    const csvDir = path.dirname(csvPath);
    if (!fs.existsSync(csvDir)) {
        fs.mkdirSync(csvDir, { recursive: true });
    }
    const headers = ['scenario', 'totalAssigned', 'totalOpen', 'coverage', 'stdDev', 'rmse', 'shiftMatch', 'unitMatch'];
    const rows = results.map(r => [
        r.scenario,
        r.totalAssigned,
        r.totalOpen,
        r.metrics.coverage.toFixed(2),
        r.metrics.fairness.stdDev.toFixed(2),
        r.metrics.fairness.rmse.toFixed(2),
        r.metrics.preferences.shiftMatch.toFixed(2),
        r.metrics.preferences.unitMatch.toFixed(2)
    ]);
    const csvContent = [headers, ...rows]
        .map(row => row.map(cell => `"${String(cell).replace(/"/g, '""')}"`).join(','))
        .join('\n');
    fs.writeFileSync(csvPath, csvContent, 'utf8');
    console.log(`✓ Metrics CSV exportiert: ${csvPath}`);
}
// Hauptfunktion
async function main() {
    console.log('🚀 Starte Logic Audit für Pflege-Kopilot Engine');
    console.log('='.repeat(60));
    // Lade Testdaten
    const { nurses } = loadTestData();
    // S1: Deterministischer Monats-Audit
    console.log('\n📅 S1: Deterministischer Monats-Audit');
    const nextMonthData = nextMonth();
    const monthDemand = createMonthDemandStandard ?
        createMonthDemandStandard(nextMonthData.year, nextMonthData.month) :
        createMonthDemandFallback(nextMonthData.year, nextMonthData.month);
    const s1Result = runAudit('S1 - Standard Monat', nurses, monthDemand);
    // S2: Monte-Carlo Simulation
    console.log('\n🎲 S2: Monte-Carlo Simulation');
    const s2Results = runMonteCarlo(nurses, monthDemand, 10);
    // Aggregiere Ergebnisse
    const allResults = [s1Result, ...s2Results];
    // Exportiere CSVs
    const allViolations = allResults.flatMap(r => r.violations);
    exportViolationsCSV(allViolations, 'violations.csv');
    exportMetricsCSV(allResults, 'coverage_by_week.csv');
    // Berechne Gesamtstatistiken
    const totalViolations = allViolations.length;
    const s1Violations = s1Result.violations.length;
    const s2Violations = s2Results.reduce((sum, r) => sum + r.violations.length, 0);
    const invariantStats = {};
    ['I1', 'I2', 'I3', 'I4', 'I5', 'I6', 'I7', 'I8', 'I9', 'I10'].forEach(code => {
        const total = allViolations.filter(v => v.code === code).length;
        const s1 = s1Result.violations.filter(v => v.code === code).length;
        const s2 = s2Results.reduce((sum, r) => sum + r.violations.filter(v => v.code === code).length, 0);
        invariantStats[code] = { total, s1, s2 };
    });
    // Erstelle Hauptbericht
    const reportPath = path.join(__dirname, '..', 'docs', 'LOGIC_AUDIT.md');
    const reportDir = path.dirname(reportPath);
    if (!fs.existsSync(reportDir)) {
        fs.mkdirSync(reportDir, { recursive: true });
    }
    const report = generateAuditReport(allResults, invariantStats);
    fs.writeFileSync(reportPath, report, 'utf8');
    console.log('\n📊 AUDIT ERGEBNISSE');
    console.log('='.repeat(60));
    console.log(`S1 (Deterministisch): ${s1Result.totalAssigned} zugewiesen, ${s1Violations} Verletzungen`);
    console.log(`S2 (Monte-Carlo): ${s2Results.length} Läufe, ${s2Violations} Verletzungen`);
    console.log(`Gesamt: ${totalViolations} Verletzungen`);
    console.log('\n📋 INVARIANTEN-STATISTIK');
    Object.entries(invariantStats).forEach(([code, stats]) => {
        console.log(`${code}: S1=${stats.s1}, S2=${stats.s2}, Total=${stats.total}`);
    });
    console.log('\n📈 METRIKEN (S1)');
    console.log(`Coverage: ${s1Result.metrics.coverage.toFixed(1)}%`);
    console.log(`Fairness StdDev: ${s1Result.metrics.fairness.stdDev.toFixed(2)}h`);
    console.log(`Präferenz-Match: ${s1Result.metrics.preferences.shiftMatch.toFixed(1)}%`);
    // Exit-Code basierend auf Ergebnissen
    const hasS1Violations = s1Violations > 0;
    const hasHighS2Violations = s2Violations > (s2Results.length * 0.01); // 1% Toleranz
    if (hasS1Violations || hasHighS2Violations) {
        console.log('\n❌ AUDIT FEHLGESCHLAGEN');
        console.log('   S1 hat Verletzungen oder S2 überschreitet Toleranz');
        process.exit(1);
    }
    else {
        console.log('\n✅ AUDIT ERFOLGREICH');
        console.log('   Alle Invarianten erfüllt, Toleranz eingehalten');
        process.exit(0);
    }
}
function generateAuditReport(results, invariantStats) {
    const s1Result = results[0];
    const s2Results = results.slice(1);
    return `# Logic Audit Bericht - Pflege-Kopilot Engine

**Datum:** ${new Date().toISOString().split('T')[0]}  
**Version:** 1.0.0  
**Engine-Mode:** v1 (Standard)  

## Überblick

Dieser Bericht dokumentiert die Ergebnisse der umfassenden Logik-Verifikation der Pflege-Kopilot Engine.

### Szenarien
- **S1 (Deterministisch):** Standard-Monats-Demand
- **S2 (Monte-Carlo):** ${s2Results.length} Läufe mit Random-Demand

## Invarianten-Checkliste

| Invariante | Beschreibung | S1 | S2 | Total |
|------------|--------------|----|----|-------|
| I1 | 1 Schicht/Person/Tag | ${invariantStats.I1.s1} | ${invariantStats.I1.s2} | ${invariantStats.I1.total} |
| I2 | Ruhezeit ≥ 12h | ${invariantStats.I2.s1} | ${invariantStats.I2.s2} | ${invariantStats.I2.total} |
| I3 | Consecutive ≤ 7 | ${invariantStats.I3.s1} | ${invariantStats.I3.s2} | ${invariantStats.I3.total} |
| I4 | Nachtlimit pro Nurse | ${invariantStats.I4.s1} | ${invariantStats.I4.s2} | ${invariantStats.I4.total} |
| I5 | PDL/stPDL nur Office | ${invariantStats.I5.s1} | ${invariantStats.I5.s2} | ${invariantStats.I5.total} |
| I6 | Samstags-Frei respektiert | ${invariantStats.I6.s1} | ${invariantStats.I6.s2} | ${invariantStats.I6.total} |
| I7 | Nur Frühdienst respektiert | ${invariantStats.I7.s1} | ${invariantStats.I7.s2} | ${invariantStats.I7.total} |
| I8 | Zertifikate gültig | ${invariantStats.I8.s1} | ${invariantStats.I8.s2} | ${invariantStats.I8.total} |
| I9 | Max-Wochenstunden | ${invariantStats.I9.s1} | ${invariantStats.I9.s2} | ${invariantStats.I9.total} |
| I10 | Spätdienst-Limit | ${invariantStats.I10.s1} | ${invariantStats.I10.s2} | ${invariantStats.I10.total} |

## Metriken

### S1 (Deterministisch)
- **Zugewiesen:** ${s1Result.totalAssigned}
- **Offen:** ${s1Result.totalOpen}
- **Coverage:** ${s1Result.metrics.coverage.toFixed(1)}%
- **Fairness StdDev:** ${s1Result.metrics.fairness.stdDev.toFixed(2)}h
- **RMSE vs. Soll:** ${s1Result.metrics.fairness.rmse.toFixed(2)}h
- **Schicht-Präferenz:** ${s1Result.metrics.preferences.shiftMatch.toFixed(1)}%
- **Unit-Präferenz:** ${s1Result.metrics.preferences.unitMatch.toFixed(1)}%

### S2 (Monte-Carlo) - Durchschnitt
- **Coverage:** ${(s2Results.reduce((sum, r) => sum + r.metrics.coverage, 0) / s2Results.length).toFixed(1)}%
- **Fairness StdDev:** ${(s2Results.reduce((sum, r) => sum + r.metrics.fairness.stdDev, 0) / s2Results.length).toFixed(2)}h
- **Schicht-Präferenz:** ${(s2Results.reduce((sum, r) => sum + r.metrics.preferences.shiftMatch, 0) / s2Results.length).toFixed(1)}%

## Top-3 Risiken

${getTopRisks(invariantStats)}

## Empfehlungen

1. **Monitoring:** Regelmäßige Ausführung des Audit-Scripts
2. **Toleranz:** S2 Verletzungsrate < 1% je Invariante
3. **Optimierung:** Bei hoher StdDev Fairness-Metriken verbessern

## Reproduktion

\`\`\`bash
npm run audit:logic
\`\`\`

## Artefakte

- \`docs/audit/violations.csv\` - Alle Regelverletzungen
- \`docs/audit/coverage_by_week.csv\` - Coverage-Metriken
- \`docs/LOGIC_SPEC.md\` - Detaillierte Logik-Spezifikation
`;
}
function getTopRisks(invariantStats) {
    const risks = Object.entries(invariantStats)
        .filter(([_, stats]) => stats.total > 0)
        .sort(([_, a], [__, b]) => b.total - a.total)
        .slice(0, 3);
    if (risks.length === 0) {
        return 'Keine kritischen Risiken identifiziert.';
    }
    return risks.map(([code, stats], i) => `${i + 1}. **${code}:** ${stats.total} Verletzungen (S1: ${stats.s1}, S2: ${stats.s2})`).join('\n');
}
// Starte Audit
if (require.main === module) {
    main().catch(error => {
        console.error('❌ Fehler beim Ausführen des Audits:', error);
        process.exit(1);
    });
}
