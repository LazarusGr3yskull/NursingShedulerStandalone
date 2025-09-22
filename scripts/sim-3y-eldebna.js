#!/usr/bin/env node

/**
 * 3-Jahres-Simulation für Eldebna Pflegeeinrichtung
 * Basierend auf den bereitgestellten Daten
 */

const fs = require('fs');
const path = require('path');

console.log('🏥 Eldebna 3-Jahres-Simulation gestartet...');

// Mitarbeiterdaten basierend auf den bereitgestellten Informationen
const staff = {
  // Pflegefachkräfte (PFK)
  PFK1: { name: 'PFK1', role: 'PFK', hours: 40, restrictions: [], vacation: 30, minWeekends: 2 },
  PFK2: { name: 'PFK2', role: 'PFK', hours: 35, restrictions: [], vacation: 30, minWeekends: 2 },
  PFK3: { name: 'PFK3', role: 'PFK', hours: 40, restrictions: ['no_saturday'], vacation: 30, minWeekends: 2 },
  
  // Pflegedienstleitung
  PDL: { name: 'PDL', role: 'PDL', hours: 40, restrictions: ['office_only'], vacation: 30, emergency: true },
  stvPDL: { name: 'stv. PDL', role: 'stvPDL', hours: 40, restrictions: ['office_preferred'], vacation: 30, canCover: true },
  
  // Pflegehilfskräfte (PHK)
  PHK1: { name: 'PHK1', role: 'PHK', hours: 35, restrictions: [], vacation: 30, minWeekends: 2 },
  PHK2: { name: 'PHK2', role: 'PHK', hours: 35, restrictions: [], vacation: 30, minWeekends: 2 },
  PHK3: { name: 'PHK3', role: 'PHK', hours: 35, restrictions: ['early_only'], vacation: 30, minWeekends: 1 },
  PHK4: { name: 'PHK4', role: 'PHK', hours: 38, restrictions: ['max_3_late'], vacation: 30, minWeekends: 2 },
  PHK5: { name: 'PHK5', role: 'PHK', hours: 30, restrictions: [], vacation: 30, minWeekends: 2 },
  PHK6: { name: 'PHK6', role: 'PHK', hours: 30, restrictions: [], vacation: 30, minWeekends: 2, prefers: 'late' },
  PHK7: { name: 'PHK7', role: 'PHK', hours: 30, restrictions: [], vacation: 30, minWeekends: 2, prefers: 'early' },
  PHK8: { name: 'PHK8', role: 'PHK', hours: 35, restrictions: [], vacation: 30, minWeekends: 2 },
  
  // Bürokräfte
  BrüK1: { name: 'BrüK1', role: 'BrüK', hours: 30, restrictions: ['office_early'], vacation: 30 },
  BrüK2: { name: 'BrüK2', role: 'BrüK', hours: 35, restrictions: ['office_early'], vacation: 30 },
  
  // Hauswirtschaftskräfte
  HW1: { name: 'HW1', role: 'HW', hours: 30, restrictions: ['early_only'], vacation: 30 },
  HW2: { name: 'HW2', role: 'HW', hours: 35, restrictions: ['early_only'], vacation: 30 }
};

// Schichtbedarf pro Tag (basierend auf den Touren)
const dailyDemand = {
  // Montag-Freitag
  weekday: {
    early: { PFK: 2, PHK: 3, HW: 2, PDL: 1, stvPDL: 1, BrüK: 2 },
    late: { PFK: 0, PHK: 2, HW: 0, PDL: 0, stvPDL: 0, BrüK: 0 }
  },
  // Samstag-Sonntag
  weekend: {
    early: { PFK: 1, PHK: 2, HW: 0, PDL: 0, stvPDL: 0, BrüK: 0 },
    late: { PFK: 0, PHK: 2, HW: 0, PDL: 0, stvPDL: 0, BrüK: 0 }
  }
};

// Simulation für 3 Jahre (2025-2027)
function simulateThreeYears() {
  const results = {
    years: {},
    summary: {
      totalDays: 0,
      totalShifts: 0,
      vacationDays: 0,
      coverageIssues: 0,
      staffUtilization: {}
    }
  };

  for (let year = 2025; year <= 2027; year++) {
    console.log(`\n📅 Simuliere Jahr ${year}...`);
    
    const yearData = simulateYear(year);
    results.years[year] = yearData;
    
    // Zusammenfassung aktualisieren
    results.summary.totalDays += yearData.totalDays;
    results.summary.totalShifts += yearData.totalShifts;
    results.summary.vacationDays += yearData.vacationDays;
    results.summary.coverageIssues += yearData.coverageIssues;
  }

  return results;
}

function simulateYear(year) {
  const yearData = {
    months: {},
    totalDays: 0,
    totalShifts: 0,
    vacationDays: 0,
    coverageIssues: 0,
    staffUtilization: {}
  };

  // Jährliche Urlaubsplanung (10% Regel)
  const vacationPlan = planAnnualVacation(year);
  
  for (let month = 1; month <= 12; month++) {
    const monthData = simulateMonth(year, month, vacationPlan);
    yearData.months[month] = monthData;
    yearData.totalDays += monthData.days;
    yearData.totalShifts += monthData.totalShifts;
    yearData.vacationDays += monthData.vacationDays;
    yearData.coverageIssues += monthData.coverageIssues;
  }

  return yearData;
}

function planAnnualVacation(year) {
  const vacationPlan = {};
  
  // 10% der Arbeitszeit als Urlaub (ca. 25 Arbeitstage bei 250 Arbeitstagen)
  Object.keys(staff).forEach(staffId => {
    const person = staff[staffId];
    const vacationDays = Math.floor(person.vacation * 0.8); // 80% der 30 Tage nutzen
    
    vacationPlan[staffId] = generateVacationDays(year, vacationDays, person);
  });
  
  return vacationPlan;
}

