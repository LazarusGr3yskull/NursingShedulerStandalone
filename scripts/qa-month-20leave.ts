#!/usr/bin/env ts-node

/**
 * QA-Skript für 20%-Urlaub-Monatssimulation
 * Testet Invarianten, Coverage, Fairness
 */

import * as fs from 'fs';
import * as path from 'path';
import { Nurse, DemandRow, RotaRow, WeekResult } from '../src/engine/types';
import { 
  dryRunAssign, 
  commitAssign, 
  AssignContext 
} from '../src/engine/assign';

interface QAResult {
  test: string;
  passed: boolean;
  message: string;
  details?: any;
}

interface CoverageStats {
  totalNeeded: number;
  totalAssigned: number;
  coverage: number;
  byDay: Record<string, { needed: number; assigned: number; coverage: number }>;
  byShift: Record<string, { needed: number; assigned: number; coverage: number }>;
}

interface FairnessStats {
  hoursByNurse: Record<string, number>;
  meanHours: number;
  stdDev: number;
  rmse: number;
}

interface LeaveStats {
  totalStaff: number;
  onLeave: number;
  leaveRate: number;
  groupViolations: string[];
  leaveViolations: string[];
}

class Month20LeaveQA {
  private results: QAResult[] = [];
  private nurses: Nurse[] = [];
  private demand: DemandRow[] = [];
  private leavePlan: Record<string, string[]> = {};
  private rota: RotaRow[] = [];
  private context: AssignContext = {
    assignedHours: {},
    assignedByDay: {},
    lastShiftByEmail: {},
    nightCount: {},
    workDays: {},
    lateCount: {}
  };

  async run(): Promise<void> {
    console.log('🌴 20%-Urlaub-Monatssimulation QA gestartet...');
    
    await this.loadTestData();
    await this.generateMonth();
    await this.testInvariants();
    await this.testCoverage();
    await this.testFairness();
    await this.testLeaveCompliance();
    
    this.generateReport();
  }

  private async loadTestData(): Promise<void> {
    console.log('📋 Lade Testdaten...');
    
    // Load staff
    const staffPath = path.join(__dirname, '..', 'fixtures', 'staff.eldebna.json');
    if (fs.existsSync(staffPath)) {
      this.nurses = JSON.parse(fs.readFileSync(staffPath, 'utf8'));
    } else {
      throw new Error('Staff-Daten nicht gefunden. Führe zuerst npm run seed:eldebna aus.');
    }

    // Load demand
    const demandPath = path.join(__dirname, '..', 'fixtures', 'demand.eldebna.json');
    if (fs.existsSync(demandPath)) {
      this.demand = JSON.parse(fs.readFileSync(demandPath, 'utf8'));
    } else {
      throw new Error('Demand-Daten nicht gefunden. Führe zuerst npm run seed:eldebna aus.');
    }

    // Load leave plan
    const leavePath = path.join(__dirname, '..', 'fixtures', 'leave.nextMonth.json');
    if (fs.existsSync(leavePath)) {
      this.leavePlan = JSON.parse(fs.readFileSync(leavePath, 'utf8'));
    } else {
      throw new Error('Urlaubsplan nicht gefunden. Führe zuerst npm run seed:eldebna aus.');
    }

    this.addResult('data_load', true, `Daten geladen: ${this.nurses.length} Nurses, ${this.demand.length} Demand, ${Object.keys(this.leavePlan).length} im Urlaub`);
  }

  private async generateMonth(): Promise<void> {
    console.log('📅 Generiere Monatssimulation...');
    
    this.rota = [];
    this.context = {
      assignedHours: {},
      assignedByDay: {},
      lastShiftByEmail: {},
      nightCount: {},
      workDays: {},
      lateCount: {}
    };

    // Group demand by week
    const demandByWeek: Record<string, DemandRow[]> = {};
    this.demand.forEach(demand => {
      const weekStart = this.getWeekStart(demand.date);
      if (!demandByWeek[weekStart]) demandByWeek[weekStart] = [];
      demandByWeek[weekStart].push(demand);
    });

    // Generate for each week
    Object.keys(demandByWeek).forEach(weekStart => {
      const weekDemand = demandByWeek[weekStart];
      this.generateWeek(weekDemand);
    });

    this.addResult('month_generation', true, `Monat generiert: ${this.rota.length} Assignments`);
  }

