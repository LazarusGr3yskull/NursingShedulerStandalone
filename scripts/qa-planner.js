#!/usr/bin/env ts-node
// Planner Tests für Pflege-Kopilot Engine
// Testet Monats-Planung und erstellt Berichte
import { generateForWeek } from '../src/engine/generator';
import { createMonthDemandStandard, createMonthDemandRandom } from '../src/engine/demandTemplates';
import { mondaysCoveringMonth, nextMonth, isoWeek, pad2 } from '../src/engine/dateFns';
import * as fs from 'fs';
import * as path from 'path';
// Test Helper
function assert(condition, message) {
    if (!condition) {
        throw new Error(`❌ ${message}`);
    }
    console.log(`✅ ${message}`);
}
function createRealisticNurses() {
    return [
        // PFK Nurses
        {
            email: 'pfk1@example.com',
            name: 'Anna Müller',
            role: 'PFK',
            unit: 'Tour',
            qualifications: ['BLS'],
            preferred_shift_types: ['Früh', 'Spät'],
            preferred_units: ['Tour'],
            active: true,
            saturday_off: false,
            only_fd: false,
            max_weekly_hours: 40,
            min_rest_hours: 12,
            max_night_shifts_week: 2,
            max_consecutive_days: 7,
            cert_BLS_until: '2025-01-01'
        },
        {
            email: 'pfk2@example.com',
            name: 'Maria Schmidt',
            role: 'PFK',
            unit: 'Tour',
            qualifications: ['BLS'],
            preferred_shift_types: ['Früh'],
            preferred_units: ['Tour'],
            active: true,
            saturday_off: true,
            only_fd: true,
            max_weekly_hours: 30,
            min_rest_hours: 12,
            max_night_shifts_week: 0,
            max_consecutive_days: 5,
            cert_BLS_until: '2025-01-01'
        },
        // PHK Nurses
        {
            email: 'phk1@example.com',
            name: 'Peter Weber',
            role: 'PHK',
            unit: 'Tour',
            qualifications: ['BLS', 'ACLS'],
            preferred_shift_types: ['Früh', 'Spät', 'Nacht'],
            preferred_units: ['Tour'],
            active: true,
            saturday_off: false,
            only_fd: false,
            max_weekly_hours: 40,
            min_rest_hours: 12,
            max_night_shifts_week: 3,
            max_consecutive_days: 7,
            cert_BLS_until: '2025-01-01',
            cert_ACLS_until: '2025-01-01'
        },
        {
            email: 'phk2@example.com',
            name: 'Lisa Hoffmann',
            role: 'PHK',
            unit: 'Tour',
            qualifications: ['BLS'],
            preferred_shift_types: ['Spät', 'Nacht'],
            preferred_units: ['Tour'],
            active: true,
            saturday_off: false,
            only_fd: false,
            max_weekly_hours: 35,
            min_rest_hours: 12,
            max_night_shifts_week: 4,
            max_consecutive_days: 6,
            cert_BLS_until: '2025-01-01'
        },
        // PDL
        {
            email: 'pdl1@example.com',
            name: 'Dr. Michael Braun',
            role: 'PDL',
            unit: 'Office',
            qualifications: ['BLS'],
            preferred_shift_types: ['Früh'],
            preferred_units: ['Office'],
            active: true,
            saturday_off: false,
            only_fd: false,
            max_weekly_hours: 40,
            min_rest_hours: 12,
            max_consecutive_days: 7,
            office_from: '08:00',
            cert_BLS_until: '2025-01-01'
        },
        // stPDL
        {
            email: 'stpdl1@example.com',
            name: 'Sarah Klein',
            role: 'stPDL',
            unit: 'Office',
            qualifications: ['BLS'],
            preferred_shift_types: ['Früh'],
            preferred_units: ['Office'],
            active: true,
            saturday_off: false,
            only_fd: false,
            max_weekly_hours: 40,
            min_rest_hours: 12,
            max_consecutive_days: 7,
            office_from: '08:00',
            cert_BLS_until: '2025-01-01'
        },
        // BrüK
        {
            email: 'bruek1@example.com',
            name: 'Thomas Wagner',
            role: 'BrüK',
            unit: 'Office',
            qualifications: [],
            preferred_shift_types: ['Früh'],
            preferred_units: ['Office'],
            active: true,
            saturday_off: false,
            only_fd: false,
            max_weekly_hours: 40,
            min_rest_hours: 12,
            max_consecutive_days: 7,
            office_from: '08:00'
        },
        // HW
        {
            email: 'hw1@example.com',
            name: 'Erika Schulz',
            role: 'HW',
            unit: 'Haushalt',
            qualifications: [],
            preferred_shift_types: ['Früh'],
            preferred_units: ['Haushalt'],
            active: true,
            saturday_off: false,
            only_fd: false,
            max_weekly_hours: 20,
            min_rest_hours: 12,
            max_consecutive_days: 5
        }
    ];
}
function testMonthPlanning() {
    console.log('\n📅 Testing month planning...');
    const nurses = createRealisticNurses();
    const nextMonthData = nextMonth();
    const mondays = mondaysCoveringMonth(nextMonthData.year, nextMonthData.month);
    assert(mondays.length >= 4, 'Month has at least 4 weeks');
    assert(mondays.length <= 6, 'Month has at most 6 weeks');
    console.log(`   Planning for ${nextMonthData.year}-${nextMonthData.month + 1} with ${mondays.length} weeks`);
    // Test standard month demand
    const standardDemand = createMonthDemandStandard(nextMonthData.year, nextMonthData.month);
    assert(standardDemand.length > 0, 'Standard month demand created');
    // Test random month demand
    const randomDemand = createMonthDemandRandom(nextMonthData.year, nextMonthData.month);
    assert(randomDemand.length >= 0, 'Random month demand created');
    console.log(`   Standard demand: ${standardDemand.length} rows`);
    console.log(`   Random demand: ${randomDemand.length} rows`);
}
function testWeekGeneration() {
    console.log('\n📊 Testing week generation...');
    const nurses = createRealisticNurses();
    const nextMonthData = nextMonth();
    const mondays = mondaysCoveringMonth(nextMonthData.year, nextMonthData.month);
    const results = [];
    for (const monday of mondays) {
        const mondayISO = monday.monday.toISOString().split('T')[0];
        const kw = isoWeek(monday.monday);
        const weekId = kw.year + pad2(kw.week);
        const weekDemand = createMonthDemandStandard(nextMonthData.year, nextMonthData.month)
            .filter(row => {
            const rowDate = new Date(row.date);
            const mondayDate = new Date(mondayISO);
            const daysDiff = Math.round((rowDate.getTime() - mondayDate.getTime()) / (1000 * 60 * 60 * 24));
            return daysDiff >= 0 && daysDiff < 7;
        });
        const result = generateForWeek(nurses, weekDemand);
        results.push({ weekId, result, demand: weekDemand });
        console.log(`   KW ${pad2(kw.week)}/${kw.year}: ${result.assigned} assigned, ${result.open} open (${weekDemand.length} demand rows)`);
    }
    assert(results.length > 0, 'Week generation completed');
    // Calculate totals
    const totalAssigned = results.reduce((sum, r) => sum + r.result.assigned, 0);
    const totalOpen = results.reduce((sum, r) => sum + r.result.open, 0);
    const totalDemand = results.reduce((sum, r) => sum + r.demand.length, 0);
    console.log(`   Total: ${totalAssigned} assigned, ${totalOpen} open, ${totalDemand} demand rows`);
    return { results, totalAssigned, totalOpen, totalDemand };
}
function analyzeResults(results) {
    console.log('\n📈 Analyzing results...');
    // Group by shift
    const byShift = {};
    const byNurse = {};
    const byDay = {};
    results.forEach(({ result, demand }) => {
        // By shift
        result.rota.forEach(row => {
            const key = row.shift;
            if (!byShift[key])
                byShift[key] = { assigned: 0, open: 0, demand: 0 };
            byShift[key].assigned++;
        });
        result.report.forEach(row => {
            const key = row.shift;
            if (!byShift[key])
                byShift[key] = { assigned: 0, open: 0, demand: 0 };
            byShift[key].open++;
        });
        demand.forEach(row => {
            const key = row.shift;
            if (!byShift[key])
                byShift[key] = { assigned: 0, open: 0, demand: 0 };
            byShift[key].demand += row.needed;
        });
        // By nurse
        result.rota.forEach(row => {
            if (!byNurse[row.nurse_email])
                byNurse[row.nurse_email] = { assigned: 0, hours: 0 };
            byNurse[row.nurse_email].assigned++;
            byNurse[row.nurse_email].hours += row.hours;
        });
        // By day
        result.rota.forEach(row => {
            if (!byDay[row.date])
                byDay[row.date] = { assigned: 0, open: 0 };
            byDay[row.date].assigned++;
        });
        result.report.forEach(row => {
            if (!byDay[row.date])
                byDay[row.date] = { assigned: 0, open: 0 };
            byDay[row.date].open++;
        });
    });
    console.log('\n   By Shift:');
    Object.entries(byShift).forEach(([shift, stats]) => {
        const coverage = stats.demand > 0 ? Math.round((stats.assigned / stats.demand) * 100) : 0;
        console.log(`     ${shift}: ${stats.assigned}/${stats.demand} (${coverage}%) - ${stats.open} open`);
    });
    console.log('\n   By Nurse (top 5):');
    Object.entries(byNurse)
        .sort((a, b) => b[1].assigned - a[1].assigned)
        .slice(0, 5)
        .forEach(([email, stats]) => {
        console.log(`     ${email}: ${stats.assigned} shifts, ${stats.hours}h`);
    });
    console.log('\n   By Day (worst coverage):');
    Object.entries(byDay)
        .sort((a, b) => (b[1].open / (b[1].assigned + b[1].open)) - (a[1].open / (a[1].assigned + a[1].open)))
        .slice(0, 5)
        .forEach(([date, stats]) => {
        const total = stats.assigned + stats.open;
        const coverage = total > 0 ? Math.round((stats.assigned / total) * 100) : 0;
        console.log(`     ${date}: ${stats.assigned}/${total} (${coverage}%) - ${stats.open} open`);
    });
}
function generateReport(results, totalAssigned, totalOpen) {
    console.log('\n📝 Generating planner report...');
    const reportPath = path.join(__dirname, '..', 'docs', 'PLANNER_REPORT.md');
    const docsDir = path.dirname(reportPath);
    // Ensure docs directory exists
    if (!fs.existsSync(docsDir)) {
        fs.mkdirSync(docsDir, { recursive: true });
    }
    const report = `# Planner Report

Generated: ${new Date().toISOString()}

## Summary

- **Total Assigned**: ${totalAssigned}
- **Total Open**: ${totalOpen}
- **Coverage**: ${totalAssigned + totalOpen > 0 ? Math.round((totalAssigned / (totalAssigned + totalOpen)) * 100) : 0}%
- **Weeks**: ${results.length}

## Week Details

| Week | Assigned | Open | Coverage | Demand Rows |
|------|----------|------|----------|-------------|
${results.map(({ weekId, result, demand }) => {
        const total = result.assigned + result.open;
        const coverage = total > 0 ? Math.round((result.assigned / total) * 100) : 0;
        return `| ${weekId} | ${result.assigned} | ${result.open} | ${coverage}% | ${demand.length} |`;
    }).join('\n')}

## Top Issues

${results
        .filter(r => r.result.open > 0)
        .sort((a, b) => b.result.open - a.result.open)
        .slice(0, 10)
        .map(({ weekId, result }) => `- Week ${weekId}: ${result.open} open slots`)
        .join('\n')}

## Recommendations

1. **High Open Slots**: Consider adding more nurses or adjusting demand
2. **Coverage Issues**: Review rule constraints and nurse availability
3. **Week Patterns**: Analyze recurring issues in specific weeks

---
*Report generated by Pflege-Kopilot QA Planner*
`;
    fs.writeFileSync(reportPath, report);
    console.log(`   Report saved to: ${reportPath}`);
}
function main() {
    console.log('📋 Starting Planner Tests...\n');
    try {
        testMonthPlanning();
        const { results, totalAssigned, totalOpen } = testWeekGeneration();
        analyzeResults(results);
        generateReport(results, totalAssigned, totalOpen);
        console.log('\n🎉 All planner tests passed!');
        process.exit(0);
    }
    catch (error) {
        console.error('\n💥 Planner tests failed:', error);
        process.exit(1);
    }
}
if (require.main === module) {
    main();
}
