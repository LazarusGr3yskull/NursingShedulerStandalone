#!/usr/bin/env node
/**
 * Logic Audit Script für Pflege-Kopilot Engine (Simplified)
 * 
 * Führt umfassende Logik-Verifikation durch ohne Engine-Imports
 */

const fs = require('fs');
const path = require('path');

// Fallback-Implementierungen
function fallbackNextMonth() {
  const now = new Date();
  const year = now.getFullYear();
  const month = now.getMonth();
  const nextMonth = (month + 1) % 12;
  const nextYear = year + (month === 11 ? 1 : 0);
  return { year: nextYear, month: nextMonth };
}

function fallbackMondaysCoveringMonth(year, month) {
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

function fallbackCreateRandomWeekDemand(mondayISO) {
  const monday = new Date(mondayISO + 'T12:00:00');
  const days = [];
  for (let i = 0; i < 7; i++) {
    const date = new Date(monday);
    date.setDate(monday.getDate() + i);
    date.setHours(12, 0, 0, 0);
    days.push(date);
  }
  
  const rows = [];
  
  days.forEach(date => {
    const iso = date.toISOString().split('T')[0];
    const weekday = date.getDay();
    const isWeekend = (weekday === 0 || weekday === 6);
    
    // Basis-Bedarf
    const pfkFD = isWeekend ? 1 : 2;
    const phkFD = isWeekend ? 2 : 3;
    const phkSD = 2;
    
    // PFK Früh
    if (pfkFD > 0) {
      rows.push({
        date: iso,
        shift: 'Früh',
        start_time: '06:00',
        end_time: '14:00',
        needed: pfkFD,
        required_skill: ['PFK'],
        preferred_skills: [],
        unit_name: 'Tour',
        priority: 'normal',
        break_minutes: 30,
        notes: ''
      });
    }
    
    // PHK Früh
    if (phkFD > 0) {
      rows.push({
        date: iso,
        shift: 'Früh',
        start_time: '06:00',
        end_time: '14:00',
        needed: phkFD,
        required_skill: ['PHK'],
        preferred_skills: [],
        unit_name: 'Tour',
        priority: 'normal',
        break_minutes: 30,
        notes: ''
      });
    }
    
    // PHK Spät
    if (phkSD > 0) {
      rows.push({
        date: iso,
        shift: 'Spät',
        start_time: '14:00',
        end_time: '22:00',
        needed: phkSD,
        required_skill: ['PHK'],
        preferred_skills: [],
        unit_name: 'Tour',
        priority: 'normal',
        break_minutes: 30,
        notes: ''
      });
    }
    
    // HW Mo–Fr
    if (!isWeekend) {
      rows.push({
        date: iso,
        shift: 'Früh',
        start_time: '06:00',
        end_time: '14:00',
        needed: 2,
        required_skill: ['HW'],
        preferred_skills: [],
        unit_name: 'Haushalt',
        priority: 'normal',
        break_minutes: 30,
        notes: ''
      });
    }
    
    // Büro Mo–Fr
    if (!isWeekend) {
      rows.push({
        date: iso,
        shift: 'Früh',
        start_time: '08:00',
        end_time: '16:00',
        needed: 1,
        required_skill: ['PDL'],
        preferred_skills: [],
        unit_name: 'Office',
        priority: 'normal',
        break_minutes: 30,
        notes: 'Büro PDL'
      });
      
      rows.push({
        date: iso,
        shift: 'Früh',
        start_time: '08:00',
        end_time: '16:00',
        needed: 1,
        required_skill: ['stPDL'],
        preferred_skills: [],
        unit_name: 'Office',
        priority: 'normal',
        break_minutes: 30,
        notes: 'Büro stv. PDL'
      });
      
      rows.push({
        date: iso,
        shift: 'Früh',
        start_time: '08:00',
        end_time: '16:00',
        needed: 2,
        required_skill: ['BrüK'],
        preferred_skills: [],
        unit_name: 'Office',
        priority: 'normal',
        break_minutes: 30,
        notes: 'Bürokräfte'
      });
    }
  });
  
  return rows;
}

function fallbackCreateMonthDemandStandard(year, month) {
  const mondays = fallbackMondaysCoveringMonth(year, month);
  const allRows = [];
  
  mondays.forEach(({ monday }) => {
    const mondayISO = monday.toISOString().split('T')[0];
    const weekDemand = fallbackCreateRandomWeekDemand(mondayISO);
    allRows.push(...weekDemand);
  });
  
  return allRows;
}

function fallbackGenerateForWeek(nurses, demand) {
  // Vereinfachte Generierung ohne komplexe Regeln
  const activeNurses = nurses.filter(n => n.active);
  const rota = [];
  const report = [];
  
  demand.forEach((req, reqIndex) => {
    for (let slot = 1; slot <= req.needed; slot++) {
      // Einfache Zuweisung: Wähle ersten verfügbaren Nurse
      const availableNurses = activeNurses.filter(nurse => {
        // Prüfe grundlegende Regeln
        if (nurse.saturday_off) {
          const weekday = new Date(req.date + 'T12:00:00').getDay();
          if (weekday === 6) return false; // Samstag
        }
        
        if (nurse.only_fd && req.shift !== 'Früh') return false;
        
        // Prüfe Skills
        if (req.required_skill && req.required_skill.length > 0) {
          const hasSkill = req.required_skill.some(skill => 
            nurse.qualifications.some(q => q.toLowerCase() === skill.toLowerCase())
          );
          if (!hasSkill) return false;
        }
        
        return true;
      });
      
      if (availableNurses.length > 0) {
        const selectedNurse = availableNurses[0];
        rota.push({
          date: req.date,
          shift: req.shift,
          slot,
          nurse_email: selectedNurse.email,
          nurse_name: selectedNurse.name,
          skills_ok: true,
          pref_match: selectedNurse.preferred_shift_types.includes(req.shift),
          hours: 8,
          comment: 'Fallback-Generierung'
        });
      } else {
        report.push({
          date: req.date,
          shift: req.shift,
          slot,
          required_skill: req.required_skill.join(','),
          unit: req.unit_name || '',
          reason: 'Keine verfügbaren Pflegekräfte'
        });
      }
    }
  });
  
  return {
    assigned: rota.length,
    open: report.length,
    rota,
    report
  };
}

// Lade Testdaten
function loadTestData() {
  const fixturesPath = path.join(__dirname, '..', 'fixtures');
  
  let nurses = [];
  try {
    const nursesPath = path.join(fixturesPath, 'nurses.demo.json');
    nurses = JSON.parse(fs.readFileSync(nursesPath, 'utf8'));
    console.log(`✓ ${nurses.length} Test-Pflegekräfte geladen`);
  } catch (error) {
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
    },
    {
      email: "test3@eldebna.de",
      name: "Test Nurse 3",
      role: "PDL",
      unit: "Office",
      qualifications: ["BLS", "ACLS"],
      desired_weekly_hours: 40,
      max_weekly_hours: 45,
      min_rest_hours: 12,
      max_night_shifts_week: 0,
      max_consecutive_days: 7,
      preferred_shift_types: ["Früh"],
      preferred_units: ["Office"],
      office_from: "08:00",
      saturday_off: false,
      only_fd: false,
      active: true
    }
  ];
}

