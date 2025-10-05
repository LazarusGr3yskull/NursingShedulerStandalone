#!/usr/bin/env ts-node

/**
 * Urlaubsgenerator für Eldebna-Test
 * Generiert 20% Urlaub mit Gruppen-Kappung
 */

import * as fs from 'fs';
import * as path from 'path';

interface LeavePlan {
  [email: string]: string[]; // ISO dates
}

interface LeaveReport {
  totalStaff: number;
  totalOnLeave: number;
  leaveRate: number;
  groupLimits: Record<string, number>;
  leaveByGroup: Record<string, string[]>;
  leaveByWeek: Record<string, number>;
  conflicts: string[];
}

const LEAVE_RATE = 0.20; // 20%
const MAX_GROUP_LEAVE = 1; // Max 1 person per group on leave simultaneously
const MIN_LEAVE_DAYS = 5;
const MAX_LEAVE_DAYS = 10;

const GROUPS = {
  'PFK': ['pfk1@eldebna', 'pfk2@eldebna', 'pfk3@eldebna'],
  'PHK': ['phk1@eldebna', 'phk2@eldebna', 'phk3@eldebna', 'phk4@eldebna', 'phk5@eldebna', 'phk6@eldebna', 'phk7@eldebna', 'phk8@eldebna'],
  'Office': ['pdl@eldebna', 'stpdl@eldebna', 'bruek1@eldebna', 'bruek2@eldebna'],
  'HW': ['hw1@eldebna', 'hw2@eldebna']
};

function getNextMonthDates(): string[] {
  const now = new Date();
  const nextMonth = new Date(now.getFullYear(), now.getMonth() + 1, 1);
  const lastDay = new Date(nextMonth.getFullYear(), nextMonth.getMonth() + 1, 0);
  
  const dates: string[] = [];
  for (let d = new Date(nextMonth); d <= lastDay; d.setDate(d.getDate() + 1)) {
    dates.push(d.toISOString().split('T')[0]);
  }
  return dates;
}

function getWeekNumber(date: string): number {
  const d = new Date(date + 'T12:00:00');
  const start = new Date(d.getFullYear(), 0, 1);
  const days = Math.floor((d.getTime() - start.getTime()) / (24 * 60 * 60 * 1000));
  return Math.ceil((days + start.getDay() + 1) / 7);
}

function generateLeavePlan(): { plan: LeavePlan; report: LeaveReport } {
  const allStaff = Object.values(GROUPS).flat();
  const monthDates = getNextMonthDates();
  const plan: LeavePlan = {};
  const report: LeaveReport = {
    totalStaff: allStaff.length,
    totalOnLeave: 0,
    leaveRate: 0,
    groupLimits: {},
    leaveByGroup: {},
    leaveByWeek: {},
    conflicts: []
  };

  // Initialize
  allStaff.forEach(email => {
    plan[email] = [];
  });

  Object.keys(GROUPS).forEach(group => {
    report.leaveByGroup[group] = [];
    report.groupLimits[group] = 0;
  });

  // Generate leave blocks
  const staffToLeave = Math.floor(allStaff.length * LEAVE_RATE);
  const shuffledStaff = [...allStaff].sort(() => Math.random() - 0.5);
  
  let assignedLeave = 0;
  let attempts = 0;
  const maxAttempts = 1000;

  while (assignedLeave < staffToLeave && attempts < maxAttempts) {
    attempts++;
    
    // Find staff member who hasn't been assigned leave yet
    const candidate = shuffledStaff.find(email => plan[email].length === 0);
    if (!candidate) break;

    // Find their group
    const group = Object.keys(GROUPS).find(g => GROUPS[g].includes(candidate));
    if (!group) continue;

    // Check group limit
    if (report.groupLimits[group] >= MAX_GROUP_LEAVE) {
      continue;
    }

    // Generate leave block
    const leaveDays = MIN_LEAVE_DAYS + Math.floor(Math.random() * (MAX_LEAVE_DAYS - MIN_LEAVE_DAYS + 1));
    const startIndex = Math.floor(Math.random() * (monthDates.length - leaveDays + 1));
    const leaveDates = monthDates.slice(startIndex, startIndex + leaveDays);

    // Check for conflicts
    const hasConflict = leaveDates.some(date => {
      const week = getWeekNumber(date);
      return (report.leaveByWeek[week] || 0) >= 3; // Max 3 people per week
    });

    if (hasConflict) {
      continue;
    }

    // Assign leave
    plan[candidate] = leaveDates;
    report.leaveByGroup[group].push(candidate);
    report.groupLimits[group]++;
    report.totalOnLeave++;
    
    // Update week counts
    leaveDates.forEach(date => {
      const week = getWeekNumber(date);
      report.leaveByWeek[week] = (report.leaveByWeek[week] || 0) + 1;
    });

    assignedLeave++;
  }

  report.leaveRate = report.totalOnLeave / report.totalStaff;

  return { plan, report };
}

function generateLeaveReport(report: LeaveReport): string {
  let md = `# Urlaubsplan - ${new Date().toLocaleDateString('de-DE')}\n\n`;
  
  md += `## Übersicht\n`;
  md += `- **Gesamt Personal:** ${report.totalStaff}\n`;
  md += `- **Im Urlaub:** ${report.totalOnLeave}\n`;
  md += `- **Urlaubsrate:** ${(report.leaveRate * 100).toFixed(1)}%\n\n`;
  
  md += `## Gruppen-Limits\n`;
  Object.keys(report.leaveByGroup).forEach(group => {
    const count = report.leaveByGroup[group].length;
    const limit = report.groupLimits[group];
    md += `- **${group}:** ${count}/${limit} (${count > 0 ? '✅' : '❌'})\n`;
  });
  
  md += `\n## Wöchentliche Verteilung\n`;
  Object.keys(report.leaveByWeek).forEach(week => {
    const count = report.leaveByWeek[week];
    md += `- **KW ${week}:** ${count} Personen\n`;
  });
  
  if (report.conflicts.length > 0) {
    md += `\n## Konflikte\n`;
    report.conflicts.forEach(conflict => {
      md += `- ${conflict}\n`;
    });
  }
  
  return md;
}

function main() {
  console.log('🌴 Generiere Urlaubsplan für Eldebna...');
  
  const { plan, report } = generateLeavePlan();
  
  // Write leave plan
  const leavePath = path.join(__dirname, '..', 'fixtures', 'leave.nextMonth.json');
  fs.writeFileSync(leavePath, JSON.stringify(plan, null, 2));
  console.log(`✅ Urlaubsplan geschrieben: ${leavePath}`);
  
  // Write report
  const reportPath = path.join(__dirname, '..', 'docs', 'LEAVE_PLAN.md');
  const reportContent = generateLeaveReport(report);
  fs.writeFileSync(reportPath, reportContent);
  console.log(`✅ Urlaubsbericht geschrieben: ${reportPath}`);
  
  console.log(`\n📊 Statistiken:`);
  console.log(`- Personal im Urlaub: ${report.totalOnLeave}/${report.totalStaff} (${(report.leaveRate * 100).toFixed(1)}%)`);
  console.log(`- Gruppen-Limits eingehalten: ${Object.values(report.groupLimits).every(limit => limit <= MAX_GROUP_LEAVE) ? '✅' : '❌'}`);
  console.log(`- Wöchentliche Verteilung: ${Object.values(report.leaveByWeek).every(count => count <= 3) ? '✅' : '❌'}`);
}

if (require.main === module) {
  main();
}




