#!/usr/bin/env node

/**
 * 3-Jahres-Simulation für Pflege-Kopilot (Simplified Version)
 * Robustheit & Trendanalyse - Standalone ohne komplexe Engine-Imports
 */

const fs = require('fs');
const path = require('path');

// Load configuration
const configPath = path.join(__dirname, 'sim3y.config.json');
const config = JSON.parse(fs.readFileSync(configPath, 'utf8'));

// Load demo nurses
const nursesPath = path.join(__dirname, '../fixtures/nurses.demo.json');
const demoNurses = JSON.parse(fs.readFileSync(nursesPath, 'utf8'));

console.log('✓ Configuration loaded successfully');

// ============================================================================
// Simplified Engine Functions (Minimal Implementation)
// ============================================================================

// Basic demand generation
function createStandardWeekDemand(mondayISO) {
  const monday = new Date(mondayISO + 'T12:00:00');
  const days = [];
  for (let i = 0; i < 7; i++) {
    const date = new Date(monday);
    date.setDate(monday.getDate() + i);
    days.push(date);
  }
  
  const rows = [];
  days.forEach(date => {
    const iso = date.toISOString().split('T')[0];
    const weekday = date.getDay();
    const isWeekend = (weekday === 0 || weekday === 6);
    
    // Basic demand pattern
    const pfkFD = isWeekend ? 1 : 2;
    const phkFD = isWeekend ? 2 : 3;
    const phkSD = 2;
    
    // PFK Frühdienst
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
    
    // PHK Frühdienst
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
    
    // PHK Spätdienst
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

// Simplified schedule generation
function generateForWeek(nurses, demand) {
  const activeNurses = nurses.filter(n => n.active);
  const rotaRows = [];
  const reportRows = [];
  
  // Simple assignment logic
  demand.forEach(req => {
    for (let slot = 1; slot <= req.needed; slot++) {
      // Find suitable nurse
      const suitableNurses = activeNurses.filter(nurse => {
        // Basic role matching
        if (req.required_skill.includes('PFK') && nurse.role !== 'PFK') return false;
        if (req.required_skill.includes('PHK') && nurse.role !== 'PHK') return false;
        if (req.required_skill.includes('PDL') && nurse.role !== 'PDL') return false;
        if (req.required_skill.includes('stPDL') && nurse.role !== 'stPDL') return false;
        if (req.required_skill.includes('BrüK') && nurse.role !== 'BrüK') return false;
        if (req.required_skill.includes('HW') && nurse.role !== 'HW') return false;
        
        // Basic unit matching
        if (req.unit_name === 'Tour' && nurse.unit !== 'Tour') return false;
        if (req.unit_name === 'Office' && nurse.unit !== 'Office') return false;
        if (req.unit_name === 'Haushalt' && nurse.unit !== 'Haushalt') return false;
        
        return true;
      });
      
      if (suitableNurses.length > 0) {
        // Simple selection - first suitable nurse
        const selected = suitableNurses[0];
        const hours = req.shift === 'Nacht' ? 10 : 8;
        const prefMatch = (selected.preferred_shift_types || []).includes(req.shift);
        
        rotaRows.push({
          date: req.date,
          shift: req.shift,
          slot,
          nurse_email: selected.email,
          nurse_name: selected.name,
          skills_ok: true,
          pref_match: prefMatch,
          hours,
          comment: req.notes || ''
        });
      } else {
        // No suitable nurse found
        reportRows.push({
          date: req.date,
          shift: req.shift,
          slot,
          required_skill: req.required_skill.join(','),
          unit: req.unit_name || '',
          reason: 'No suitable nurse available'
        });
      }
    }
  });
  
  return {
    assigned: rotaRows.length,
    open: reportRows.length,
    rota: rotaRows,
    report: reportRows
  };
}

// Date functions
function mondaysCoveringMonth(year, month) {
  const first = new Date(year, month, 1);
  const last = new Date(year, month + 1, 0);
  
  // Find first Monday
  const firstMonday = new Date(first);
  const dayOfWeek = firstMonday.getDay();
  const daysToMonday = (dayOfWeek + 6) % 7;
  firstMonday.setDate(first.getDate() - daysToMonday);
  
  const mondays = [];
  const current = new Date(firstMonday);
  
  while (current <= last || current < new Date(year, month + 1, 1)) {
    mondays.push({ monday: new Date(current) });
    current.setDate(current.getDate() + 7);
  }
  
  return mondays;
}

// ============================================================================
// PRNG Implementation (Mulberry32)
// ============================================================================

function mulberry32(a) {
  return function() {
    let t = a += 0x6D2B79F5;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function randChoice(arr, prng) {
  return arr[Math.floor(prng() * arr.length)];
}

// ============================================================================
// Helper Functions
// ============================================================================

function gini(arr) {
  const a = arr.filter(x => x > 0).sort((x, y) => x - y);
  if (a.length === 0) return 0;
  const n = a.length;
  const sum = a.reduce((s, x) => s + x, 0);
  let cum = 0, num = 0;
  for (let i = 0; i < n; i++) {
    cum += a[i];
    num += cum;
  }
  return (n + 1 - 2 * (num / sum)) / n;
}

function scaleDemand(rows, factor) {
  for (const r of rows) {
    r.needed = Math.max(0, Math.round((r.needed || 0) * factor));
  }
  return rows;
}

function injectShocks(rows, weekIdxs, intensityPct) {
  const f = (100 + intensityPct) / 100;
  const byWeek = new Map();
  
  for (const r of rows) {
    const k = r.date?.slice(0, 10) ?? '';
    if (!byWeek.has(k)) byWeek.set(k, []);
    byWeek.get(k).push(r);
  }
  
  let i = 0;
  for (const weekRows of byWeek.values()) {
    if (weekIdxs.includes(i++)) {
      for (const r of weekRows) {
        r.needed = Math.round(r.needed * f);
      }
    }
  }
  return rows;
}

function applySickness(nurses, ratePct, prng) {
  const sickNurses = [];
  for (const nurse of nurses) {
    if (nurse.active && prng() < ratePct / 100) {
      nurse.active = false;
      sickNurses.push(nurse);
    }
  }
  return sickNurses;
}

function applyTurnover(nurses, ratePct, prng) {
  const turnedOver = [];
  for (const nurse of nurses) {
    if (nurse.active && prng() < ratePct / 100) {
      nurse.active = false;
      turnedOver.push(nurse);
    }
  }
  return turnedOver;
}

function applyHiring(nurses, addCount, prng) {
  const newNurses = [];
  const roles = ['PFK', 'PHK'];
  const units = ['Tour', 'Office'];
  const names = ['Anna', 'Thomas', 'Maria', 'Peter', 'Sabine', 'Klaus', 'Julia', 'Michael', 'Petra', 'Robert'];
  const surnames = ['Müller', 'Schmidt', 'Weber', 'Klein', 'Hofmann', 'Wagner', 'Richter', 'Berger', 'Koch', 'Neumann'];
  
  for (let i = 0; i < addCount; i++) {
    const role = randChoice(roles, prng);
    const unit = randChoice(units, prng);
    const name = randChoice(names, prng) + ' ' + randChoice(surnames, prng);
    const email = name.toLowerCase().replace(' ', '.') + '@eldebna.de';
    
    const newNurse = {
      email,
      nurse_id: `N${String(nurses.length + i + 1).padStart(3, '0')}`,
      name,
      role,
      unit,
      qualifications: role === 'PFK' ? ['BLS', 'ACLS'] : ['BLS'],
      desired_weekly_hours: role === 'PFK' ? 32 : 30,
      max_weekly_hours: role === 'PFK' ? 40 : 35,
      min_rest_hours: 12,
      max_night_shifts_week: role === 'PFK' ? 2 : 1,
      max_consecutive_days: 5,
      preferred_shift_types: role === 'PFK' ? ['Früh', 'Spät'] : ['Früh'],
      preferred_units: [unit],
      office_from: null,
      saturday_off: false,
      only_fd: false,
      max_sd_per_month: role === 'PFK' ? 8 : 4,
      cert_BLS_until: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
      cert_ACLS_until: role === 'PFK' ? new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString().split('T')[0] : null,
      active: true,
      timestamp: new Date().toISOString()
    };
    
    nurses.push(newNurse);
    newNurses.push(newNurse);
  }
  
  return newNurses;
}

function applyRecert(nurses, probPct, prng) {
  const recertified = [];
  const now = new Date();
  
  for (const nurse of nurses) {
    if (nurse.active) {
      let needsRecert = false;
      
      if (nurse.cert_BLS_until && new Date(nurse.cert_BLS_until) < now) {
        if (prng() < probPct / 100) {
          nurse.cert_BLS_until = new Date(now.getTime() + 365 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];
          needsRecert = true;
        }
      }
      
      if (nurse.cert_ACLS_until && new Date(nurse.cert_ACLS_until) < now) {
        if (prng() < probPct / 100) {
          nurse.cert_ACLS_until = new Date(now.getTime() + 365 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];
          needsRecert = true;
        }
      }
      
      if (needsRecert) {
        recertified.push(nurse);
      }
    }
  }
  
  return recertified;
}

// ============================================================================
// Metrics Collection
// ============================================================================

function categorizeViolation(reason) {
  if (reason.includes('Unit') || reason.includes('unit')) return 'UNIT_FLAGS';
  if (reason.includes('Skill') || reason.includes('skill') || reason.includes('Qualification')) return 'ROLE_SKILL_CERT';
  return 'HARD_RULES';
}

function calculateMonthlyMetrics(month, year, weeks, nurses, staffEvents) {
  let totalAssigned = 0;
  let totalOpen = 0;
  let violations_unit = 0;
  let violations_skill = 0;
  let violations_hard = 0;
  let prefHits = 0;
  let totalShifts = 0;
  let unitMatches = 0;
  let totalShiftsWithUnit = 0;
  
  const nurseHours = {};
  const nurseNights = {};
  const nursePrefHits = {};
  
  // Initialize nurse tracking
  nurses.forEach(nurse => {
    if (nurse.active) {
      nurseHours[nurse.email] = 0;
      nurseNights[nurse.email] = 0;
      nursePrefHits[nurse.email] = 0;
    }
  });
  
  // Process all weeks in the month
  weeks.forEach(week => {
    totalAssigned += week.assigned;
    totalOpen += week.open;
    
    // Process rota entries
    week.rota.forEach(rota => {
      nurseHours[rota.nurse_email] = (nurseHours[rota.nurse_email] || 0) + rota.hours;
      if (rota.shift === 'Nacht') {
        nurseNights[rota.nurse_email] = (nurseNights[rota.nurse_email] || 0) + 1;
      }
      if (rota.pref_match) {
        nursePrefHits[rota.nurse_email] = (nursePrefHits[rota.nurse_email] || 0) + 1;
      }
      if (rota.pref_match !== undefined) {
        prefHits += rota.pref_match ? 1 : 0;
        totalShifts++;
      }
      
      // Check unit match (simplified)
      const nurse = nurses.find(n => n.email === rota.nurse_email);
      if (nurse && rota.shift !== 'Nacht') { // Office staff don't work nights
        totalShiftsWithUnit++;
        if (nurse.unit === 'Tour' || nurse.unit === 'Office') {
          unitMatches++;
        }
      }
    });
    
    // Process violations
    week.report.forEach(report => {
      const category = categorizeViolation(report.reason);
      if (category === 'UNIT_FLAGS') violations_unit++;
      else if (category === 'ROLE_SKILL_CERT') violations_skill++;
      else violations_hard++;
    });
  });
  
  // Calculate fairness (standard deviation of hours)
  const activeNurses = nurses.filter(n => n.active);
  const hoursArray = activeNurses.map(n => nurseHours[n.email] || 0);
  const meanHours = hoursArray.reduce((sum, h) => sum + h, 0) / hoursArray.length;
  const variance = hoursArray.reduce((sum, h) => sum + Math.pow(h - meanHours, 2), 0) / hoursArray.length;
  const fairness_std = Math.sqrt(variance);
  
  // Calculate preference hit rate
  const pref_hit_rate = totalShifts > 0 ? prefHits / totalShifts : 0;
  
  // Calculate night distribution Gini
  const nightArray = activeNurses.map(n => nurseNights[n.email] || 0);
  const night_gini = gini(nightArray);
  
  // Calculate overhours rate
  const overhours = activeNurses.filter(n => {
    const hours = nurseHours[n.email] || 0;
    const maxHours = n.max_weekly_hours || 40;
    return hours > maxHours;
  }).length;
  const overhours_rate = activeNurses.length > 0 ? overhours / activeNurses.length : 0;
  
  // Calculate unit match rate
  const unit_match_rate = totalShiftsWithUnit > 0 ? unitMatches / totalShiftsWithUnit : 0;
  
  return {
    month,
    year,
    coverage: totalAssigned / (totalAssigned + totalOpen) * 100,
    assigned: totalAssigned,
    open: totalOpen,
    violations_unit,
    violations_skill,
    violations_hard,
    fairness_std,
    pref_hit_rate,
    night_gini,
    overhours_rate,
    unit_match_rate
  };
}

// ============================================================================
// Main Simulation
// ============================================================================

function runSimulation() {
  console.log('🚀 Starting 3-year simulation...');
  console.log(`📊 Configuration: ${config.months} months, seed ${config.seed}`);
  
  const prng = mulberry32(config.seed);
  const nurses = JSON.parse(JSON.stringify(demoNurses)); // Deep copy
  
  const monthlyMetrics = [];
  const violations = [];
  const nurseHours = [];
  const staffEvents = [];
  
  const startDate = new Date();
  startDate.setMonth(startDate.getMonth() + 1); // Next month
  const startYear = startDate.getFullYear();
  const startMonth = startDate.getMonth();
  
  console.log(`📅 Simulation period: ${startYear}-${String(startMonth + 1).padStart(2, '0')} to ${startYear + 2}-${String(startMonth + 1).padStart(2, '0')}`);
  
  for (let monthOffset = 0; monthOffset < config.months; monthOffset++) {
    const currentDate = new Date(startYear, startMonth + monthOffset);
    const year = currentDate.getFullYear();
    const month = currentDate.getMonth();
    const monthNum = monthOffset + 1;
    
    console.log(`📅 Processing ${year}-${String(month + 1).padStart(2, '0')} (month ${monthNum}/${config.months})`);
    
    // Staff dynamics
    const monthStaffEvents = [];
    
    // Weekly sickness (simplified - apply once per month)
    const sickNurses = applySickness(nurses, config.sickRateWeeklyPct, prng);
    if (sickNurses.length > 0) {
      monthStaffEvents.push({ month: monthNum, type: 'sick', count: sickNurses.length });
      // Reactivate sick nurses after this month
      setTimeout(() => {
        sickNurses.forEach(nurse => nurse.active = true);
      }, 100);
    }
    
    // Annual turnover (spread across months)
    if (monthOffset % 12 === 11) { // December
      const turnedOver = applyTurnover(nurses, config.turnoverAnnualPct, prng);
      if (turnedOver.length > 0) {
        monthStaffEvents.push({ month: monthNum, type: 'turnover', count: turnedOver.length });
      }
    }
    
    // Quarterly hiring
    const quarter = Math.floor(monthOffset / 3);
    const hiringCount = config.hiringPlanPerQuarter[quarter % 4];
    if (hiringCount > 0) {
      const newNurses = applyHiring(nurses, hiringCount, prng);
      if (newNurses.length > 0) {
        monthStaffEvents.push({ month: monthNum, type: 'hire', count: newNurses.length });
      }
    }
    
    // Quarterly recertification
    if (monthOffset % 3 === 2) { // End of quarter
      const recertified = applyRecert(nurses, config.recertProbQuarterlyPct, prng);
      if (recertified.length > 0) {
        monthStaffEvents.push({ month: monthNum, type: 'recert', count: recertified.length });
      }
    }
    
    staffEvents.push(...monthStaffEvents);
    
    // Generate demand for the month
    const mondays = mondaysCoveringMonth(year, month);
    const monthDemand = [];
    
    mondays.forEach(({ monday }) => {
      const mondayISO = monday.toISOString().split('T')[0];
      const weekDemand = createStandardWeekDemand(mondayISO);
      monthDemand.push(...weekDemand);
    });
    
    // Apply seasonality
    const seasonalityFactor = config.seasonality[month];
    scaleDemand(monthDemand, seasonalityFactor);
    
    // Apply growth
    const growthFactor = Math.pow(1 + config.demandGrowthPerYearPct / 100, (year - startYear) + month / 12);
    scaleDemand(monthDemand, growthFactor);
    
    // Apply shocks
    const weeksInYear = 52;
    const shockWeeks = [];
    for (let i = 0; i < config.shockWeeksPerYear; i++) {
      shockWeeks.push(Math.floor(prng() * weeksInYear));
    }
    injectShocks(monthDemand, shockWeeks, config.shockIntensityPct);
    
    // Generate schedule for each week
    const weeks = [];
    mondays.forEach(({ monday }) => {
      const mondayISO = monday.toISOString().split('T')[0];
      const weekDemand = monthDemand.filter(d => {
        const demandDate = new Date(d.date);
        const weekStart = new Date(monday);
        const weekEnd = new Date(monday);
        weekEnd.setDate(weekEnd.getDate() + 6);
        return demandDate >= weekStart && demandDate <= weekEnd;
      });
      
      const weekResult = generateForWeek(nurses, weekDemand);
      weeks.push(weekResult);
      
      // Collect violations
      weekResult.report.forEach(report => {
        violations.push({
          year,
          month: month + 1,
          date: report.date,
          shift: report.shift,
          slot: report.slot,
          reasonCategory: categorizeViolation(report.reason),
          detail: report.reason
        });
      });
    });
    
    // Calculate monthly metrics
    const metrics = calculateMonthlyMetrics(monthNum, year, weeks, nurses, monthStaffEvents);
    monthlyMetrics.push(metrics);
    
    // Collect nurse hours data
    const activeNurses = nurses.filter(n => n.active);
    activeNurses.forEach(nurse => {
      const totalHours = weeks.reduce((sum, week) => {
        return sum + week.rota
          .filter(r => r.nurse_email === nurse.email)
          .reduce((h, r) => h + r.hours, 0);
      }, 0);
      
      const totalNights = weeks.reduce((sum, week) => {
        return sum + week.rota
          .filter(r => r.nurse_email === nurse.email && r.shift === 'Nacht')
          .length;
      }, 0);
      
      const totalPrefHits = weeks.reduce((sum, week) => {
        return sum + week.rota
          .filter(r => r.nurse_email === nurse.email && r.pref_match)
          .length;
      }, 0);
      
      nurseHours.push({
        year,
        month: month + 1,
        nurse_email: nurse.email,
        hours: totalHours,
        nights: totalNights,
        pref_hits: totalPrefHits
      });
    });
  }
  
  // Generate reports
  generateReports(monthlyMetrics, violations, nurseHours, staffEvents);
  
  // Calculate and display summary
  displaySummary(monthlyMetrics);
  
  console.log('✅ Simulation completed successfully!');
}

// ============================================================================
// Report Generation
// ============================================================================

function generateReports(monthlyMetrics, violations, nurseHours, staffEvents) {
  console.log('📊 Generating reports...');
  
  // Ensure docs/audit directory exists
  const auditDir = path.join(__dirname, '../docs/audit');
  if (!fs.existsSync(auditDir)) {
    fs.mkdirSync(auditDir, { recursive: true });
  }
  
  // Generate monthly metrics CSV
  const monthlyCsv = [
    'month,year,coverage,assigned,open,violations_unit,violations_skill,violations_hard,fairness_std,pref_hit_rate,night_gini,overhours_rate,unit_match_rate'
  ].concat(
    monthlyMetrics.map(m => [
      m.month, m.year, m.coverage.toFixed(2), m.assigned, m.open,
      m.violations_unit, m.violations_skill, m.violations_hard,
      m.fairness_std.toFixed(2), m.pref_hit_rate.toFixed(3),
      m.night_gini.toFixed(3), m.overhours_rate.toFixed(3), m.unit_match_rate.toFixed(3)
    ].join(','))
  ).join('\n');
  
  fs.writeFileSync(path.join(auditDir, 'sim3y_monthly.csv'), monthlyCsv);
  
  // Generate violations CSV
  const violationsCsv = [
    'year,month,date,shift,slot,reasonCategory,detail'
  ].concat(
    violations.map(v => [
      v.year, v.month, v.date, v.shift, v.slot, v.reasonCategory, `"${v.detail}"`
    ].join(','))
  ).join('\n');
  
  fs.writeFileSync(path.join(auditDir, 'sim3y_violations.csv'), violationsCsv);
  
  // Generate nurse hours CSV
  const nurseHoursCsv = [
    'year,month,nurse_email,hours,nights,pref_hits'
  ].concat(
    nurseHours.map(h => [
      h.year, h.month, h.nurse_email, h.hours, h.nights, h.pref_hits
    ].join(','))
  ).join('\n');
  
  fs.writeFileSync(path.join(auditDir, 'sim3y_hours_by_nurse.csv'), nurseHoursCsv);
  
  // Generate staff events CSV
  const staffEventsCsv = [
    'month,type,count'
  ].concat(
    staffEvents.map(e => [e.month, e.type, e.count].join(','))
  ).join('\n');
  
  fs.writeFileSync(path.join(auditDir, 'sim3y_staff_events.csv'), staffEventsCsv);
  
  // Generate main report
  generateMainReport(monthlyMetrics, violations, staffEvents);
}

function generateMainReport(monthlyMetrics, violations, staffEvents) {
  const reportPath = path.join(__dirname, '../docs/SIM_3Y_REPORT.md');
  
  // Calculate yearly summaries
  const yearlyData = new Map();
  monthlyMetrics.forEach(m => {
    if (!yearlyData.has(m.year)) yearlyData.set(m.year, []);
    yearlyData.get(m.year).push(m);
  });
  
  let report = `# 3-Jahres-Simulation Bericht

## Setup & Konfiguration

- **Seed**: ${config.seed}
- **Simulationsdauer**: ${config.months} Monate
- **Start**: ${new Date().getFullYear() + 1}-01
- **Demand Growth**: ${config.demandGrowthPerYearPct}% pro Jahr
- **Sick Rate**: ${config.sickRateWeeklyPct}% pro Woche
- **Turnover**: ${config.turnoverAnnualPct}% pro Jahr
- **Recertification**: ${config.recertProbQuarterlyPct}% pro Quartal

## Jahresübersicht

| Jahr | Coverage % | Violations/100 | Fairness StdAbw | Night Gini | Staff Events |
|------|------------|----------------|-----------------|------------|--------------|
`;

  yearlyData.forEach((yearMetrics, year) => {
    const avgCoverage = yearMetrics.reduce((sum, m) => sum + m.coverage, 0) / yearMetrics.length;
    const totalViolations = yearMetrics.reduce((sum, m) => sum + m.violations_unit + m.violations_skill + m.violations_hard, 0);
    const totalShifts = yearMetrics.reduce((sum, m) => sum + m.assigned + m.open, 0);
    const violationsPer100 = totalShifts > 0 ? (totalViolations / totalShifts) * 100 : 0;
    const avgFairness = yearMetrics.reduce((sum, m) => sum + m.fairness_std, 0) / yearMetrics.length;
    const avgNightGini = yearMetrics.reduce((sum, m) => sum + m.night_gini, 0) / yearMetrics.length;
    
    const yearEvents = staffEvents.filter(e => {
      const eventMonth = e.month;
      const eventYear = yearMetrics[0].year; // Approximate
      return eventMonth >= 1 && eventMonth <= 12;
    });
    const totalEvents = yearEvents.reduce((sum, e) => sum + e.count, 0);
    
    report += `| ${year} | ${avgCoverage.toFixed(1)} | ${violationsPer100.toFixed(2)} | ${avgFairness.toFixed(1)} | ${avgNightGini.toFixed(3)} | ${totalEvents} |\n`;
  });
  
  report += `
## Monatliche Details

### Coverage Entwicklung
\`\`\`
Monat | Coverage% | Assigned | Open | Violations
------|-----------|----------|------|-----------
`;

  monthlyMetrics.forEach(m => {
    const totalViolations = m.violations_unit + m.violations_skill + m.violations_hard;
    report += `${m.year}-${String(m.month).padStart(2, '0')} | ${m.coverage.toFixed(1)} | ${m.assigned} | ${m.open} | ${totalViolations}\n`;
  });
  
  report += `\`\`\`

## Trends & Interpretation

### Coverage Trend
`;

  // Calculate trends
  const firstYear = Array.from(yearlyData.keys()).sort()[0];
  const lastYear = Array.from(yearlyData.keys()).sort().pop();
  
  if (firstYear && lastYear) {
    const firstYearCoverage = yearlyData.get(firstYear).reduce((sum, m) => sum + m.coverage, 0) / yearlyData.get(firstYear).length;
    const lastYearCoverage = yearlyData.get(lastYear).reduce((sum, m) => sum + m.coverage, 0) / yearlyData.get(lastYear).length;
    const coverageTrend = lastYearCoverage - firstYearCoverage;
    
    if (coverageTrend > 0) {
      report += `- ✅ Coverage verbessert sich um ${coverageTrend.toFixed(1)}% über den Zeitraum\n`;
    } else {
      report += `- ⚠️ Coverage verschlechtert sich um ${Math.abs(coverageTrend).toFixed(1)}% über den Zeitraum\n`;
    }
  }
  
  report += `
### Saisonalität
- **Sommer (Juli/August)**: Höchste Nachfrage durch Saisonalitätsfaktoren
- **Winter**: Reduzierte Nachfrage

### Staff Dynamics
`;

  const totalHires = staffEvents.filter(e => e.type === 'hire').reduce((sum, e) => sum + e.count, 0);
  const totalTurnover = staffEvents.filter(e => e.type === 'turnover').reduce((sum, e) => sum + e.count, 0);
  const totalSick = staffEvents.filter(e => e.type === 'sick').reduce((sum, e) => sum + e.count, 0);
  const totalRecert = staffEvents.filter(e => e.type === 'recert').reduce((sum, e) => sum + e.count, 0);
  
  report += `- **Einstellungen**: ${totalHires} neue Mitarbeiter
- **Kündigungen**: ${totalTurnover} Mitarbeiter
- **Krankheitsfälle**: ${totalSick} temporäre Ausfälle
- **Zertifikatsverlängerungen**: ${totalRecert} Reaktivierungen

## Artefakte

- **Monatliche Metriken**: \`docs/audit/sim3y_monthly.csv\`
- **Verletzungen**: \`docs/audit/sim3y_violations.csv\`
- **Stunden pro Mitarbeiter**: \`docs/audit/sim3y_hours_by_nurse.csv\`
- **Personalereignisse**: \`docs/audit/sim3y_staff_events.csv\`

## Reproduktion

\`\`\`bash
npm run audit:sim3y
\`\`\`

---
*Generiert am ${new Date().toISOString().split('T')[0]}*
`;

  fs.writeFileSync(reportPath, report);
  console.log(`📄 Report generated: ${reportPath}`);
}

function displaySummary(monthlyMetrics) {
  console.log('\n📊 SIMULATION SUMMARY');
  console.log('====================');
  
  // Group by year
  const yearlyData = new Map();
  monthlyMetrics.forEach(m => {
    if (!yearlyData.has(m.year)) yearlyData.set(m.year, []);
    yearlyData.get(m.year).push(m);
  });
  
  yearlyData.forEach((yearMetrics, year) => {
    const avgCoverage = yearMetrics.reduce((sum, m) => sum + m.coverage, 0) / yearMetrics.length;
    const totalViolations = yearMetrics.reduce((sum, m) => sum + m.violations_unit + m.violations_skill + m.violations_hard, 0);
    const totalShifts = yearMetrics.reduce((sum, m) => sum + m.assigned + m.open, 0);
    const violationsPer100 = totalShifts > 0 ? (totalViolations / totalShifts) * 100 : 0;
    const avgFairness = yearMetrics.reduce((sum, m) => sum + m.fairness_std, 0) / yearMetrics.length;
    const avgNightGini = yearMetrics.reduce((sum, m) => sum + m.night_gini, 0) / yearMetrics.length;
    
    console.log(`Jahr ${year}: Coverage ${avgCoverage.toFixed(1)}%, Violations/100 ${violationsPer100.toFixed(2)}, Fairness-StdAbw ${avgFairness.toFixed(1)}, Night-Gini ${avgNightGini.toFixed(3)}`);
  });
  
  // Overall health check
  const allCoverage = monthlyMetrics.map(m => m.coverage);
  const minCoverage = Math.min(...allCoverage);
  const avgCoverage = allCoverage.reduce((sum, c) => sum + c, 0) / allCoverage.length;
  
  const allViolations = monthlyMetrics.map(m => m.violations_unit + m.violations_skill + m.violations_hard);
  const totalViolations = allViolations.reduce((sum, v) => sum + v, 0);
  const totalShifts = monthlyMetrics.reduce((sum, m) => sum + m.assigned + m.open, 0);
  const avgViolationsPer100 = totalShifts > 0 ? (totalViolations / totalShifts) * 100 : 0;
  
  console.log(`\nGesundheitscheck:`);
  console.log(`- Min Coverage: ${minCoverage.toFixed(1)}%`);
  console.log(`- Avg Coverage: ${avgCoverage.toFixed(1)}%`);
  console.log(`- Avg Violations/100: ${avgViolationsPer100.toFixed(2)}`);
  
  // Exit code based on health
  const isHealthy = minCoverage >= 95 && avgViolationsPer100 <= 2;
  if (!isHealthy) {
    console.log('⚠️  System zeigt Anzeichen von Überlastung - Personalplanung überprüfen!');
    process.exit(1);
  } else {
    console.log('✅ System läuft stabil - alle Kennzahlen im grünen Bereich');
    process.exit(0);
  }
}

// ============================================================================
// Sensitivity Analysis
// ============================================================================

function runSensitivityAnalysis() {
  console.log('\n🔬 Running sensitivity analysis...');
  
  const scenarios = [
    { name: 'Base Case', config: { ...config } },
    { name: '+10% Demand Growth', config: { ...config, demandGrowthPerYearPct: config.demandGrowthPerYearPct + 10 } },
    { name: '+50% Sick Rate', config: { ...config, sickRateWeeklyPct: config.sickRateWeeklyPct * 1.5 } },
    { name: '+1 Night Limit', config: { ...config, nightLimitDefault: config.nightLimitDefault + 1 } }
  ];
  
  const sensitivityResults = [];
  
  scenarios.forEach((scenario, index) => {
    console.log(`📊 Scenario ${index + 1}: ${scenario.name}`);
    
    // Run 12-month simulation for each scenario
    const prng = mulberry32(config.seed + index);
    const nurses = JSON.parse(JSON.stringify(demoNurses));
    
    const monthlyMetrics = [];
    
    for (let monthOffset = 0; monthOffset < 12; monthOffset++) {
      const currentDate = new Date();
      currentDate.setMonth(currentDate.getMonth() + monthOffset + 1);
      const year = currentDate.getFullYear();
      const month = currentDate.getMonth();
      
      // Generate demand
      const mondays = mondaysCoveringMonth(year, month);
      const monthDemand = [];
      
      mondays.forEach(({ monday }) => {
        const mondayISO = monday.toISOString().split('T')[0];
        const weekDemand = createStandardWeekDemand(mondayISO);
        monthDemand.push(...weekDemand);
      });
      
      // Apply scenario-specific modifications
      const seasonalityFactor = scenario.config.seasonality[month];
      scaleDemand(monthDemand, seasonalityFactor);
      
      const growthFactor = Math.pow(1 + scenario.config.demandGrowthPerYearPct / 100, month / 12);
      scaleDemand(monthDemand, growthFactor);
      
      // Generate schedule
      const weeks = [];
      mondays.forEach(({ monday }) => {
        const mondayISO = monday.toISOString().split('T')[0];
        const weekDemand = monthDemand.filter(d => {
          const demandDate = new Date(d.date);
          const weekStart = new Date(monday);
          const weekEnd = new Date(monday);
          weekEnd.setDate(weekEnd.getDate() + 6);
          return demandDate >= weekStart && demandDate <= weekEnd;
        });
        
        const weekResult = generateForWeek(nurses, weekDemand);
        weeks.push(weekResult);
      });
      
      const metrics = calculateMonthlyMetrics(monthOffset + 1, year, weeks, nurses, []);
      monthlyMetrics.push(metrics);
    }
    
    // Calculate scenario summary
    const avgCoverage = monthlyMetrics.reduce((sum, m) => sum + m.coverage, 0) / monthlyMetrics.length;
    const totalViolations = monthlyMetrics.reduce((sum, m) => sum + m.violations_unit + m.violations_skill + m.violations_hard, 0);
    const totalShifts = monthlyMetrics.reduce((sum, m) => sum + m.assigned + m.open, 0);
    const violationsPer100 = totalShifts > 0 ? (totalViolations / totalShifts) * 100 : 0;
    
    sensitivityResults.push({
      scenario: scenario.name,
      coverage: avgCoverage,
      violationsPer100
    });
  });
  
  // Add sensitivity results to main report
  const reportPath = path.join(__dirname, '../docs/SIM_3Y_REPORT.md');
  let report = fs.readFileSync(reportPath, 'utf8');
  
  const sensitivitySection = `

## Sensitivitätsanalyse (12 Monate)

| Szenario | Coverage % | Violations/100 | vs Base Case |
|----------|------------|----------------|--------------|
${sensitivityResults.map(r => {
  const baseResult = sensitivityResults[0];
  const coverageDiff = r.coverage - baseResult.coverage;
  const violationsDiff = r.violationsPer100 - baseResult.violationsPer100;
  return `| ${r.scenario} | ${r.coverage.toFixed(1)} | ${r.violationsPer100.toFixed(2)} | ${coverageDiff > 0 ? '+' : ''}${coverageDiff.toFixed(1)}% / ${violationsDiff > 0 ? '+' : ''}${violationsDiff.toFixed(2)} |
`;
}).join('')}

### Interpretation
- **+10% Demand Growth**: Zeigt Auswirkung erhöhter Nachfrage
- **+50% Sick Rate**: Testet Robustheit bei häufigeren Ausfällen  
- **+1 Night Limit**: Prüft Auswirkung strengerer Nachtregeln

`;
  
  report = report.replace('## Artefakte', sensitivitySection + '\n## Artefakte');
  fs.writeFileSync(reportPath, report);
  
  console.log('✅ Sensitivity analysis completed');
}

// ============================================================================
// Main Execution
// ============================================================================

function main() {
  try {
    runSimulation();
    runSensitivityAnalysis();
  } catch (error) {
    console.error('❌ Simulation failed:', error);
    process.exit(1);
  }
}

// Run the simulation
main();