  private getWeekStart(date: string): string {
    const d = new Date(date + 'T12:00:00');
    const day = d.getDay();
    const diff = d.getDate() - day + (day === 0 ? -6 : 1); // Monday
    const monday = new Date(d.setDate(diff));
    return monday.toISOString().split('T')[0];
  }

  private generateWeek(weekDemand: DemandRow[]): void {
    weekDemand.forEach(demand => {
      // Check if anyone is on leave this day
      const availableNurses = this.nurses.filter(nurse => {
        const leaveDays = this.leavePlan[nurse.email] || [];
        return !leaveDays.includes(demand.date);
      });

      if (availableNurses.length === 0) {
        return; // No one available
      }

      // Try to assign
      for (let slot = 1; slot <= demand.needed; slot++) {
        let assigned = false;
        
        for (const nurse of availableNurses) {
          const dryRun = dryRunAssign(nurse, demand, this.context);
          
          if (dryRun.ok) {
            commitAssign(nurse, demand, slot, this.context, this.rota);
            assigned = true;
            break;
          }
        }
        
        if (!assigned) {
          // No one can be assigned to this slot
          break;
        }
      }
    });
  }

  private async testInvariants(): Promise<void> {
    console.log('🔒 Teste Invarianten...');
    
    const violations: string[] = [];

    // Test: No double assignments per day
    const dailyAssignments: Record<string, Record<string, boolean>> = {};
    this.rota.forEach(row => {
      if (!dailyAssignments[row.date]) dailyAssignments[row.date] = {};
      if (dailyAssignments[row.date][row.nurse_email]) {
        violations.push(`Doppelte Zuweisung: ${row.nurse_name} am ${row.date}`);
      }
      dailyAssignments[row.date][row.nurse_email] = true;
    });

    // Test: Rest time compliance
    const lastShifts: Record<string, { date: string; shift: string; endTime: string }> = {};
    this.rota.forEach(row => {
      const lastShift = lastShifts[row.nurse_email];
      if (lastShift) {
        const lastEnd = new Date(`${lastShift.date}T${lastShift.endTime}`);
        const currentStart = new Date(`${row.date}T${row.shift === 'Früh' ? '06:00' : row.shift === 'Spät' ? '14:00' : '22:00'}`);
        const hoursBetween = (currentStart.getTime() - lastEnd.getTime()) / (1000 * 60 * 60);
        
        if (hoursBetween < 12) {
          violations.push(`Ruhezeit verletzt: ${row.nurse_name} (${hoursBetween.toFixed(1)}h)`);
        }
      }
      
      lastShifts[row.nurse_email] = {
        date: row.date,
        shift: row.shift,
        endTime: row.shift === 'Früh' ? '14:00' : row.shift === 'Spät' ? '22:00' : '08:00+1'
      };
    });

    // Test: Weekly hours limits
    Object.keys(this.context.assignedHours).forEach(email => {
      const nurse = this.nurses.find(n => n.email === email);
      if (nurse && nurse.max_weekly_hours) {
        const hours = this.context.assignedHours[email];
        if (hours > nurse.max_weekly_hours) {
          violations.push(`Wochenstunden überschritten: ${nurse.name} (${hours}h > ${nurse.max_weekly_hours}h)`);
        }
      }
    });

    if (violations.length === 0) {
      this.addResult('invariants', true, 'Alle Invarianten eingehalten');
    } else {
      this.addResult('invariants', false, `${violations.length} Regelverstöße`, violations);
    }
  }