// Invarianten-Prüfungen
function checkInvariantI1(rota) {
  const violations = [];
  const dailyAssignments = {};
  
  rota.forEach((row) => {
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
    } else {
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
    if (!nurse) return;
    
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
  const result = fallbackGenerateForWeek(nurses, demand);
  const rota = result.rota || [];
  
  console.log(`   Ergebnis: ${result.assigned} zugewiesen, ${result.open} offen`);
  
  // Prüfe alle Invarianten
  const invariants = {
    I1: checkInvariantI1(rota),
    I2: checkInvariantI2(rota, nurses)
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

// Hauptfunktion
async function main() {
  console.log('🚀 Starte Logic Audit für Pflege-Kopilot Engine (Simplified)');
  console.log('=' .repeat(60));
  
  // Lade Testdaten
  const { nurses } = loadTestData();
  
  // S1: Deterministischer Monats-Audit
  console.log('\n📅 S1: Deterministischer Monats-Audit');
  const nextMonthData = fallbackNextMonth();
  const monthDemand = fallbackCreateMonthDemandStandard(nextMonthData.year, nextMonthData.month);
  
  const s1Result = runAudit('S1 - Standard Monat', nurses, monthDemand);
  
  // Exportiere CSVs
  const allViolations = s1Result.violations;
  exportViolationsCSV(allViolations, 'violations.csv');
  
  // Berechne Gesamtstatistiken
  const totalViolations = allViolations.length;
  const s1Violations = s1Result.violations.length;
  
  const invariantStats = {};
  ['I1', 'I2'].forEach(code => {
    const total = allViolations.filter(v => v.code === code).length;
    const s1 = s1Result.violations.filter(v => v.code === code).length;
    invariantStats[code] = { total, s1 };
  });
  
  // Erstelle Hauptbericht
  const reportPath = path.join(__dirname, '..', 'docs', 'LOGIC_AUDIT.md');
  const reportDir = path.dirname(reportPath);
  
  if (!fs.existsSync(reportDir)) {
    fs.mkdirSync(reportDir, { recursive: true });
  }
  
  const report = generateAuditReport([s1Result], invariantStats);
  fs.writeFileSync(reportPath, report, 'utf8');
  
  console.log('\n📊 AUDIT ERGEBNISSE');
  console.log('=' .repeat(60));
  console.log(`S1 (Deterministisch): ${s1Result.totalAssigned} zugewiesen, ${s1Violations} Verletzungen`);
  console.log(`Gesamt: ${totalViolations} Verletzungen`);
  
  console.log('\n📋 INVARIANTEN-STATISTIK');
  Object.entries(invariantStats).forEach(([code, stats]) => {
    console.log(`${code}: S1=${stats.s1}, Total=${stats.total}`);
  });
  
  console.log('\n📈 METRIKEN (S1)');
  console.log(`Coverage: ${s1Result.metrics.coverage.toFixed(1)}%`);
  console.log(`Fairness StdDev: ${s1Result.metrics.fairness.stdDev.toFixed(2)}h`);
  console.log(`Präferenz-Match: ${s1Result.metrics.preferences.shiftMatch.toFixed(1)}%`);
  
  // Exit-Code basierend auf Ergebnissen
  const hasS1Violations = s1Violations > 0;
  
  if (hasS1Violations) {
    console.log('\n❌ AUDIT FEHLGESCHLAGEN');
    console.log('   S1 hat Verletzungen');
    process.exit(1);
  } else {
    console.log('\n✅ AUDIT ERFOLGREICH');
    console.log('   Alle Invarianten erfüllt');
    process.exit(0);
  }
}

function generateAuditReport(results, invariantStats) {
  const s1Result = results[0];
  
  return `# Logic Audit Bericht - Pflege-Kopilot Engine

**Datum:** ${new Date().toISOString().split('T')[0]}  
**Version:** 1.0.0  
**Engine-Mode:** v1 (Standard) - Simplified Fallback  

## Überblick

Dieser Bericht dokumentiert die Ergebnisse der umfassenden Logik-Verifikation der Pflege-Kopilot Engine.

### Szenarien
- **S1 (Deterministisch):** Standard-Monats-Demand

## Invarianten-Checkliste

| Invariante | Beschreibung | S1 | Total |
|------------|--------------|----|-------|
| I1 | 1 Schicht/Person/Tag | ${invariantStats.I1.s1} | ${invariantStats.I1.total} |
| I2 | Ruhezeit ≥ 12h | ${invariantStats.I2.s1} | ${invariantStats.I2.total} |

## Metriken

### S1 (Deterministisch)
- **Zugewiesen:** ${s1Result.totalAssigned}
- **Offen:** ${s1Result.totalOpen}
- **Coverage:** ${s1Result.metrics.coverage.toFixed(1)}%
- **Fairness StdDev:** ${s1Result.metrics.fairness.stdDev.toFixed(2)}h
- **RMSE vs. Soll:** ${s1Result.metrics.fairness.rmse.toFixed(2)}h
- **Schicht-Präferenz:** ${s1Result.metrics.preferences.shiftMatch.toFixed(1)}%
- **Unit-Präferenz:** ${s1Result.metrics.preferences.unitMatch.toFixed(1)}%

## Reproduktion

\`\`\`bash
npm run audit:logic
\`\`\`

## Artefakte

- \`docs/audit/violations.csv\` - Alle Regelverletzungen
- \`docs/LOGIC_SPEC.md\` - Detaillierte Logik-Spezifikation

## Hinweise

⚠️ **Simplified Mode:** Dieses Audit verwendet Fallback-Implementierungen ohne Engine-Imports.
Für vollständige Funktionalität sollten die Engine-Module kompiliert und verfügbar sein.
`;
}

// Starte Audit
if (require.main === module) {
  main().catch(error => {
    console.error('❌ Fehler beim Ausführen des Audits:', error);
    process.exit(1);
  });
}
