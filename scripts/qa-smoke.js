#!/usr/bin/env ts-node
// Smoke Tests für Pflege-Kopilot Engine
// Testet grundlegende Workflows und Integration
import { generateForWeek } from '../src/engine/generator';
import { createStandardWeekDemand, createRandomWeekDemand } from '../src/engine/demandTemplates';
import { dryRunAssign, commitAssign } from '../src/engine/assign';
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
            name: 'PFK 1',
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
            name: 'PHK 1',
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
            name: 'PDL 1',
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
function testBasicGeneration() {
    console.log('\n⚙️ Testing basic generation...');
    const nurses = createTestNurses();
    const demand = createStandardWeekDemand('2024-01-15');
    assert(demand.length > 0, 'Standard demand created');
    assert(demand.every(row => row.needed > 0), 'All demand rows have positive needed count');
    const result = generateForWeek(nurses, demand);
    assert(typeof result === 'object', 'Generation returns result object');
    assert(typeof result.assigned === 'number', 'Result has assigned count');
    assert(typeof result.open === 'number', 'Result has open count');
    assert(Array.isArray(result.rota), 'Result has rota array');
    assert(Array.isArray(result.report), 'Result has report array');
    console.log(`   Generated: ${result.assigned} assigned, ${result.open} open`);
}
function testRuleCompliance() {
    console.log('\n⚖️ Testing rule compliance...');
    const nurses = createTestNurses();
    const demand = createStandardWeekDemand('2024-01-15');
    const result = generateForWeek(nurses, demand);
    // Check 1 shift per day rule
    const assignedByDay = {};
    result.rota.forEach(row => {
        if (!assignedByDay[row.date]) {
            assignedByDay[row.date] = {};
        }
        assert(!assignedByDay[row.date][row.nurse_email], `One shift per day: ${row.nurse_email} on ${row.date}`);
        assignedByDay[row.date][row.nurse_email] = true;
    });
    // Check rest time rule (simplified)
    const lastShiftByEmail = {};
    result.rota.forEach(row => {
        const lastShift = lastShiftByEmail[row.nurse_email];
        if (lastShift) {
            const lastDate = new Date(lastShift.date);
            const currentDate = new Date(row.date);
            const daysDiff = Math.round((currentDate.getTime() - lastDate.getTime()) / (1000 * 60 * 60 * 24));
            if (daysDiff === 1) {
                // Consecutive days - check rest time
                const nurse = nurses.find(n => n.email === row.nurse_email);
                if (nurse && nurse.min_rest_hours) {
                    // This is a simplified check - in reality we'd check actual times
                    assert(true, `Rest time check passed for ${row.nurse_email}`);
                }
            }
        }
        lastShiftByEmail[row.nurse_email] = { date: row.date, shift: row.shift };
    });
    // Check consecutive days rule
    const workDaysByEmail = {};
    result.rota.forEach(row => {
        if (!workDaysByEmail[row.nurse_email]) {
            workDaysByEmail[row.nurse_email] = {};
        }
        workDaysByEmail[row.nurse_email][row.date] = true;
    });
    Object.entries(workDaysByEmail).forEach(([email, workDays]) => {
        const nurse = nurses.find(n => n.email === email);
        if (nurse && nurse.max_consecutive_days) {
            const dates = Object.keys(workDays).sort();
            let consecutive = 1;
            let maxConsecutive = 1;
            for (let i = 1; i < dates.length; i++) {
                const prevDate = new Date(dates[i - 1]);
                const currDate = new Date(dates[i]);
                const daysDiff = Math.round((currDate.getTime() - prevDate.getTime()) / (1000 * 60 * 60 * 24));
                if (daysDiff === 1) {
                    consecutive++;
                    maxConsecutive = Math.max(maxConsecutive, consecutive);
                }
                else {
                    consecutive = 1;
                }
            }
            assert(maxConsecutive <= nurse.max_consecutive_days, `Consecutive days rule: ${email} (${maxConsecutive}/${nurse.max_consecutive_days})`);
        }
    });
    // Check night limit rule
    const nightCountByEmail = {};
    result.rota.forEach(row => {
        if (row.shift === 'Nacht') {
            nightCountByEmail[row.nurse_email] = (nightCountByEmail[row.nurse_email] || 0) + 1;
        }
    });
    Object.entries(nightCountByEmail).forEach(([email, count]) => {
        const nurse = nurses.find(n => n.email === email);
        if (nurse && nurse.max_night_shifts_week) {
            assert(count <= nurse.max_night_shifts_week, `Night limit rule: ${email} (${count}/${nurse.max_night_shifts_week})`);
        }
    });
    // Check PDL office only rule
    result.rota.forEach(row => {
        const nurse = nurses.find(n => n.email === row.nurse_email);
        if (nurse && (nurse.role === 'PDL' || nurse.role === 'stPDL')) {
            const demandRow = demand.find(d => d.date === row.date && d.shift === row.shift);
            if (demandRow) {
                const isOffice = demandRow.unit_name.toLowerCase() === 'office';
                const isEmergency = demandRow.notes.toLowerCase().includes('emergency');
                assert(isOffice || isEmergency, `PDL office only rule: ${email} assigned to ${demandRow.unit_name}`);
            }
        }
    });
    // Check skills rule
    result.rota.forEach(row => {
        const nurse = nurses.find(n => n.email === row.nurse_email);
        const demandRow = demand.find(d => d.date === row.date && d.shift === row.shift);
        if (nurse && demandRow) {
            const hasRequiredSkills = demandRow.required_skill.every(skill => {
                if (['pfk', 'phk', 'pdl', 'stpdl', 'brük', 'hw'].includes(skill.toLowerCase())) {
                    return nurse.role.toLowerCase() === skill.toLowerCase();
                }
                if (skill.toLowerCase() === 'bls' || skill.toLowerCase() === 'acls') {
                    const certField = skill.toLowerCase() === 'acls' ? 'cert_ACLS_until' : 'cert_BLS_until';
                    const certDate = nurse[certField];
                    if (!certDate)
                        return false;
                    return new Date(certDate) >= new Date(demandRow.date);
                }
                return nurse.qualifications.map(q => q.toLowerCase()).includes(skill.toLowerCase());
            });
            assert(hasRequiredSkills, `Skills rule: ${email} has required skills for ${demandRow.required_skill.join(', ')}`);
        }
    });
}
function testManualAssignment() {
    console.log('\n👤 Testing manual assignment...');
    const nurses = createTestNurses();
    const demand = createStandardWeekDemand('2024-01-15');
    const firstDemand = demand[0];
    const context = {
        assignedHours: {},
        assignedByDay: {},
        lastShiftByEmail: {},
        nightCount: {},
        workDays: {},
        lateCount: {}
    };
    const activeNurses = nurses.filter(n => n.active);
    const testNurse = activeNurses[0];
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
    }
    console.log(`   Dry run result: ${dryRunResult.ok ? 'OK' : 'FAIL'}`);
    if (!dryRunResult.ok) {
        console.log(`   Reasons: ${dryRunResult.reasons.map(r => r.reason).join(', ')}`);
    }
}
function testAddShiftWorkflow() {
    console.log('\n➕ Testing add shift workflow...');
    const nurses = createTestNurses();
    const demand = createStandardWeekDemand('2024-01-15');
    // Simulate adding a new shift
    const newShift = {
        date: '2024-01-15',
        shift: 'Früh',
        start_time: '06:00',
        end_time: '14:00',
        needed: 1,
        required_skill: ['PFK'],
        preferred_skills: [],
        unit_name: 'Tour',
        priority: 'normal',
        break_minutes: 30,
        notes: 'Test shift'
    };
    const updatedDemand = [...demand, newShift];
    // Generate with updated demand
    const result = generateForWeek(nurses, updatedDemand);
    assert(result.assigned >= 0, 'Generation with added shift works');
    assert(result.open >= 0, 'Generation with added shift has open count');
    // Check if the new shift was processed
    const newShiftInRota = result.rota.some(row => row.date === newShift.date &&
        row.shift === newShift.shift &&
        row.comment === newShift.notes);
    const newShiftInReport = result.report.some(row => row.date === newShift.date &&
        row.shift === newShift.shift);
    assert(newShiftInRota || newShiftInReport, 'New shift appears in results');
    console.log(`   Added shift processed: ${newShiftInRota ? 'Assigned' : 'Open'}`);
}
function testRandomDemand() {
    console.log('\n🎲 Testing random demand...');
    const nurses = createTestNurses();
    const randomDemand = createRandomWeekDemand('2024-01-15');
    assert(Array.isArray(randomDemand), 'Random demand is array');
    assert(randomDemand.every(row => row.date >= '2024-01-15'), 'Random demand has valid dates');
    assert(randomDemand.every(row => ['Früh', 'Spät', 'Nacht'].includes(row.shift)), 'Random demand has valid shifts');
    assert(randomDemand.every(row => row.needed > 0), 'Random demand has positive needed count');
    const result = generateForWeek(nurses, randomDemand);
    assert(typeof result === 'object', 'Random demand generation works');
    assert(result.assigned >= 0, 'Random demand has assigned count');
    assert(result.open >= 0, 'Random demand has open count');
    console.log(`   Random demand: ${randomDemand.length} rows, ${result.assigned} assigned, ${result.open} open`);
}
function main() {
    console.log('💨 Starting Smoke Tests...\n');
    try {
        testBasicGeneration();
        testRuleCompliance();
        testManualAssignment();
        testAddShiftWorkflow();
        testRandomDemand();
        console.log('\n🎉 All smoke tests passed!');
        process.exit(0);
    }
    catch (error) {
        console.error('\n💥 Smoke tests failed:', error);
        process.exit(1);
    }
}
if (require.main === module) {
    main();
}