  private async testCoverage(): Promise<void> {
    console.log('📊 Teste Coverage...');
    
    const stats = this.calculateCoverageStats();
    
    if (stats.coverage >= 90) {
      this.addResult('coverage', true, `Coverage: ${stats.coverage.toFixed(1)}%`, stats);
    } else {
      this.addResult('coverage', false, `Coverage zu niedrig: ${stats.coverage.toFixed(1)}%`, stats);
    }
  }

  private calculateCoverageStats(): CoverageStats {
    const byDay: Record<string, { needed: number; assigned: number; coverage: number }> = {};
    const byShift: Record<string, { needed: number; assigned: number; coverage: number }> = {};
    
    // Count needed
    this.demand.forEach(demand => {
      if (!byDay[demand.date]) {
        byDay[demand.date] = { needed: 0, assigned: 0, coverage: 0 };
      }
      byDay[demand.date].needed += demand.needed;
      
      if (!byShift[demand.shift]) {
        byShift[demand.shift] = { needed: 0, assigned: 0, coverage: 0 };
      }
      byShift[demand.shift].needed += demand.needed;
    });
    
    // Count assigned
    this.rota.forEach(row => {
      if (byDay[row.date]) {
        byDay[row.date].assigned += 1;
      }
      if (byShift[row.shift]) {
        byShift[row.shift].assigned += 1;
      }
    });
    
    // Calculate coverage
    Object.keys(byDay).forEach(date => {
      const day = byDay[date];
      day.coverage = day.needed > 0 ? (day.assigned / day.needed) * 100 : 100;
    });
    
    Object.keys(byShift).forEach(shift => {
      const s = byShift[shift];
      s.coverage = s.needed > 0 ? (s.assigned / s.needed) * 100 : 100;
    });
    
    const totalNeeded = this.demand.reduce((sum, d) => sum + d.needed, 0);
    const totalAssigned = this.rota.length;
    const coverage = totalNeeded > 0 ? (totalAssigned / totalNeeded) * 100 : 100;
    
    return {
      totalNeeded,
      totalAssigned,
      coverage,
      byDay,
      byShift
    };
  }

  private async testFairness(): Promise<void> {
    console.log('⚖️ Teste Fairness...');
    
    const stats = this.calculateFairnessStats();
    
    if (stats.stdDev <= 5) {
      this.addResult('fairness', true, `Fairness OK: StdDev ${stats.stdDev.toFixed(1)}h`, stats);
    } else {
      this.addResult('fairness', false, `Fairness problematisch: StdDev ${stats.stdDev.toFixed(1)}h`, stats);
    }
  }

  private calculateFairnessStats(): FairnessStats {
    const hoursByNurse: Record<string, number> = {};
    
    this.rota.forEach(row => {
      hoursByNurse[row.nurse_email] = (hoursByNurse[row.nurse_email] || 0) + row.hours;
    });
    
    const hours = Object.values(hoursByNurse);
    const meanHours = hours.reduce((sum, h) => sum + h, 0) / hours.length;
    
    const variance = hours.reduce((sum, h) => sum + Math.pow(h - meanHours, 2), 0) / hours.length;
    const stdDev = Math.sqrt(variance);
    
    const rmse = Math.sqrt(hours.reduce((sum, h) => sum + Math.pow(h - meanHours, 2), 0) / hours.length);
    
    return {
      hoursByNurse,
      meanHours,
      stdDev,
      rmse
    };
  }

  private async testLeaveCompliance(): Promise<void> {
    console.log('🌴 Teste Urlaub-Compliance...');
    
    const stats = this.calculateLeaveStats();
    
    if (stats.groupViolations.length === 0 && stats.leaveViolations.length === 0) {
      this.addResult('leave_compliance', true, `Urlaub-Compliance OK: ${stats.leaveRate.toFixed(1)}%`, stats);
    } else {
      this.addResult('leave_compliance', false, `Urlaub-Compliance verletzt`, stats);
    }
  }

