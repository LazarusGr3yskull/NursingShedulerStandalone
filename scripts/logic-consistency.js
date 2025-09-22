#!/usr/bin/env ts-node
/**
 * Logic Consistency Check Script für Pflege-Kopilot Engine
 *
 * Prüft Konsistenz zwischen Demand und Rota:
 * - Duplikate in Keys (date|shift|unit|start|end)
 * - Inkonsistenzen zwischen needed/assigned
 * - Fehlende oder überzählige Zuweisungen
 */
import * as fs from 'fs';
import * as path from 'path';
// Defensive Imports
let generateForWeek = null;
let createMonthDemandStandard = null;
let createRandomWeekDemand = null;
let mondaysCoveringMonth = null;
let nextMonth = null;
try {
    const enginePath = path.join(__dirname, '..', 'src', 'engine');
    const generator = require(path.join(enginePath, 'generator'));
    const demandTemplates = require(path.join(enginePath, 'demandTemplates'));
    const dateFns = require(path.join(enginePath, 'dateFns'));
    generateForWeek = generator.generateForWeek;
    createMonthDemandStandard = demandTemplates.createMonthDemandStandard;
    createRandomWeekDemand = demandTemplates.createRandomWeekDemand;
    mondaysCoveringMonth = dateFns.mondaysCoveringMonth;
    nextMonth = dateFns.nextMonth;
    console.log('✓ Engine-Funktionen erfolgreich importiert');
}
catch (error) {
    console.error('❌ Fehler beim Importieren der Engine-Funktionen:', error);
    process.exit(1);
}
// Lade Testdaten
function loadTestData() {
    const fixturesPath = path.join(__dirname, '..', 'fixtures');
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
// Prüfe Duplikate in Demand
function checkDemandDuplicates(demand) {
    const issues = [];
    const seen = new Set();
    demand.forEach((row, index) => {
        const key = `${row.date}_${row.shift}_${row.start_time}_${row.end_time}_${row.unit_name}`;
        if (seen.has(key)) {
            issues.push({
                type: 'duplicate',
                date: row.date,
                shift: row.shift,
                unit: row.unit_name || '',
                detail: `Duplikat in Demand Row ${index + 1}`,
                severity: 'medium'
            });
        }
        else {
            seen.add(key);
        }
    });
    return issues;
}
// Prüfe Duplikate in Rota
function checkRotaDuplicates(rota) {
    const issues = [];
    const seen = new Set();
    rota.forEach((row, index) => {
        const key = `${row.date}_${row.shift}_${row.slot}_${row.nurse_email}`;
        if (seen.has(key)) {
            issues.push({
                type: 'duplicate',
                date: row.date,
                shift: row.shift,
                unit: 'N/A',
                detail: `Duplikat in Rota Row ${index + 1} (Nurse: ${row.nurse_email})`,
                severity: 'high'
            });
        }
        else {
            seen.add(key);
        }
    });
    return issues;
}
// Prüfe Konsistenz zwischen Demand und Rota
function checkDemandRotaConsistency(demand, rota) {
    const issues = [];
    // Gruppiere Demand nach (date, shift, unit)
    const demandByKey = {};
    demand.forEach(row => {
        const key = `${row.date}_${row.shift}_${row.unit_name}`;
        if (!demandByKey[key]) {
            demandByKey[key] = [];
        }
        demandByKey[key].push(row);
    });
    // Gruppiere Rota nach (date, shift, unit)
    const rotaByKey = {};
    rota.forEach(row => {
        const key = `${row.date}_${row.shift}_${getUnitFromRota(row)}`;
        if (!rotaByKey[key]) {
            rotaByKey[key] = [];
        }
        rotaByKey[key].push(row);
    });
    // Prüfe alle Demand-Keys
    Object.entries(demandByKey).forEach(([key, demandRows]) => {
        const rotaRows = rotaByKey[key] || [];
        const totalNeeded = demandRows.reduce((sum, row) => sum + row.needed, 0);
        const totalAssigned = rotaRows.length;
        if (totalAssigned < totalNeeded) {
            issues.push({
                type: 'missing',
                date: demandRows[0].date,
                shift: demandRows[0].shift,
                unit: demandRows[0].unit_name || '',
                detail: `Fehlende Zuweisungen: ${totalNeeded - totalAssigned} von ${totalNeeded} benötigt`,
                severity: 'high'
            });
        }
        else if (totalAssigned > totalNeeded) {
            issues.push({
                type: 'excess',
                date: demandRows[0].date,
                shift: demandRows[0].shift,
                unit: demandRows[0].unit_name || '',
                detail: `Überzählige Zuweisungen: ${totalAssigned} zugewiesen, ${totalNeeded} benötigt`,
                severity: 'medium'
            });
        }
    });
    // Prüfe Rota-Keys ohne entsprechenden Demand
    Object.entries(rotaByKey).forEach(([key, rotaRows]) => {
        if (!demandByKey[key]) {
            issues.push({
                type: 'excess',
                date: rotaRows[0].date,
                shift: rotaRows[0].shift,
                unit: getUnitFromRota(rotaRows[0]),
                detail: `Rota ohne entsprechenden Demand: ${rotaRows.length} Zuweisungen`,
                severity: 'medium'
            });
        }
    });
    return issues;
}
// Hilfsfunktion: Extrahiere Unit aus Rota (falls verfügbar)
function getUnitFromRota(rotaRow) {
    // Versuche Unit aus verschiedenen Feldern zu extrahieren
    return rotaRow.unit || rotaRow.unit_name || 'Unknown';
}
// Prüfe Zeit-Konsistenz
function checkTimeConsistency(demand, rota) {
    const issues = [];
    // Prüfe ob Rota-Zeiten mit Demand übereinstimmen
    rota.forEach(rotaRow => {
        const matchingDemand = demand.find(d => d.date === rotaRow.date &&
            d.shift === rotaRow.shift &&
            d.unit_name === getUnitFromRota(rotaRow));
        if (matchingDemand) {
            // Prüfe Start-/Endzeiten
            if (rotaRow.start_time && matchingDemand.start_time &&
                rotaRow.start_time !== matchingDemand.start_time) {
                issues.push({
                    type: 'mismatch',
                    date: rotaRow.date,
                    shift: rotaRow.shift,
                    unit: getUnitFromRota(rotaRow),
                    detail: `Startzeit Mismatch: Rota=${rotaRow.start_time}, Demand=${matchingDemand.start_time}`,
                    severity: 'low'
                });
            }
            if (rotaRow.end_time && matchingDemand.end_time &&
                rotaRow.end_time !== matchingDemand.end_time) {
                issues.push({
                    type: 'mismatch',
                    date: rotaRow.date,
                    shift: rotaRow.shift,
                    unit: getUnitFromRota(rotaRow),
                    detail: `Endzeit Mismatch: Rota=${rotaRow.end_time}, Demand=${matchingDemand.end_time}`,
                    severity: 'low'
                });
            }
        }
    });
    return issues;
}
// Prüfe Skill-Konsistenz
function checkSkillConsistency(rota, demand, nurses) {
    const issues = [];
    rota.forEach(rotaRow => {
        const nurse = nurses.find(n => n.email === rotaRow.nurse_email);
        const matchingDemand = demand.find(d => d.date === rotaRow.date &&
            d.shift === rotaRow.shift);
        if (nurse && matchingDemand) {
            // Prüfe ob Nurse die benötigten Skills hat
            const requiredSkills = matchingDemand.required_skill || [];
            const nurseSkills = nurse.qualifications || [];
            const missingSkills = requiredSkills.filter(skill => !nurseSkills.some(ns => ns.toLowerCase() === skill.toLowerCase()));
            if (missingSkills.length > 0) {
                issues.push({
                    type: 'mismatch',
                    date: rotaRow.date,
                    shift: rotaRow.shift,
                    unit: getUnitFromRota(rotaRow),
                    detail: `Fehlende Skills: ${missingSkills.join(', ')} (Nurse: ${nurse.email})`,
                    severity: 'high'
                });
            }
        }
    });
    return issues;
}
// Prüfe Datenvalidität
function checkDataValidity(demand, rota) {
    const issues = [];
    // Prüfe Demand-Validität
    demand.forEach((row, index) => {
        if (!row.date || !/^\d{4}-\d{2}-\d{2}$/.test(row.date)) {
            issues.push({
                type: 'invalid',
                date: row.date || 'N/A',
                shift: row.shift || 'N/A',
                unit: row.unit_name || 'N/A',
                detail: `Ungültiges Datum in Demand Row ${index + 1}`,
                severity: 'high'
            });
        }
        if (!['Früh', 'Spät', 'Nacht'].includes(row.shift)) {
            issues.push({
                type: 'invalid',
                date: row.date || 'N/A',
                shift: row.shift || 'N/A',
                unit: row.unit_name || 'N/A',
                detail: `Ungültige Schicht in Demand Row ${index + 1}`,
                severity: 'high'
            });
        }
        if (!Number.isInteger(row.needed) || row.needed < 0) {
            issues.push({
                type: 'invalid',
                date: row.date || 'N/A',
                shift: row.shift || 'N/A',
                unit: row.unit_name || 'N/A',
                detail: `Ungültige Anzahl in Demand Row ${index + 1}`,
                severity: 'high'
            });
        }
    });
    // Prüfe Rota-Validität
    rota.forEach((row, index) => {
        if (!row.date || !/^\d{4}-\d{2}-\d{2}$/.test(row.date)) {
            issues.push({
                type: 'invalid',
                date: row.date || 'N/A',
                shift: row.shift || 'N/A',
                unit: getUnitFromRota(row),
                detail: `Ungültiges Datum in Rota Row ${index + 1}`,
                severity: 'high'
            });
        }
        if (!['Früh', 'Spät', 'Nacht'].includes(row.shift)) {
            issues.push({
                type: 'invalid',
                date: row.date || 'N/A',
                shift: row.shift || 'N/A',
                unit: getUnitFromRota(row),
                detail: `Ungültige Schicht in Rota Row ${index + 1}`,
                severity: 'high'
            });
        }
        if (!row.nurse_email || !row.nurse_email.includes('@')) {
            issues.push({
                type: 'invalid',
                date: row.date || 'N/A',
                shift: row.shift || 'N/A',
                unit: getUnitFromRota(row),
                detail: `Ungültige E-Mail in Rota Row ${index + 1}`,
                severity: 'high'
            });
        }
    });
    return issues;
}
// Hauptfunktion für Consistency Check
function runConsistencyCheck(nurses, demand, rota) {
    console.log(`\n🔍 Führe Consistency Check durch`);
    console.log(`   Nurses: ${nurses.length}, Demand: ${demand.length}, Rota: ${rota.length}`);
    const allIssues = [];
    // Führe alle Checks durch
    allIssues.push(...checkDemandDuplicates(demand));
    allIssues.push(...checkRotaDuplicates(rota));
    allIssues.push(...checkDemandRotaConsistency(demand, rota));
    allIssues.push(...checkTimeConsistency(demand, rota));
    allIssues.push(...checkSkillConsistency(rota, demand, nurses));
    allIssues.push(...checkDataValidity(demand, rota));
    // Gruppiere nach Typ und Severity
    const byType = {};
    const bySeverity = {};
    allIssues.forEach(issue => {
        byType[issue.type] = (byType[issue.type] || 0) + 1;
        bySeverity[issue.severity] = (bySeverity[issue.severity] || 0) + 1;
    });
    return {
        totalIssues: allIssues.length,
        byType,
        bySeverity,
        issues: allIssues
    };
}
// CSV-Export
function exportConsistencyCSV(report, filename) {
    const csvPath = path.join(__dirname, '..', 'docs', 'audit', filename);
    const csvDir = path.dirname(csvPath);
    if (!fs.existsSync(csvDir)) {
        fs.mkdirSync(csvDir, { recursive: true });
    }
    const headers = ['date', 'shift', 'unit', 'type', 'severity', 'detail'];
    const rows = report.issues.map(issue => [
        issue.date,
        issue.shift,
        issue.unit,
        issue.type,
        issue.severity,
        issue.detail
    ]);
    const csvContent = [headers, ...rows]
        .map(row => row.map(cell => `"${String(cell).replace(/"/g, '""')}"`).join(','))
        .join('\n');
    fs.writeFileSync(csvPath, csvContent, 'utf8');
    console.log(`✓ Consistency CSV exportiert: ${csvPath}`);
}
// Hauptfunktion
async function main() {
    console.log('🚀 Starte Logic Consistency Check für Pflege-Kopilot Engine');
    console.log('='.repeat(60));
    // Lade Testdaten
    const { nurses } = loadTestData();
    // Generiere Test-Demand und Rota
    const nextMonthData = nextMonth();
    const monthDemand = createMonthDemandStandard ?
        createMonthDemandStandard(nextMonthData.year, nextMonthData.month) :
        [];
    if (monthDemand.length === 0) {
        console.log('⚠️  Kein Demand verfügbar, verwende Fallback');
        monthDemand.push({
            date: '2024-12-23',
            shift: 'Früh',
            start_time: '06:00',
            end_time: '14:00',
            needed: 2,
            required_skill: ['PFK'],
            preferred_skills: [],
            unit_name: 'Tour',
            priority: 'normal',
            break_minutes: 30,
            notes: ''
        });
    }
    // Generiere Rota
    const result = generateForWeek(nurses, monthDemand);
    const rota = result.rota || [];
    console.log(`✓ Generiert: ${result.assigned} zugewiesen, ${result.open} offen`);
    // Führe Consistency Check durch
    const report = runConsistencyCheck(nurses, monthDemand, rota);
    // Exportiere Ergebnisse
    exportConsistencyCSV(report, 'consistency.csv');
    // Zeige Zusammenfassung
    console.log('\n📊 CONSISTENCY CHECK ERGEBNISSE');
    console.log('='.repeat(60));
    console.log(`Gesamt-Issues: ${report.totalIssues}`);
    console.log('\n📋 NACH TYP');
    Object.entries(report.byType).forEach(([type, count]) => {
        console.log(`${type}: ${count}`);
    });
    console.log('\n⚠️  NACH SEVERITY');
    Object.entries(report.bySeverity).forEach(([severity, count]) => {
        console.log(`${severity}: ${count}`);
    });
    // Zeige Top-Issues
    if (report.issues.length > 0) {
        console.log('\n🔍 TOP ISSUES');
        report.issues.slice(0, 10).forEach((issue, i) => {
            console.log(`${i + 1}. [${issue.severity.toUpperCase()}] ${issue.type}: ${issue.detail}`);
        });
        if (report.issues.length > 10) {
            console.log(`... und ${report.issues.length - 10} weitere`);
        }
    }
    else {
        console.log('\n✅ KEINE CONSISTENCY ISSUES GEFUNDEN');
    }
    // Exit-Code basierend auf Severity
    const highIssues = report.bySeverity.high || 0;
    const mediumIssues = report.bySeverity.medium || 0;
    if (highIssues > 0) {
        console.log('\n❌ CONSISTENCY CHECK FEHLGESCHLAGEN');
        console.log(`   ${highIssues} High-Severity Issues gefunden`);
        process.exit(1);
    }
    else if (mediumIssues > 5) {
        console.log('\n⚠️  CONSISTENCY CHECK MIT WARNUNGEN');
        console.log(`   ${mediumIssues} Medium-Severity Issues gefunden`);
        process.exit(0);
    }
    else {
        console.log('\n✅ CONSISTENCY CHECK ERFOLGREICH');
        process.exit(0);
    }
}
// Starte Consistency Check
if (require.main === module) {
    main().catch(error => {
        console.error('❌ Fehler beim Ausführen des Consistency Checks:', error);
        process.exit(1);
    });
}
