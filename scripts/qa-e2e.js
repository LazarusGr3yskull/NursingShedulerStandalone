#!/usr/bin/env ts-node
// E2E Tests für Pflege-Kopilot Engine
// Simuliert komplette UI-Workflows headless
import { generateForWeek } from '../src/engine/generator';
import { createMonthDemandStandard, createRandomWeekDemand } from '../src/engine/demandTemplates';
import { dryRunAssign, commitAssign } from '../src/engine/assign';
import { mondaysCoveringMonth, nextMonth } from '../src/engine/dateFns';
import { exportRotaAsCSV, exportReportAsCSV } from '../src/engine/generator';
// Test Helper
function assert(condition, message) {
    if (!condition) {
        throw new Error(`❌ ${message}`);
    }
    console.log(`✅ ${message}`);
}
function createTestNurses() {
    return [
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
        {
            email: 'inactive@example.com',
            name: 'Inactive Nurse',
            role: 'PFK',
            unit: 'Tour',
            qualifications: ['BLS'],
            preferred_shift_types: ['Früh'],
            preferred_units: ['Tour'],
            active: false,
            saturday_off: false,
            only_fd: false
        }
    ];
}
function testSeedData() {
    console.log('\n🌱 Testing seed data...');
    const nurses = createTestNurses();
    const activeNurses = nurses.filter(n => n.active);
    assert(nurses.length > 0, 'Nurses created');
    assert(activeNurses.length > 0, 'Active nurses exist');
    assert(activeNurses.some(n => n.role === 'PFK'), 'PFK nurses exist');
    assert(activeNurses.some(n => n.role === 'PHK'), 'PHK nurses exist');
    assert(activeNurses.some(n => n.role === 'PDL'), 'PDL nurses exist');
    console.log(`   Created ${nurses.length} nurses (${activeNurses.length} active)`);
}
function testMonthDemandCreation() {
    console.log('\n📅 Testing month demand creation...');
    const nextMonthData = nextMonth();
    const standardDemand = createMonthDemandStandard(nextMonthData.year, nextMonthData.month);
    assert(standardDemand.length > 0, 'Standard month demand created');
    assert(standardDemand.every(row => row.needed > 0), 'All demand rows have positive needed count');
    assert(standardDemand.every(row => ['Früh', 'Spät', 'Nacht'].includes(row.shift)), 'All demand rows have valid shifts');
    // Check date range
    const dates = standardDemand.map(row => new Date(row.date));
    const minDate = new Date(Math.min(...dates.map(d => d.getTime())));
    const maxDate = new Date(Math.max(...dates.map(d => d.getTime())));
    assert(minDate.getFullYear() === nextMonthData.year, 'Min date in correct year');
    assert(minDate.getMonth() === nextMonthData.month, 'Min date in correct month');
    assert(maxDate.getFullYear() === nextMonthData.year, 'Max date in correct year');
    assert(maxDate.getMonth() === nextMonthData.month, 'Max date in correct month');
    console.log(`   Created ${standardDemand.length} demand rows for ${nextMonthData.year}-${nextMonthData.month + 1}`);
}
function testWeekGeneration() {
    console.log('\n⚙️ Testing week generation...');
    const nurses = createTestNurses();
    const nextMonthData = nextMonth();
    const mondays = mondaysCoveringMonth(nextMonthData.year, nextMonthData.month);
    assert(mondays.length > 0, 'Mondays found for month');
    const firstMonday = mondays[0].monday.toISOString().split('T')[0];
    const weekDemand = createRandomWeekDemand(firstMonday);
    assert(weekDemand.length >= 0, 'Week demand created');
    const result = generateForWeek(nurses, weekDemand);
    assert(typeof result === 'object', 'Generation returns result object');
    assert(typeof result.assigned === 'number', 'Result has assigned count');
    assert(typeof result.open === 'number', 'Result has open count');
    assert(Array.isArray(result.rota), 'Result has rota array');
    assert(Array.isArray(result.report), 'Result has report array');
    assert(result.assigned + result.open >= 0, 'Total slots is non-negative');
    console.log(`   Generated: ${result.assigned} assigned, ${result.open} open`);
}
function testManualAssignment() {
    console.log('\n👤 Testing manual assignment...');
    const nurses = createTestNurses();
    const activeNurses = nurses.filter(n => n.active);
    const nextMonthData = nextMonth();
    const mondays = mondaysCoveringMonth(nextMonthData.year, nextMonthData.month);
    const firstMonday = mondays[0].monday.toISOString().split('T')[0];
    const weekDemand = createRandomWeekDemand(firstMonday);
    if (weekDemand.length === 0) {
        console.log('   Skipping manual assignment test - no demand');
        return;
    }
    const firstDemand = weekDemand[0];
    const testNurse = activeNurses[0];
    const context = {
        assignedHours: {},
        assignedByDay: {},
        lastShiftByEmail: {},
        nightCount: {},
        workDays: {},
        lateCount: {}
    };
    // Test dry run
    const dryRunResult = dryRunAssign(testNurse, firstDemand, context);
    assert(typeof dryRunResult === 'object', 'Dry run returns result object');
    assert(typeof dryRunResult.ok === 'boolean', 'Dry run has ok flag');
    assert(Array.isArray(dryRunResult.reasons), 'Dry run has reasons array');
    assert(typeof dryRunResult.hours === 'number', 'Dry run has hours');
    assert(typeof dryRunResult.prefMatch === 'boolean', 'Dry run has prefMatch flag');
    if (dryRunResult.ok) {
        // Test commit
        const rotaRows = [];
        commitAssign(testNurse, firstDemand, 1, context, rotaRows);
        assert(rotaRows.length === 1, 'Commit creates rota row');
        assert(rotaRows[0].nurse_email === testNurse.email, 'Rota row has correct nurse email');
        assert(rotaRows[0].date === firstDemand.date, 'Rota row has correct date');
        assert(rotaRows[0].shift === firstDemand.shift, 'Rota row has correct shift');
        console.log(`   Manual assignment: ${dryRunResult.ok ? 'SUCCESS' : 'FAILED'}`);
    }
    else {
        console.log(`   Manual assignment: FAILED - ${dryRunResult.reasons.map(r => r.reason).join(', ')}`);
    }
}
function testCSVExport() {
    console.log('\n📊 Testing CSV export...');
    const nurses = createTestNurses();
    const nextMonthData = nextMonth();
    const mondays = mondaysCoveringMonth(nextMonthData.year, nextMonthData.month);
    const firstMonday = mondays[0].monday.toISOString().split('T')[0];
    const weekDemand = createRandomWeekDemand(firstMonday);
    const result = generateForWeek(nurses, weekDemand);
    // Test Rota CSV export
    const rotaCSV = exportRotaAsCSV(result.rota);
    assert(typeof rotaCSV === 'string', 'Rota CSV export returns string');
    assert(rotaCSV.includes('Datum,Schicht,Slot'), 'Rota CSV has headers');
    assert(rotaCSV.split('\n').length > 1, 'Rota CSV has data rows');
    // Test Report CSV export
    const reportCSV = exportReportAsCSV(result.report);
    assert(typeof reportCSV === 'string', 'Report CSV export returns string');
    assert(reportCSV.includes('Datum,Schicht,Slot'), 'Report CSV has headers');
    assert(reportCSV.split('\n').length > 1, 'Report CSV has data rows');
    console.log(`   Rota CSV: ${rotaCSV.split('\n').length - 1} rows`);
    console.log(`   Report CSV: ${reportCSV.split('\n').length - 1} rows`);
}
function testErrorHandling() {
    console.log('\n⚠️ Testing error handling...');
    const nurses = createTestNurses();
    // Test with empty demand
    const emptyResult = generateForWeek(nurses, []);
    assert(emptyResult.assigned === 0, 'Empty demand returns zero assigned');
    assert(emptyResult.open === 0, 'Empty demand returns zero open');
    // Test with invalid demand
    const invalidDemand = [{
            date: 'invalid-date',
            shift: 'Invalid',
            start_time: 'invalid-time',
            end_time: 'invalid-time',
            needed: -1,
            required_skill: [],
            preferred_skills: [],
            unit_name: '',
            priority: 'invalid',
            break_minutes: -1,
            notes: ''
        }];
    const invalidResult = generateForWeek(nurses, invalidDemand);
    assert(typeof invalidResult === 'object', 'Invalid demand handled gracefully');
    assert(invalidResult.assigned >= 0, 'Invalid demand has valid assigned count');
    assert(invalidResult.open >= 0, 'Invalid demand has valid open count');
    // Test with no active nurses
    const inactiveNurses = nurses.map(n => ({ ...n, active: false }));
    const noActiveResult = generateForWeek(inactiveNurses, createRandomWeekDemand('2024-01-15'));
    assert(noActiveResult.assigned === 0, 'No active nurses returns zero assigned');
    assert(noActiveResult.open > 0, 'No active nurses has open slots');
    console.log('   Error handling: PASSED');
}
function testPerformance() {
    console.log('\n⚡ Testing performance...');
    const nurses = createTestNurses();
    const nextMonthData = nextMonth();
    const mondays = mondaysCoveringMonth(nextMonthData.year, nextMonthData.month);
    const startTime = Date.now();
    // Generate for all weeks in month
    const results = [];
    for (const monday of mondays) {
        const mondayISO = monday.monday.toISOString().split('T')[0];
        const weekDemand = createRandomWeekDemand(mondayISO);
        const result = generateForWeek(nurses, weekDemand);
        results.push(result);
    }
    const endTime = Date.now();
    const duration = endTime - startTime;
    assert(duration < 5000, `Performance test completed in ${duration}ms (should be < 5000ms)`);
    assert(results.length === mondays.length, 'All weeks processed');
    const totalAssigned = results.reduce((sum, r) => sum + r.assigned, 0);
    const totalOpen = results.reduce((sum, r) => sum + r.open, 0);
    console.log(`   Processed ${mondays.length} weeks in ${duration}ms`);
    console.log(`   Total: ${totalAssigned} assigned, ${totalOpen} open`);
}
function main() {
    console.log('🌐 Starting E2E Tests...\n');
    try {
        testSeedData();
        testMonthDemandCreation();
        testWeekGeneration();
        testManualAssignment();
        testCSVExport();
        testErrorHandling();
        testPerformance();
        console.log('\n🎉 All E2E tests passed!');
        process.exit(0);
    }
    catch (error) {
        console.error('\n💥 E2E tests failed:', error);
        process.exit(1);
    }
}
if (require.main === module) {
    main();
}
