#!/usr/bin/env ts-node

/**
 * Demand-Seed für Eldebna-Test
 * Generiert nächsten Monat gemäß Eldebna-Regeln
 */

import * as fs from 'fs';
import * as path from 'path';
import { DemandRow } from '../src/engine/types';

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

function getWeekday(date: string): number {
  return new Date(date + 'T12:00:00').getDay(); // 0 = Sunday, 6 = Saturday
}

function generateEldebnaDemand(): DemandRow[] {
  const dates = getNextMonthDates();
  const demand: DemandRow[] = [];

  dates.forEach(date => {
    const weekday = getWeekday(date);
    const isWeekend = weekday === 0 || weekday === 6; // Sunday or Saturday

    // PFK: Mo–Fr 2× Früh; Sa–So 1× Früh (unit "Tour")
    const pfkFrüh = isWeekend ? 1 : 2;
    for (let i = 0; i < pfkFrüh; i++) {
      demand.push({
        date,
        shift: 'Früh',
        start_time: '06:00',
        end_time: '14:00',
        needed: 1,
        required_skill: ['PFK'],
        preferred_skills: [],
        unit_name: 'Tour',
        priority: 'normal',
        break_minutes: 30,
        notes: ''
      });
    }

    // PHK: Mo–Fr 3× Früh + 2× Spät; Sa–So 2× Früh + 2× Spät (unit "Tour")
    const phkFrüh = isWeekend ? 2 : 3;
    const phkSpät = 2;
    
    for (let i = 0; i < phkFrüh; i++) {
      demand.push({
        date,
        shift: 'Früh',
        start_time: '06:00',
        end_time: '14:00',
        needed: 1,
        required_skill: ['PHK'],
        preferred_skills: [],
        unit_name: 'Tour',
        priority: 'normal',
        break_minutes: 30,
        notes: ''
      });
    }
    
    for (let i = 0; i < phkSpät; i++) {
      demand.push({
        date,
        shift: 'Spät',
        start_time: '14:00',
        end_time: '22:00',
        needed: 1,
        required_skill: ['PHK'],
        preferred_skills: [],
        unit_name: 'Tour',
        priority: 'normal',
        break_minutes: 30,
        notes: ''
      });
    }

    // HW: Mo–Fr 2× Früh (unit "Haushalt")
    if (!isWeekend) {
      for (let i = 0; i < 2; i++) {
        demand.push({
          date,
          shift: 'Früh',
          start_time: '06:00',
          end_time: '14:00',
          needed: 1,
          required_skill: ['HW'],
          preferred_skills: [],
          unit_name: 'Haushalt',
          priority: 'normal',
          break_minutes: 30,
          notes: ''
        });
      }
    }

    // PDL/stPDL/BrüK: Mo–Fr je 1× Büro-Früh 08–16 (unit "Office")
    if (!isWeekend) {
      // PDL
      demand.push({
        date,
        shift: 'Früh',
        start_time: '08:00',
        end_time: '16:00',
        needed: 1,
        required_skill: ['PDL'],
        preferred_skills: [],
        unit_name: 'Office',
        priority: 'normal',
        break_minutes: 30,
        notes: ''
      });

      // stPDL
      demand.push({
        date,
        shift: 'Früh',
        start_time: '08:00',
        end_time: '16:00',
        needed: 1,
        required_skill: ['stPDL'],
        preferred_skills: [],
        unit_name: 'Office',
        priority: 'normal',
        break_minutes: 30,
        notes: ''
      });

      // BrüK1
      demand.push({
        date,
        shift: 'Früh',
        start_time: '08:00',
        end_time: '16:00',
        needed: 1,
        required_skill: ['BrüK'],
        preferred_skills: [],
        unit_name: 'Office',
        priority: 'normal',
        break_minutes: 30,
        notes: ''
      });

      // BrüK2
      demand.push({
        date,
        shift: 'Früh',
        start_time: '08:00',
        end_time: '16:00',
        needed: 1,
        required_skill: ['BrüK'],
        preferred_skills: [],
        unit_name: 'Office',
        priority: 'normal',
        break_minutes: 30,
        notes: ''
      });
    }
  });

  return demand;
}

function generateDemandReport(demand: DemandRow[]): string {
  let md = `# Demand-Plan Eldebna - ${new Date().toLocaleDateString('de-DE')}\n\n`;
  
  // Group by date
  const byDate: Record<string, DemandRow[]> = {};
  demand.forEach(row => {
    if (!byDate[row.date]) byDate[row.date] = [];
    byDate[row.date].push(row);
  });

  // Count by role and shift
  const counts: Record<string, Record<string, number>> = {};
  demand.forEach(row => {
    const role = row.required_skill[0] || 'Unknown';
    if (!counts[role]) counts[role] = {};
    counts[role][row.shift] = (counts[role][row.shift] || 0) + 1;
  });

  md += `## Übersicht\n`;
  md += `- **Gesamt Schichten:** ${demand.length}\n`;
  md += `- **Tage:** ${Object.keys(byDate).length}\n\n`;

  md += `## Schichten nach Rolle\n`;
  Object.keys(counts).forEach(role => {
    md += `### ${role}\n`;
    Object.keys(counts[role]).forEach(shift => {
      md += `- **${shift}:** ${counts[role][shift]} Schichten\n`;
    });
    md += `\n`;
  });

  md += `## Tägliche Aufschlüsselung\n`;
  Object.keys(byDate).sort().forEach(date => {
    const dayDemand = byDate[date];
    const weekday = new Date(date + 'T12:00:00').toLocaleDateString('de-DE', { weekday: 'long' });
    
    md += `### ${date} (${weekday})\n`;
    
    const byShift: Record<string, DemandRow[]> = {};
    dayDemand.forEach(row => {
      if (!byShift[row.shift]) byShift[row.shift] = [];
      byShift[row.shift].push(row);
    });

    Object.keys(byShift).forEach(shift => {
      md += `- **${shift}:** ${byShift[shift].length} Schichten\n`;
      byShift[shift].forEach(row => {
        md += `  - ${row.required_skill.join(', ')} | ${row.unit_name} | ${row.start_time}-${row.end_time}\n`;
      });
    });
    md += `\n`;
  });

  return md;
}

function main() {
  console.log('🏥 Generiere Eldebna Demand-Plan...');
  
  const demand = generateEldebnaDemand();
  
  // Write demand data
  const demandPath = path.join(__dirname, '..', 'fixtures', 'demand.eldebna.json');
  fs.writeFileSync(demandPath, JSON.stringify(demand, null, 2));
  console.log(`✅ Demand-Plan geschrieben: ${demandPath}`);
  
  // Write report
  const reportPath = path.join(__dirname, '..', 'docs', 'DEMAND_ELDEBNA.md');
  const reportContent = generateDemandReport(demand);
  fs.writeFileSync(reportPath, reportContent);
  console.log(`✅ Demand-Bericht geschrieben: ${reportPath}`);
  
  console.log(`\n📊 Statistiken:`);
  console.log(`- Gesamt Schichten: ${demand.length}`);
  console.log(`- Tage: ${Object.keys(demand.reduce((acc, row) => ({ ...acc, [row.date]: true }), {})).length}`);
  
  // Count by role
  const roleCounts: Record<string, number> = {};
  demand.forEach(row => {
    const role = row.required_skill[0] || 'Unknown';
    roleCounts[role] = (roleCounts[role] || 0) + 1;
  });
  
  console.log(`- Schichten nach Rolle:`);
  Object.keys(roleCounts).forEach(role => {
    console.log(`  - ${role}: ${roleCounts[role]}`);
  });
}

if (require.main === module) {
  main();
}




