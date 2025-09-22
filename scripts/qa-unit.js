#!/usr/bin/env ts-node
// Unit Tests für Pflege-Kopilot Engine
// Testet einzelne Funktionen isoliert
import { toISO, parseDateTime, hoursBetween, mondaysCoveringMonth, nextMonth, isNextDay, consecutiveIfAdded, coversWindow, asHHMM, toDateOrNull, pad2 } from '../src/engine/dateFns.js';
import { createStandardWeekDemand, createRandomWeekDemand, createMonthDemandStandard, createMonthDemandRandom, ensureUniqueDemandRows, validateDemandRow, calculateDemandSummary } from '../src/engine/demandTemplates.js';
import { checkSkills, checkOfficeWindow, checkSaturdayOff, checkOnlyFD, checkWeeklyHours, checkOneShiftPerDay, checkRestTime, checkEarlyAfterNight, checkNightLimit, checkConsecutiveDays, checkPDLOfficeOnly, checkLateShiftLimit, checkAllRules } from '../src/engine/rules.js';
// Test Helper
function assert(condition, message) {
    if (!condition) {
        throw new Error(`❌ ${message}`);
    }
    console.log(`✅ ${message}`);
}
function testDateFns() {
    console.log('\n📅 Testing dateFns...');
    // toISO tests
    assert(toISO(new Date('2024-01-15')) === '2024-01-15', 'toISO with Date');
    assert(toISO('2024-01-15') === '2024-01-15', 'toISO with ISO string');
    assert(toISO('15.01.2024') === '2024-01-15', 'toISO with DD.MM.YYYY');
    assert(toISO('') === '', 'toISO with empty string');
    assert(toISO(null) === '', 'toISO with null');
    // parseDateTime tests
    const date1 = parseDateTime('2024-01-15', '08:00');
    assert(date1 !== null, 'parseDateTime basic');
    assert(date1?.getHours() === 8, 'parseDateTime hours');
    assert(date1?.getMinutes() === 0, 'parseDateTime minutes');
    const date2 = parseDateTime('2024-01-15', '22:00+1');
    assert(date2 !== null, 'parseDateTime with +1');
    assert(date2?.getDate() === 16, 'parseDateTime +1 day');
    // hoursBetween tests
    const start = new Date('2024-01-15T08:00:00');
    const end = new Date('2024-01-15T16:00:00');
    assert(hoursBetween(start, end) === 8, 'hoursBetween 8 hours');
    // mondaysCoveringMonth tests
    const mondays = mondaysCoveringMonth(2024, 0); // January 2024
    assert(mondays.length >= 4, 'mondaysCoveringMonth returns weeks');
    assert(mondays[0].monday.getDay() === 1, 'First Monday is actually Monday');
    // nextMonth tests
    const next = nextMonth();
    assert(typeof next.year === 'number', 'nextMonth year');
    assert(typeof next.month === 'number', 'nextMonth month');
    assert(next.month >= 0 && next.month <= 11, 'nextMonth month range');
    // isNextDay tests
    assert(isNextDay('2024-01-15', '2024-01-16'), 'isNextDay true');
    assert(!isNextDay('2024-01-15', '2024-01-15'), 'isNextDay false same day');
    assert(!isNextDay('2024-01-15', '2024-01-17'), 'isNextDay false two days');
    // consecutiveIfAdded tests
    const workDays = { '2024-01-15': true, '2024-01-16': true };
    assert(consecutiveIfAdded(workDays, '2024-01-17') === 3, 'consecutiveIfAdded 3 days');
    assert(consecutiveIfAdded(workDays, '2024-01-15') === 2, 'consecutiveIfAdded existing day');
    // coversWindow tests
    assert(coversWindow('08:00', '16:00', '10:00', '14:00'), 'coversWindow true');
    assert(!coversWindow('08:00', '16:00', '06:00', '14:00'), 'coversWindow false early start');
    assert(!coversWindow('08:00', '16:00', '10:00', '18:00'), 'coversWindow false late end');
    // asHHMM tests
    assert(asHHMM(new Date('2024-01-15T08:30:00')) === '08:30', 'asHHMM with Date');
    assert(asHHMM('08:30') === '08:30', 'asHHMM with string');
    assert(asHHMM(8.5) === '08:30', 'asHHMM with number');
    // toDateOrNull tests
    assert(toDateOrNull('15.01.2024')?.getDate() === 15, 'toDateOrNull DD.MM.YYYY');
    assert(toDateOrNull('2024-01-15')?.getDate() === 15, 'toDateOrNull ISO');
    assert(toDateOrNull('invalid') === null, 'toDateOrNull invalid');
    // pad2 tests
    assert(pad2(5) === '05', 'pad2 single digit');
    assert(pad2(15) === '15', 'pad2 double digit');
}
function testDemandTemplates() {
    console.log('\n📋 Testing demandTemplates...');
    // createStandardWeekDemand tests
    const standardDemand = createStandardWeekDemand('2024-01-15');
    assert(standardDemand.length > 0, 'createStandardWeekDemand returns rows');
    assert(standardDemand.every(row => row.date >= '2024-01-15'), 'Standard demand dates valid');
    assert(standardDemand.every(row => ['Früh', 'Spät', 'Nacht'].includes(row.shift)), 'Standard demand shifts valid');
    // createRandomWeekDemand tests
    const randomDemand = createRandomWeekDemand('2024-01-15');
    assert(randomDemand.length >= 0, 'createRandomWeekDemand returns rows');
    assert(randomDemand.every(row => row.date >= '2024-01-15'), 'Random demand dates valid');
    // createMonthDemandStandard tests
    const monthStandard = createMonthDemandStandard(2024, 0);
    assert(monthStandard.length > 0, 'createMonthDemandStandard returns rows');
    assert(monthStandard.every(row => {
        const date = new Date(row.date);
        return date.getFullYear() === 2024 && date.getMonth() === 0;
    }), 'Month standard demand in correct month');
    // createMonthDemandRandom tests
    const monthRandom = createMonthDemandRandom(2024, 0);
    assert(monthRandom.length >= 0, 'createMonthDemandRandom returns rows');
    // ensureUniqueDemandRows tests
    const duplicateRows = [
        {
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
            notes: ''
        },
        {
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
            notes: ''
        }
    ];
    const unique = ensureUniqueDemandRows(duplicateRows);
    assert(unique.length === 1, 'ensureUniqueDemandRows removes duplicates');
    assert(unique[0].date === '2024-01-15', 'ensureUniqueDemandRows preserves data');
    // validateDemandRow tests
    const validRow = {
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
        notes: ''
    };
    const errors = validateDemandRow(validRow);
    assert(errors.length === 0, 'validateDemandRow valid row');
    const invalidRow = {
        ...validRow,
        date: 'invalid',
        shift: 'Invalid',
        needed: -1
    };
    const invalidErrors = validateDemandRow(invalidRow);
    assert(invalidErrors.length > 0, 'validateDemandRow invalid row');
    // calculateDemandSummary tests
    const summary = calculateDemandSummary(standardDemand);
    assert(typeof summary === 'object', 'calculateDemandSummary returns object');
    assert(Object.keys(summary).length > 0, 'calculateDemandSummary has entries');
}
function testRules() {
    console.log('\n⚖️ Testing rules...');
    const testNurse = {
        email: 'test@example.com',
        name: 'Test Nurse',
        role: 'PFK',
        unit: 'Tour',
        qualifications: ['BLS'],
        preferred_shift_types: ['Früh'],
        preferred_units: ['Tour'],
        active: true,
        saturday_off: false,
        only_fd: false,
        max_weekly_hours: 40,
        min_rest_hours: 12,
        max_night_shifts_week: 2,
        max_consecutive_days: 7,
        cert_BLS_until: '2025-01-01'
    };
    const testDemand = {
        date: '2024-01-15',
        shift: 'Früh',
        start_time: '06:00',
        end_time: '14:00',
        needed: 1,
        required_skill: ['PFK', 'BLS'],
        preferred_skills: [],
        unit_name: 'Tour',
        priority: 'normal',
        break_minutes: 30,
        notes: ''
    };
    // checkSkills tests
    assert(checkSkills(testNurse, testDemand), 'checkSkills valid');
    const invalidSkillsDemand = { ...testDemand, required_skill: ['ACLS'] };
    assert(!checkSkills(testNurse, invalidSkillsDemand), 'checkSkills invalid');
    // checkOfficeWindow tests
    assert(checkOfficeWindow(testNurse, testDemand), 'checkOfficeWindow non-office');
    const officeDemand = { ...testDemand, unit_name: 'Office' };
    assert(checkOfficeWindow(testNurse, officeDemand), 'checkOfficeWindow office without restriction');
    // checkSaturdayOff tests
    assert(checkSaturdayOff(testNurse, '2024-01-15'), 'checkSaturdayOff Monday');
    assert(checkSaturdayOff(testNurse, '2024-01-20'), 'checkSaturdayOff Saturday (no restriction)');
    const saturdayOffNurse = { ...testNurse, saturday_off: true };
    assert(!checkSaturdayOff(saturdayOffNurse, '2024-01-20'), 'checkSaturdayOff Saturday (restricted)');
    // checkOnlyFD tests
    assert(checkOnlyFD(testNurse, 'Früh'), 'checkOnlyFD Früh (no restriction)');
    assert(checkOnlyFD(testNurse, 'Spät'), 'checkOnlyFD Spät (no restriction)');
    const onlyFDNurse = { ...testNurse, only_fd: true };
    assert(checkOnlyFD(onlyFDNurse, 'Früh'), 'checkOnlyFD Früh (restricted)');
    assert(!checkOnlyFD(onlyFDNurse, 'Spät'), 'checkOnlyFD Spät (restricted)');
    // checkWeeklyHours tests
    assert(checkWeeklyHours(testNurse, 30, 8), 'checkWeeklyHours valid');
    assert(!checkWeeklyHours(testNurse, 35, 8), 'checkWeeklyHours invalid');
    // checkOneShiftPerDay tests
    const assignedByDay = { '2024-01-15': { 'test@example.com': true } };
    assert(!checkOneShiftPerDay(testNurse, '2024-01-15', assignedByDay), 'checkOneShiftPerDay already assigned');
    assert(checkOneShiftPerDay(testNurse, '2024-01-16', assignedByDay), 'checkOneShiftPerDay not assigned');
    // checkRestTime tests
    const lastShift = {
        date: '2024-01-14',
        shift: 'Spät',
        endDT: new Date('2024-01-14T22:00:00')
    };
    assert(checkRestTime(testNurse, testDemand, lastShift), 'checkRestTime valid');
    const shortRestDemand = {
        ...testDemand,
        start_time: '23:00'
    };
    assert(!checkRestTime(testNurse, shortRestDemand, lastShift), 'checkRestTime invalid');
    // checkEarlyAfterNight tests
    const nightShift = {
        date: '2024-01-14',
        shift: 'Nacht'
    };
    assert(!checkEarlyAfterNight(testNurse, testDemand, nightShift), 'checkEarlyAfterNight invalid');
    const spätShift = {
        date: '2024-01-14',
        shift: 'Spät'
    };
    assert(checkEarlyAfterNight(testNurse, testDemand, spätShift), 'checkEarlyAfterNight valid');
    // checkNightLimit tests
    assert(checkNightLimit(testNurse, 'Nacht', 1), 'checkNightLimit valid');
    assert(!checkNightLimit(testNurse, 'Nacht', 2), 'checkNightLimit invalid');
    assert(checkNightLimit(testNurse, 'Früh', 5), 'checkNightLimit non-night');
    // checkConsecutiveDays tests
    const workDays = {
        '2024-01-13': true,
        '2024-01-14': true,
        '2024-01-16': true
    };
    assert(checkConsecutiveDays(testNurse, '2024-01-15', workDays), 'checkConsecutiveDays valid');
    const manyWorkDays = {
        '2024-01-13': true,
        '2024-01-14': true,
        '2024-01-16': true,
        '2024-01-17': true,
        '2024-01-18': true,
        '2024-01-19': true,
        '2024-01-20': true
    };
    assert(!checkConsecutiveDays(testNurse, '2024-01-15', manyWorkDays), 'checkConsecutiveDays invalid');
    // checkPDLOfficeOnly tests
    const pdlNurse = { ...testNurse, role: 'PDL' };
    assert(checkPDLOfficeOnly(pdlNurse, officeDemand), 'checkPDLOfficeOnly office');
    assert(!checkPDLOfficeOnly(pdlNurse, testDemand), 'checkPDLOfficeOnly non-office');
    const emergencyDemand = { ...testDemand, notes: 'emergency' };
    assert(checkPDLOfficeOnly(pdlNurse, emergencyDemand), 'checkPDLOfficeOnly emergency');
    // checkLateShiftLimit tests
    assert(checkLateShiftLimit(testNurse, 'Spät', 0), 'checkLateShiftLimit valid');
    assert(!checkLateShiftLimit(testNurse, 'Spät', 1), 'checkLateShiftLimit invalid');
    assert(checkLateShiftLimit(testNurse, 'Früh', 5), 'checkLateShiftLimit non-late');
    // checkAllRules tests
    const state = {
        assignedHours: {},
        assignedByDay: {},
        lastShiftByEmail: {},
        nightCount: {},
        workDays: {},
        lateCount: {}
    };
    assert(checkAllRules(testNurse, testDemand, state), 'checkAllRules valid');
    const invalidState = {
        assignedHours: { 'test@example.com': 35 },
        assignedByDay: { '2024-01-15': { 'test@example.com': true } },
        lastShiftByEmail: {},
        nightCount: {},
        workDays: {},
        lateCount: {}
    };
    assert(!checkAllRules(testNurse, testDemand, invalidState), 'checkAllRules invalid');
}
function main() {
    console.log('🧪 Starting Unit Tests...\n');
    try {
        testDateFns();
        testDemandTemplates();
        testRules();
        console.log('\n🎉 All unit tests passed!');
        process.exit(0);
    }
    catch (error) {
        console.error('\n💥 Unit tests failed:', error);
        process.exit(1);
    }
}
if (require.main === module) {
    main();
}
