#!/usr/bin/env ts-node

/**
 * QA-Skript für ROTA-Edit-Funktionalität
 * Testet Remove, Swap, Undo/Redo
 */

import * as fs from 'fs';
import * as path from 'path';
import { Nurse, DemandRow, RotaRow, WeekResult } from '../src/engine/types';
import { 
  dryRunAssign, 
  commitAssign, 
  commitRemove, 
  dryRunSwap, 
  commitSwap, 
  undo, 
  redo, 
  AssignContext 
} from '../src/engine/assign';

interface QAResult {
  test: string;
  passed: boolean;
  message: string;
  details?: any;
}

class RotaEditQA {
  private results: QAResult[] = [];
  private nurses: Nurse[] = [];
  private demand: DemandRow[] = [];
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
    console.log('🧪 ROTA-Edit QA gestartet...');
    
    await this.setupTestData();
    await this.testRemove();
    await this.testSwap();
    await this.testUndoRedo();
    
    this.generateReport();
  }

  private async setupTestData(): Promise<void> {
    console.log('📋 Setup Testdaten...');
    
    // Load staff
    const staffPath = path.join(__dirname, '..', 'fixtures', 'staff.eldebna.json');
    if (fs.existsSync(staffPath)) {
      this.nurses = JSON.parse(fs.readFileSync(staffPath, 'utf8'));
    } else {
      // Fallback test data
      this.nurses = [
        {
          email: 'test1@eldebna',
          name: 'Test1',
          role: 'PFK',
          unit: 'Tour',
          qualifications: [],
          desired_weekly_hours: 40,
          max_weekly_hours: 40,
          min_rest_hours: 12,
          max_night_shifts_week: 3,
          max_consecutive_days: 7,
          preferred_shift_types: [],
          preferred_units: [],
          saturday_off: false,
          only_fd: false,
          active: true
        },
        {
          email: 'test2@eldebna',
          name: 'Test2',
          role: 'PHK',
          unit: 'Tour',
          qualifications: [],
          desired_weekly_hours: 35,
          max_weekly_hours: 35,
          min_rest_hours: 12,
          max_night_shifts_week: 3,
          max_consecutive_days: 7,
          preferred_shift_types: [],
          preferred_units: [],
          saturday_off: false,
          only_fd: false,
          active: true
        }
      ];
    }

    // Create test demand
    this.demand = [
      {
        date: '2024-01-15',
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
      },
      {
        date: '2024-01-16',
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
      }
    ];

    // Generate initial assignments
    this.rota = [];
    this.demand.forEach((demandRow, index) => {
      const nurse = this.nurses[index % this.nurses.length];
      const dryRun = dryRunAssign(nurse, demandRow, this.context);
      
      if (dryRun.ok) {
        commitAssign(nurse, demandRow, 1, this.context, this.rota);
      }
    });

    // Ensure we have at least 2 assignments for swap testing
    if (this.rota.length < 2 && this.demand.length >= 2) {
      const nurse2 = this.nurses[1 % this.nurses.length];
      const demand2 = this.demand[1];
      const dryRun2 = dryRunAssign(nurse2, demand2, this.context);
      
      if (dryRun2.ok) {
        commitAssign(nurse2, demand2, 1, this.context, this.rota);
      }
    }

    this.addResult('setup', true, `Setup erfolgreich: ${this.nurses.length} Nurses, ${this.demand.length} Demand, ${this.rota.length} Assignments`);
  }

  private async testRemove(): Promise<void> {
    console.log('🗑️ Teste Remove-Funktionalität...');
    
    if (this.rota.length === 0) {
      this.addResult('remove', false, 'Keine Assignments zum Testen');
      return;
    }

    const assignment = this.rota[0];
    const assignmentId = assignment.meta?.id;
    
    if (!assignmentId) {
      this.addResult('remove', false, 'Assignment hat keine ID');
      return;
    }

    const initialCount = this.rota.length;
    const result = commitRemove(assignmentId, this.context, this.rota);
    
    if (result.success && this.rota.length === initialCount - 1) {
      this.addResult('remove', true, 'Remove erfolgreich', { 
        removed: assignment.nurse_name,
        remaining: this.rota.length 
      });
    } else {
      this.addResult('remove', false, `Remove fehlgeschlagen: ${result.message}`);
    }
  }

  private async testSwap(): Promise<void> {
    console.log('⇆ Teste Swap-Funktionalität...');
    
    if (this.rota.length < 2) {
      this.addResult('swap', false, 'Nicht genug Assignments zum Tauschen');
      return;
    }

    const assignmentA = this.rota[0];
    const assignmentB = this.rota[1];
    const aId = assignmentA.meta?.id;
    const bId = assignmentB.meta?.id;
    
    if (!aId || !bId) {
      this.addResult('swap', false, 'Assignments haben keine IDs');
      return;
    }

    // Test dry run
    const dryRun = dryRunSwap(aId, bId, this.context, this.rota);
    
    if (dryRun.ok) {
      // Test actual swap
      const swapResult = commitSwap(aId, bId, this.context, this.rota);
      
      if (swapResult.success) {
        this.addResult('swap', true, 'Swap erfolgreich', {
          swapped: `${assignmentA.nurse_name} ↔ ${assignmentB.nurse_name}`
        });
      } else {
        this.addResult('swap', false, `Swap fehlgeschlagen: ${swapResult.message}`);
      }
    } else {
      this.addResult('swap', false, `Swap Dry-Run fehlgeschlagen: ${dryRun.reasons.map(r => r.reason).join(', ')}`);
    }
  }

  private async testUndoRedo(): Promise<void> {
    console.log('↶↷ Teste Undo/Redo-Funktionalität...');
    
    // Test undo
    const undoOp = undo();
    if (undoOp) {
      this.addResult('undo', true, 'Undo erfolgreich', { operation: undoOp.type });
    } else {
      this.addResult('undo', false, 'Keine Undo-Operationen verfügbar');
    }

    // Test redo
    const redoOp = redo();
    if (redoOp) {
      this.addResult('redo', true, 'Redo erfolgreich', { operation: redoOp.type });
    } else {
      this.addResult('redo', false, 'Keine Redo-Operationen verfügbar');
    }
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
    const reportPath = path.join(__dirname, '..', 'docs', 'QA_ROTA_EDIT.md');
    const report = this.generateMarkdownReport();
    fs.writeFileSync(reportPath, report);
    console.log(`\n📄 Bericht geschrieben: ${reportPath}`);

    if (!success) {
      process.exit(1);
    }
  }

  private generateMarkdownReport(): string {
    let md = `# ROTA-Edit QA Report - ${new Date().toLocaleDateString('de-DE')}\n\n`;
    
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
        md += `- **Details:** \`${JSON.stringify(result.details)}\`\n`;
      }
      md += `\n`;
    });
    
    return md;
  }
}

async function main() {
  const qa = new RotaEditQA();
  await qa.run();
}

if (require.main === module) {
  main().catch(console.error);
}