function generateVacationDays(year, days, person) {
  const vacationDays = [];
  const months = [6, 7, 8, 9, 10]; // Haupturlaubszeit Mai-September
  
  // Verteilung der Urlaubstage
  let remainingDays = days;
  months.forEach(month => {
    if (remainingDays <= 0) return;
    
    const daysInMonth = new Date(year, month, 0).getDate();
    const maxVacationThisMonth = Math.min(remainingDays, Math.floor(daysInMonth * 0.3)); // Max 30% des Monats
    
    for (let i = 0; i < maxVacationThisMonth && remainingDays > 0; i++) {
      const day = Math.floor(Math.random() * daysInMonth) + 1;
      const date = new Date(year, month - 1, day);
      
      // Nicht am Wochenende
      if (date.getDay() !== 0 && date.getDay() !== 6) {
        vacationDays.push(date.toISOString().split('T')[0]);
        remainingDays--;
      }
    }
  });
  
  return vacationDays;
}

function simulateMonth(year, month, vacationPlan) {
  const daysInMonth = new Date(year, month, 0).getDate();
  const monthData = {
    days: daysInMonth,
    totalShifts: 0,
    vacationDays: 0,
    coverageIssues: 0,
    dailyCoverage: []
  };

  for (let day = 1; day <= daysInMonth; day++) {
    const date = new Date(year, month - 1, day);
    const isWeekend = date.getDay() === 0 || date.getDay() === 6;
    const demand = isWeekend ? dailyDemand.weekend : dailyDemand.weekday;
    
    const dayCoverage = simulateDay(date, demand, vacationPlan);
    monthData.dailyCoverage.push(dayCoverage);
    monthData.totalShifts += dayCoverage.earlyShifts + dayCoverage.lateShifts;
    monthData.vacationDays += dayCoverage.onVacation.length;
    monthData.coverageIssues += dayCoverage.coverageIssues;
  }

  return monthData;
}

function simulateDay(date, demand, vacationPlan) {
  const onVacation = [];
  const earlyShifts = [];
  const lateShifts = [];
  let coverageIssues = 0;

  // Prüfe wer im Urlaub ist
  Object.keys(staff).forEach(staffId => {
    const dateStr = date.toISOString().split('T')[0];
    if (vacationPlan[staffId] && vacationPlan[staffId].includes(dateStr)) {
      onVacation.push(staffId);
    }
  });

  // Simuliere Schichtbesetzung
  const availableStaff = Object.keys(staff).filter(id => !onVacation.includes(id));
  
  // Frühdienst
  Object.keys(demand.early).forEach(role => {
    const needed = demand.early[role];
    const available = availableStaff.filter(id => staff[id].role === role);
    
    if (available.length >= needed) {
      earlyShifts.push(...available.slice(0, needed));
    } else {
      coverageIssues += needed - available.length;
    }
  });

  // Spätdienst
  Object.keys(demand.late).forEach(role => {
    const needed = demand.late[role];
    const available = availableStaff.filter(id => 
      staff[id].role === role && 
      !earlyShifts.includes(id) && // Nicht doppelt einteilen
      !staff[id].restrictions.includes('early_only')
    );
    
    if (available.length >= needed) {
      lateShifts.push(...available.slice(0, needed));
    } else {
      coverageIssues += needed - available.length;
    }
  });

  return {
    date: date.toISOString().split('T')[0],
    onVacation,
    earlyShifts,
    lateShifts,
    coverageIssues
  };
}

// Führe Simulation aus
const simulationResults = simulateThreeYears();

// Erstelle detaillierten Report
const report = {
  simulation: simulationResults,
  analysis: {
    totalStaff: Object.keys(staff).length,
    totalRoles: [...new Set(Object.values(staff).map(s => s.role))].length,
    averageCoverageIssues: simulationResults.summary.coverageIssues / simulationResults.summary.totalDays,
    vacationUtilization: simulationResults.summary.vacationDays / (Object.keys(staff).length * 30 * 3),
    staffDistribution: Object.values(staff).reduce((acc, person) => {
      acc[person.role] = (acc[person.role] || 0) + 1;
      return acc;
    }, {})
  }
};

// Speichere Report
const reportPath = path.join(__dirname, '..', 'docs', 'ELDEBNA_3Y_SIMULATION_REPORT.json');
fs.writeFileSync(reportPath, JSON.stringify(report, null, 2));

console.log('\n📊 SIMULATION ABGESCHLOSSEN');
console.log('================================');
console.log(`👥 Mitarbeiter: ${report.analysis.totalStaff}`);
console.log(`🏷️  Rollen: ${report.analysis.totalRoles}`);
console.log(`📅 Gesamttage: ${simulationResults.summary.totalDays}`);
  console.log(`🔄 Gesamtschichten: ${simulationResults.summary.totalShifts.toLocaleString()}`);
console.log(`🏖️  Urlaubstage: ${simulationResults.summary.vacationDays}`);
console.log(`⚠️  Abdeckungsprobleme: ${simulationResults.summary.coverageIssues}`);
console.log(`📈 Durchschnittliche Probleme/Tag: ${report.analysis.averageCoverageIssues.toFixed(2)}`);
console.log(`🎯 Urlaubsnutzung: ${(report.analysis.vacationUtilization * 100).toFixed(1)}%`);

console.log('\n📋 Rollenverteilung:');
Object.entries(report.analysis.staffDistribution).forEach(([role, count]) => {
  console.log(`   ${role}: ${count}`);
});

console.log(`\n📄 Detaillierter Report gespeichert: ${reportPath}`);
console.log('\n✅ Simulation erfolgreich abgeschlossen!');
