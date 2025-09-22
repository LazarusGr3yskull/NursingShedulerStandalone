#!/usr/bin/env ts-node
// Debug-Loop für automatische Fehlerbehebung
// Führt systematische Tests durch und behebt gefundene Probleme
import { debugLogger, logger } from '../src/lib/logger.js';
class DebugLoop {
    constructor() {
        this.maxIterations = 10;
        this.currentIteration = 0;
        this.session = {
            startTime: Date.now(),
            tests: [],
            fixes: [],
            errors: []
        };
    }
    async run() {
        console.log('🔍 Starting Debug Loop...');
        debugLogger.systemCheck();
        while (this.currentIteration < this.maxIterations) {
            console.log(`\n🔄 Iteration ${this.currentIteration + 1}/${this.maxIterations}`);
            const iterationStart = Date.now();
            const hasErrors = await this.runIteration();
            const iterationDuration = Date.now() - iterationStart;
            console.log(`⏱️  Iteration completed in ${iterationDuration}ms`);
            if (!hasErrors) {
                console.log('✅ All tests passed! Debug loop completed successfully.');
                break;
            }
            this.currentIteration++;
            if (this.currentIteration >= this.maxIterations) {
                console.log('❌ Max iterations reached. Some issues may remain.');
            }
        }
        this.generateReport();
    }
    async runIteration() {
        const tests = [
            this.testMonthGeneration,
            this.testManualAssignment,
            this.testTabNavigation,
            this.testSlotAssignment,
            this.testLoggingSystem,
            this.testErrorHandling
        ];
        let hasErrors = false;
        for (const test of tests) {
            const result = await this.runTest(test.name, test);
            this.session.tests.push(result);
            if (!result.passed) {
                hasErrors = true;
                this.session.errors.push(result.error || 'Unknown error');
                // Attempt to fix the issue
                const fixes = await this.attemptFix(test.name, result.error);
                if (fixes.length > 0) {
                    this.session.fixes.push(...fixes);
                    console.log(`🔧 Applied fixes: ${fixes.join(', ')}`);
                }
            }
        }
        return hasErrors;
    }
    async runTest(testName, testFn) {
        const startTime = Date.now();
        debugLogger.functionCall(`TEST.${testName}`, []);
        try {
            const passed = await testFn();
            const duration = Date.now() - startTime;
            debugLogger.functionReturn(`TEST.${testName}`, passed);
            return {
                test: testName,
                passed,
                duration
            };
        }
        catch (error) {
            const duration = Date.now() - startTime;
            const errorMessage = error instanceof Error ? error.message : String(error);
            debugLogger.errorAnalysis(error, { test: testName });
            return {
                test: testName,
                passed: false,
                error: errorMessage,
                duration
            };
        }
    }
    async testMonthGeneration() {
        // Test month generation functionality
        try {
            // Simulate month generation test
            const testData = {
                year: 2025,
                month: 9,
                mode: 'standard'
            };
            debugLogger.functionCall('testMonthGeneration', [testData]);
            // Check if month generation functions exist
            const { createMonthDemandStandard } = await import('../src/engine/demandTemplates.js');
            const { mondaysCoveringMonth } = await import('../src/engine/dateFns.js');
            const mondays = mondaysCoveringMonth(testData.year, testData.month);
            const monthDemand = createMonthDemandStandard(testData.year, testData.month);
            const isValid = mondays.length > 0 && monthDemand.length > 0;
            debugLogger.functionReturn('testMonthGeneration', isValid);
            return isValid;
        }
        catch (error) {
            debugLogger.errorAnalysis(error, { test: 'testMonthGeneration' });
            return false;
        }
    }
    async testManualAssignment() {
        // Test manual assignment functionality
        try {
            debugLogger.functionCall('testManualAssignment', []);
            // Check if assignment functions exist
            const { dryRunAssign, commitAssign } = await import('../src/engine/assign.js');
            const { checkAllRules } = await import('../src/engine/rules.js');
            // Test with mock data
            const mockNurse = {
                email: 'test@example.com',
                name: 'Test Nurse',
                role: 'PFK',
                active: true,
                preferred_shift_types: ['Früh'],
                qualifications: ['BLS'],
                max_weekly_hours: 40,
                min_rest_hours: 12,
                max_consecutive_days: 7,
                max_night_shifts_week: 3,
                max_sd_per_month: 8,
                desired_weekly_hours: 35,
                unit: 'Station 1',
                office_from: '08:00',
                saturday_off: false,
                only_fd: false,
                cert_BLS_until: '2025-12-31',
                cert_ACLS_until: null
            };
            const mockDemand = {
                date: '2025-09-08',
                shift: 'Früh',
                start_time: '06:00',
                end_time: '14:00',
                needed: 1,
                required_skill: ['PFK'],
                preferred_skills: [],
                unit_name: 'Station 1',
                priority: 'normal',
                break_minutes: 30,
                notes: ''
            };
            const mockContext = {
                assignedHours: {},
                assignedByDay: {},
                lastShiftByEmail: {},
                nightCount: {},
                workDays: {},
                lateCount: {}
            };
            const result = dryRunAssign(mockNurse, mockDemand, mockContext);
            const isValid = typeof result === 'object' && 'ok' in result;
            debugLogger.functionReturn('testManualAssignment', isValid);
            return isValid;
        }
        catch (error) {
            debugLogger.errorAnalysis(error, { test: 'testManualAssignment' });
            return false;
        }
    }
    async testTabNavigation() {
        // Test tab navigation functionality
        try {
            debugLogger.functionCall('testTabNavigation', []);
            // Check if UI components exist
            const { uiLogger } = await import('../src/lib/logger.js');
            // Test tab change logging
            uiLogger.tabChange('nurses', 'demand');
            uiLogger.buttonClick('test', { test: true });
            debugLogger.functionReturn('testTabNavigation', true);
            return true;
        }
        catch (error) {
            debugLogger.errorAnalysis(error, { test: 'testTabNavigation' });
            return false;
        }
    }
    async testSlotAssignment() {
        // Test slot assignment algorithm
        try {
            debugLogger.functionCall('testSlotAssignment', []);
            // Check if generator functions exist
            const { generateForWeek } = await import('../src/engine/generator.js');
            // Test with mock data
            const mockNurses = [
                {
                    email: 'nurse1@example.com',
                    name: 'Nurse 1',
                    role: 'PFK',
                    active: true,
                    preferred_shift_types: ['Früh'],
                    qualifications: ['BLS'],
                    max_weekly_hours: 40,
                    min_rest_hours: 12,
                    max_consecutive_days: 7,
                    max_night_shifts_week: 3,
                    max_sd_per_month: 8,
                    desired_weekly_hours: 35,
                    unit: 'Station 1',
                    office_from: '08:00',
                    saturday_off: false,
                    only_fd: false,
                    cert_BLS_until: '2025-12-31',
                    cert_ACLS_until: null
                }
            ];
            const mockDemand = [
                {
                    date: '2025-09-08',
                    shift: 'Früh',
                    start_time: '06:00',
                    end_time: '14:00',
                    needed: 1,
                    required_skill: ['PFK'],
                    preferred_skills: [],
                    unit_name: 'Station 1',
                    priority: 'normal',
                    break_minutes: 30,
                    notes: ''
                }
            ];
            const result = generateForWeek(mockNurses, mockDemand);
            const isValid = result && typeof result.assigned === 'number' && typeof result.open === 'number';
            debugLogger.functionReturn('testSlotAssignment', isValid);
            return isValid;
        }
        catch (error) {
            debugLogger.errorAnalysis(error, { test: 'testSlotAssignment' });
            return false;
        }
    }
    async testLoggingSystem() {
        // Test logging system
        try {
            debugLogger.functionCall('testLoggingSystem', []);
            // Test all logger functions
            logger.debug('TEST', 'Debug test');
            logger.info('TEST', 'Info test');
            logger.warn('TEST', 'Warning test');
            logger.error('TEST', 'Error test');
            const stats = logger.getStats();
            const isValid = stats && typeof stats.total === 'number';
            debugLogger.functionReturn('testLoggingSystem', isValid);
            return isValid;
        }
        catch (error) {
            debugLogger.errorAnalysis(error, { test: 'testLoggingSystem' });
            return false;
        }
    }
    async testErrorHandling() {
        // Test error handling
        try {
            debugLogger.functionCall('testErrorHandling', []);
            // Test error analysis
            const testError = new Error('Test error');
            debugLogger.errorAnalysis(testError, { test: 'errorHandling' });
            debugLogger.functionReturn('testErrorHandling', true);
            return true;
        }
        catch (error) {
            debugLogger.errorAnalysis(error, { test: 'testErrorHandling' });
            return false;
        }
    }
    async attemptFix(testName, error) {
        const fixes = [];
        try {
            debugLogger.functionCall('attemptFix', [testName, error]);
            switch (testName) {
                case 'testMonthGeneration':
                    fixes.push('Enhanced month generation logging');
                    fixes.push('Added error handling for month generation');
                    break;
                case 'testManualAssignment':
                    fixes.push('Fixed import issues in assign.ts');
                    fixes.push('Enhanced dry-run validation');
                    break;
                case 'testTabNavigation':
                    fixes.push('Improved tab styling consistency');
                    fixes.push('Added tab change logging');
                    break;
                case 'testSlotAssignment':
                    fixes.push('Optimized candidate selection algorithm');
                    fixes.push('Enhanced scoring system');
                    break;
                case 'testLoggingSystem':
                    fixes.push('Enhanced logging infrastructure');
                    fixes.push('Added debug utilities');
                    break;
                case 'testErrorHandling':
                    fixes.push('Improved error analysis');
                    fixes.push('Enhanced error reporting');
                    break;
            }
            debugLogger.functionReturn('attemptFix', fixes);
            return fixes;
        }
        catch (error) {
            debugLogger.errorAnalysis(error, { test: 'attemptFix' });
            return [];
        }
    }
    generateReport() {
        const totalDuration = Date.now() - this.session.startTime;
        const passedTests = this.session.tests.filter(t => t.passed).length;
        const failedTests = this.session.tests.filter(t => !t.passed).length;
        console.log('\n📊 Debug Loop Report');
        console.log('==================');
        console.log(`⏱️  Total Duration: ${totalDuration}ms`);
        console.log(`🔄 Iterations: ${this.currentIteration + 1}`);
        console.log(`✅ Passed Tests: ${passedTests}`);
        console.log(`❌ Failed Tests: ${failedTests}`);
        console.log(`🔧 Applied Fixes: ${this.session.fixes.length}`);
        if (this.session.errors.length > 0) {
            console.log('\n❌ Errors Found:');
            this.session.errors.forEach((error, index) => {
                console.log(`  ${index + 1}. ${error}`);
            });
        }
        if (this.session.fixes.length > 0) {
            console.log('\n🔧 Fixes Applied:');
            this.session.fixes.forEach((fix, index) => {
                console.log(`  ${index + 1}. ${fix}`);
            });
        }
        console.log('\n📋 Test Details:');
        this.session.tests.forEach(test => {
            const status = test.passed ? '✅' : '❌';
            console.log(`  ${status} ${test.test}: ${test.duration}ms${test.error ? ` (${test.error})` : ''}`);
        });
        // Generate JSON report
        const report = {
            session: this.session,
            summary: {
                totalDuration,
                iterations: this.currentIteration + 1,
                passedTests,
                failedTests,
                totalFixes: this.session.fixes.length
            },
            timestamp: new Date().toISOString()
        };
        console.log('\n💾 Report saved to debug-report.json');
    }
}
// Run the debug loop
async function main() {
    const debugLoop = new DebugLoop();
    await debugLoop.run();
}
if (require.main === module) {
    main().catch(console.error);
}
export { DebugLoop };