  private calculateLeaveStats(): LeaveStats {
    const totalStaff = this.nurses.length;
    const onLeave = Object.keys(this.leavePlan).length;
    const leaveRate = (onLeave / totalStaff) * 100;
    
    const groupViolations: string[] = [];
    const leaveViolations: string[] = [];
    
    // Check group limits (simplified)
    const groups = {
      'PFK': ['pfk1@eldebna', 'pfk2@eldebna', 'pfk3@eldebna'],
      'PHK': ['phk1@eldebna', 'phk2@eldebna', 'phk3@eldebna', 'phk4@eldebna', 'phk5@eldebna', 'phk6@eldebna', 'phk7@eldebna', 'phk8@eldebna'],
      'Office': ['pdl@eldebna', 'stpdl@eldebna', 'bruek1@eldebna', 'bruek2@eldebna'],
      'HW': ['hw1@eldebna', 'hw2@eldebna']
    };
    
    Object.keys(groups).forEach(group => {
      const groupOnLeave = groups[group].filter(email => this.leavePlan[email]).length;
      if (groupOnLeave > 1) {
        groupViolations.push(`${group}: ${groupOnLeave} im Urlaub (Max: 1)`);
      }
    });
    
    // Check if anyone on leave is assigned
    this.rota.forEach(row => {
      const leaveDays = this.leavePlan[row.nurse_email] || [];
      if (leaveDays.includes(row.date)) {
        leaveViolations.push(`${row.nurse_name} arbeitet am ${row.date} (im Urlaub)`);
      }
    });
    
    return {
      totalStaff,
      onLeave,
      leaveRate,
      groupViolations,
      leaveViolations
    };
  }

  private addResult(test: string, passed: boolean, message: string, details?: any): void {
    this.results.push({ test, passed, message, details });
    console.log(`${passed ? '✅' : '❌'} ${test}: ${message}`);
  }

  private generateReport(): void {
    const passed = this.results.filter(r => r.passed).length;
    const total = this.results.length;
    const success = passed === total;

    console.log(`\n📊 QA-Ergebnis: ${passed}/${total} Tests bestanden`);
    
    if (!success) {
      console.log('\n❌ Fehlgeschlagene Tests:');
      this.results.filter(r => !r.passed).forEach(r => {
        console.log(`  - ${r.test}: ${r.message}`);
      });
    }

    // Write report
    const reportPath = path.join(__dirname, '..', 'docs', 'MONTH20_REPORT.md');
    const report = this.generateMarkdownReport();
    fs.writeFileSync(reportPath, report);
    console.log(`\n📄 Bericht geschrieben: ${reportPath}`);

    if (!success) {
      process.exit(1);
    }
  }

  private generateMarkdownReport(): string {
    let md = `# 20%-Urlaub-Monatssimulation QA Report - ${new Date().toLocaleDateString('de-DE')}\n\n`;
    
    const passed = this.results.filter(r => r.passed).length;
    const total = this.results.length;
    
    md += `## Übersicht\n`;
    md += `- **Tests bestanden:** ${passed}/${total}\n`;
    md += `- **Erfolgsrate:** ${((passed / total) * 100).toFixed(1)}%\n`;
    md += `- **Status:** ${passed === total ? '✅ ALLE BESTANDEN' : '❌ FEHLER'}\n\n`;
    
    md += `## Test-Ergebnisse\n\n`;
    
    this.results.forEach(result => {
      md += `### ${result.test}\n`;
      md += `- **Status:** ${result.passed ? '✅ BESTANDEN' : '❌ FEHLGESCHLAGEN'}\n`;
      md += `- **Nachricht:** ${result.message}\n`;
      if (result.details) {
        md += `- **Details:** \`${JSON.stringify(result.details, null, 2)}\`\n`;
      }
      md += `\n`;
    });
    
    return md;
  }
}

async function main() {
  const qa = new Month20LeaveQA();
  await qa.run();
}

if (require.main === module) {
  main().catch(console.error);
}




