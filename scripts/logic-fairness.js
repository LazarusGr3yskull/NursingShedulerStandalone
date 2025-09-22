#!/usr/bin/env ts-node
/**
 * Logic Fairness Check Script für Pflege-Kopilot Engine
 *
 * Bewertet alternative Tie-Breaker Strategien:
 * - Gini-Koeffizient für Stundenverteilung
 * - Standardabweichung der Arbeitslast
 * - Präferenz-Trefferquote
 * - Nachtverteilung
 *
 * Simuliert verschiedene Scoring-Ansätze ohne Code-Änderung
 */
import * as fs from 'fs';
import * as path from 'path';
// Defensive Imports
let generateForWeek = null;
let createMonthDemandStandard = null;
let createRandomWeekDemand = null;
let mondaysCoveringMonth = null;
let nextMonth = null;
try {
    const enginePath = path.join(__dirname, '..', 'src', 'engine');
    const generator = require(path.join(enginePath, 'generator'));
    const demandTemplates = require(path.join(enginePath, 'demandTemplates'));
    const dateFns = require(path.join(enginePath, 'dateFns'));
    generateForWeek = generator.generateForWeek;
    createMonthDemandStandard = demandTemplates.createMonthDemandStandard;
    createRandomWeekDemand = demandTemplates.createRandomWeekDemand;
    mondaysCoveringMonth = dateFns.mondaysCoveringMonth;
    nextMonth = dateFns.nextMonth;
    console.log('✓ Engine-Funktionen erfolgreich importiert');
}
catch (error) {
    console.error('❌ Fehler beim Importieren der Engine-Funktionen:', error);
    process.exit(1);
}
// Lade Testdaten
function loadTestData() {
    const fixturesPath = path.join(__dirname, '..', 'fixtures');
    let nurses = [];
    try {
        const nursesPath = path.join(fixturesPath, 'nurses.demo.json');
        nurses = JSON.parse(fs.readFileSync(nursesPath, 'utf8'));
        console.log(`✓ ${nurses.length} Test-Pflegekräfte geladen`);
    }
    catch (error) {
        console.log('⚠️  Erstelle Fallback-Testdaten');
        nurses = createFallbackNurses();
    }
    return { nurses };
}
function createFallbackNurses() {
    return [
        {
            email: "test1@eldebna.de",
            name: "Test Nurse 1",
            role: "PFK",
            unit: "Tour",
            qualifications: ["BLS"],
            desired_weekly_hours: 32,
            max_weekly_hours: 40,
            min_rest_hours: 12,
            max_night_shifts_week: 2,
            max_consecutive_days: 7,
            preferred_shift_types: ["Früh"],
            preferred_units: ["Tour"],
            saturday_off: false,
            only_fd: false,
            active: true
        },
        {
            email: "test2@eldebna.de",
            name: "Test Nurse 2",
            role: "PHK",
            unit: "Tour",
            qualifications: ["BLS"],
            desired_weekly_hours: 30,
            max_weekly_hours: 35,
            min_rest_hours: 12,
            max_night_shifts_week: 1,
            max_consecutive_days: 6,
            preferred_shift_types: ["Früh"],
            preferred_units: ["Tour"],
            saturday_off: true,
            only_fd: true,
            active: true
        },
        {
            email: "test3@eldebna.de",
            name: "Test Nurse 3",
            role: "PFK",
            unit: "Tour",
            qualifications: ["BLS", "ACLS"],
            desired_weekly_hours: 28,
            max_weekly_hours: 35,
            min_rest_hours: 12,
            max_night_shifts_week: 3,
            max_consecutive_days: 5,
            preferred_shift_types: ["Nacht", "Spät"],
            preferred_units: ["Tour"],
            saturday_off: false,
            only_fd: false,
            active: true
        }
    ];
}
// Berechne Gini-Koeffizient
function calculateGiniCoefficient(values) {
    if (values.length === 0)
        return 0;
    const sorted = [...values].sort((a, b) => a - b);
    const n = sorted.length;
    const sum = sorted.reduce((acc, val) => acc + val, 0);
    if (sum === 0)
        return 0;
    let gini = 0;
    for (let i = 0; i < n; i++) {
        gini += (2 * (i + 1) - n - 1) * sorted[i];
    }
    return gini / (n * sum);
}
// Berechne Standardabweichung
function calculateStandardDeviation(values) {
    if (values.length === 0)
        return 0;
    const mean = values.reduce((sum, val) => sum + val, 0) / values.length;
    const variance = values.reduce((sum, val) => sum + Math.pow(val - mean, 2), 0) / values.length;
    return Math.sqrt(variance);
}
// Berechne Variationskoeffizient
function calculateCoefficientOfVariation(values) {
    if (values.length === 0)
        return 0;
    const mean = values.reduce((sum, val) => sum + val, 0) / values.length;
    if (mean === 0)
        return 0;
    const stdDev = calculateStandardDeviation(values);
    return stdDev / mean;
}
// Analysiere Rota für Fairness-Metriken
function analyzeFairness(rota, nurses, demand) {
    // Stunden pro Nurse
    const hoursByNurse = {};
    const workDaysByNurse = {};
    const nightCountByNurse = {};
    const shiftTypeByNurse = {};
    const preferenceMatches = [];
    // Initialisiere Zähler
    nurses.forEach(nurse => {
        hoursByNurse[nurse.email] = 0;
        workDaysByNurse[nurse.email] = 0;
        nightCountByNurse[nurse.email] = 0;
        shiftTypeByNurse[nurse.email] = { 'Früh': 0, 'Spät': 0, 'Nacht': 0 };
    });
    // Sammle Daten aus Rota
    rota.forEach(row => {
        const nurse = nurses.find(n => n.email === row.nurse_email);
        if (!nurse)
            return;
        hoursByNurse[row.nurse_email] += row.hours || 8;
        workDaysByNurse[row.nurse_email]++;
        shiftTypeByNurse[row.nurse_email][row.shift] = (shiftTypeByNurse[row.nurse_email][row.shift] || 0) + 1;
        if (row.shift === 'Nacht') {
            nightCountByNurse[row.nurse_email]++;
        }
        // Prüfe Präferenz-Match
        const demandRow = demand.find(d => d.date === row.date && d.shift === row.shift);
        if (demandRow) {
            const shiftMatch = nurse.preferred_shift_types.includes(row.shift);
            const unitMatch = nurse.preferred_units.includes(demandRow.unit_name);
            preferenceMatches.push(shiftMatch && unitMatch ? 1 : 0);
        }
    });
    // Berechne Metriken
    const hours = Object.values(hoursByNurse);
    const workDays = Object.values(workDaysByNurse);
    const nightCounts = Object.values(nightCountByNurse);
    const giniCoefficient = calculateGiniCoefficient(hours);
    const stdDev = calculateStandardDeviation(hours);
    const coefficientOfVariation = calculateCoefficientOfVariation(hours);
    const preferenceMatch = preferenceMatches.length > 0 ?
        (preferenceMatches.reduce((sum, val) => sum + val, 0) / preferenceMatches.length) * 100 : 0;
    return {
        giniCoefficient,
        stdDev,
        coefficientOfVariation,
        preferenceMatch,
        nightDistribution: nightCountByNurse,
        workDaysDistribution: workDaysByNurse,
        shiftTypeDistribution: shiftTypeByNurse
    };
}
// Simuliere alternative Tie-Breaker Strategien
function simulateTieBreakerStrategies(nurses, demand) {
    const strategies = [];
    // Strategie 1: Aktuelle Implementierung (Referenz)
    console.log('📊 Simuliere Strategie 1: Aktuelle Implementierung');
    const result1 = generateForWeek(nurses, demand);
    const metrics1 = analyzeFairness(result1.rota || [], nurses, demand);
    strategies.push({
        name: 'Aktuell',
        description: 'Bestehende Scoring-Heuristik mit Wunschstunden-Priorität',
        metrics: metrics1,
        score: calculateOverallScore(metrics1)
    });
    // Strategie 2: Reine Zufallsauswahl (Baseline)
    console.log('📊 Simuliere Strategie 2: Zufallsauswahl');
    const result2 = simulateRandomSelection(nurses, demand);
    const metrics2 = analyzeFairness(result2, nurses, demand);
    strategies.push({
        name: 'Zufall',
        description: 'Reine Zufallsauswahl bei gleichen Scores',
        metrics: metrics2,
        score: calculateOverallScore(metrics2)
    });
    // Strategie 3: Round-Robin (Rotationsprinzip)
    console.log('📊 Simuliere Strategie 3: Round-Robin');
    const result3 = simulateRoundRobin(nurses, demand);
    const metrics3 = analyzeFairness(result3, nurses, demand);
    strategies.push({
        name: 'Round-Robin',
        description: 'Rotationsprinzip für gleichmäßige Verteilung',
        metrics: metrics3,
        score: calculateOverallScore(metrics3)
    });
    // Strategie 4: Präferenz-optimiert
    console.log('📊 Simuliere Strategie 4: Präferenz-optimiert');
    const result4 = simulatePreferenceOptimized(nurses, demand);
    const metrics4 = analyzeFairness(result4, nurses, demand);
    strategies.push({
        name: 'Präferenz-opt',
        description: 'Maximale Präferenz-Trefferquote',
        metrics: metrics4,
        score: calculateOverallScore(metrics4)
    });
    // Strategie 5: Ausgewogene Verteilung
    console.log('📊 Simuliere Strategie 5: Ausgewogen');
    const result5 = simulateBalancedDistribution(nurses, demand);
    const metrics5 = analyzeFairness(result5, nurses, demand);
    strategies.push({
        name: 'Ausgewogen',
        description: 'Minimale Standardabweichung der Arbeitslast',
        metrics: metrics5,
        score: calculateOverallScore(metrics5)
    });
    return strategies;
}
// Berechne Gesamtbewertung einer Strategie
function calculateOverallScore(metrics) {
    // Gewichtete Bewertung (niedriger = fairer)
    const giniWeight = 0.3;
    const stdDevWeight = 0.2;
    const cvWeight = 0.2;
    const preferenceWeight = 0.3;
    const giniScore = metrics.giniCoefficient * 100; // 0-100
    const stdDevScore = Math.min(metrics.stdDev * 2, 100); // 0-100, gedeckelt
    const cvScore = Math.min(metrics.coefficientOfVariation * 50, 100); // 0-100, gedeckelt
    const preferenceScore = 100 - metrics.preferenceMatch; // 0-100, invertiert
    return (giniScore * giniWeight +
        stdDevScore * stdDevWeight +
        cvScore * cvWeight +
        preferenceScore * preferenceWeight);
}
// Simuliere Zufallsauswahl
function simulateRandomSelection(nurses, demand) {
    const rota = [];
    const activeNurses = nurses.filter(n => n.active);
    demand.forEach((req, reqIndex) => {
        for (let slot = 1; slot <= req.needed; slot++) {
            // Einfache Zufallsauswahl
            const randomIndex = Math.floor(Math.random() * activeNurses.length);
            const selectedNurse = activeNurses[randomIndex];
            rota.push({
                date: req.date,
                shift: req.shift,
                slot,
                nurse_email: selectedNurse.email,
                nurse_name: selectedNurse.name,
                skills_ok: true,
                pref_match: selectedNurse.preferred_shift_types.includes(req.shift),
                hours: 8,
                comment: 'Zufallsauswahl'
            });
        }
    });
    return rota;
}
// Simuliere Round-Robin
function simulateRoundRobin(nurses, demand) {
    const rota = [];
    const activeNurses = nurses.filter(n => n.active);
    let nurseIndex = 0;
    demand.forEach((req, reqIndex) => {
        for (let slot = 1; slot <= req.needed; slot++) {
            const selectedNurse = activeNurses[nurseIndex % activeNurses.length];
            nurseIndex++;
            rota.push({
                date: req.date,
                shift: req.shift,
                slot,
                nurse_email: selectedNurse.email,
                nurse_name: selectedNurse.name,
                skills_ok: true,
                pref_match: selectedNurse.preferred_shift_types.includes(req.shift),
                hours: 8,
                comment: 'Round-Robin'
            });
        }
    });
    return rota;
}
// Simuliere Präferenz-optimierte Auswahl
function simulatePreferenceOptimized(nurses, demand) {
    const rota = [];
    const activeNurses = nurses.filter(n => n.active);
    demand.forEach((req, reqIndex) => {
        for (let slot = 1; slot <= req.needed; slot++) {
            // Wähle Nurse mit bestem Präferenz-Match
            const candidates = activeNurses.map(nurse => {
                const shiftMatch = nurse.preferred_shift_types.includes(req.shift);
                const unitMatch = nurse.preferred_units.includes(req.unit_name);
                const score = (shiftMatch ? 2 : 0) + (unitMatch ? 1 : 0);
                return { nurse, score };
            });
            candidates.sort((a, b) => b.score - a.score);
            const selectedNurse = candidates[0].nurse;
            rota.push({
                date: req.date,
                shift: req.shift,
                slot,
                nurse_email: selectedNurse.email,
                nurse_name: selectedNurse.name,
                skills_ok: true,
                pref_match: selectedNurse.preferred_shift_types.includes(req.shift),
                hours: 8,
                comment: 'Präferenz-optimiert'
            });
        }
    });
    return rota;
}
// Simuliere ausgewogene Verteilung
function simulateBalancedDistribution(nurses, demand) {
    const rota = [];
    const activeNurses = nurses.filter(n => n.active);
    const hoursByNurse = {};
    // Initialisiere Stunden-Zähler
    activeNurses.forEach(nurse => {
        hoursByNurse[nurse.email] = 0;
    });
    demand.forEach((req, reqIndex) => {
        for (let slot = 1; slot <= req.needed; slot++) {
            // Wähle Nurse mit niedrigster aktueller Stunden
            const candidates = activeNurses.map(nurse => ({
                nurse,
                currentHours: hoursByNurse[nurse.email] || 0
            }));
            candidates.sort((a, b) => a.currentHours - b.currentHours);
            const selectedNurse = candidates[0].nurse;
            // Aktualisiere Stunden
            hoursByNurse[selectedNurse.email] += 8;
            rota.push({
                date: req.date,
                shift: req.shift,
                slot,
                nurse_email: selectedNurse.email,
                nurse_name: selectedNurse.name,
                skills_ok: true,
                pref_match: selectedNurse.preferred_shift_types.includes(req.shift),
                hours: 8,
                comment: 'Ausgewogen'
            });
        }
    });
    return rota;
}
// CSV-Export für Fairness-Metriken
function exportFairnessCSV(strategies, filename) {
    const csvPath = path.join(__dirname, '..', 'docs', 'audit', filename);
    const csvDir = path.dirname(csvPath);
    if (!fs.existsSync(csvDir)) {
        fs.mkdirSync(csvDir, { recursive: true });
    }
    const headers = [
        'strategy', 'gini_coefficient', 'std_dev', 'coefficient_of_variation',
        'preference_match', 'overall_score'
    ];
    const rows = strategies.map(strategy => [
        strategy.name,
        strategy.metrics.giniCoefficient.toFixed(4),
        strategy.metrics.stdDev.toFixed(2),
        strategy.metrics.coefficientOfVariation.toFixed(4),
        strategy.metrics.preferenceMatch.toFixed(2),
        strategy.score.toFixed(2)
    ]);
    const csvContent = [headers, ...rows]
        .map(row => row.map(cell => `"${String(cell).replace(/"/g, '""')}"`).join(','))
        .join('\n');
    fs.writeFileSync(csvPath, csvContent, 'utf8');
    console.log(`✓ Fairness CSV exportiert: ${csvPath}`);
}
// Hauptfunktion
async function main() {
    console.log('🚀 Starte Logic Fairness Check für Pflege-Kopilot Engine');
    console.log('='.repeat(60));
    // Lade Testdaten
    const { nurses } = loadTestData();
    // Generiere Test-Demand
    const nextMonthData = nextMonth();
    const monthDemand = createMonthDemandStandard ?
        createMonthDemandStandard(nextMonthData.year, nextMonthData.month) :
        [];
    if (monthDemand.length === 0) {
        console.log('⚠️  Kein Demand verfügbar, verwende Fallback');
        monthDemand.push({
            date: '2024-12-23',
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
        }, {
            date: '2024-12-23',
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
        }, {
            date: '2024-12-24',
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
        });
    }
    console.log(`✓ Demand: ${monthDemand.length} Zeilen`);
    // Simuliere verschiedene Strategien
    const strategies = simulateTieBreakerStrategies(nurses, monthDemand);
    // Sortiere nach Gesamtbewertung (niedriger = fairer)
    strategies.sort((a, b) => a.score - b.score);
    // Exportiere Ergebnisse
    exportFairnessCSV(strategies, 'fairness_comparison.csv');
    // Zeige Ergebnisse
    console.log('\n📊 FAIRNESS CHECK ERGEBNISSE');
    console.log('='.repeat(60));
    strategies.forEach((strategy, index) => {
        console.log(`\n${index + 1}. ${strategy.name} (Score: ${strategy.score.toFixed(2)})`);
        console.log(`   Gini: ${strategy.metrics.giniCoefficient.toFixed(4)}`);
        console.log(`   StdDev: ${strategy.metrics.stdDev.toFixed(2)}h`);
        console.log(`   CV: ${strategy.metrics.coefficientOfVariation.toFixed(4)}`);
        console.log(`   Präferenz: ${strategy.metrics.preferenceMatch.toFixed(1)}%`);
    });
    // Empfehlungen
    const bestStrategy = strategies[0];
    const worstStrategy = strategies[strategies.length - 1];
    console.log('\n💡 EMPFEHLUNGEN');
    console.log('='.repeat(60));
    console.log(`🏆 Beste Strategie: ${bestStrategy.name}`);
    console.log(`   ${bestStrategy.description}`);
    console.log(`   Score: ${bestStrategy.score.toFixed(2)}`);
    console.log(`\n⚠️  Schlechteste Strategie: ${worstStrategy.name}`);
    console.log(`   ${worstStrategy.description}`);
    console.log(`   Score: ${worstStrategy.score.toFixed(2)}`);
    // Detaillierte Analyse
    console.log('\n📈 DETAILLIERTE ANALYSE');
    console.log('='.repeat(60));
    const currentStrategy = strategies.find(s => s.name === 'Aktuell');
    if (currentStrategy) {
        const currentIndex = strategies.indexOf(currentStrategy);
        console.log(`Aktuelle Implementierung: Platz ${currentIndex + 1} von ${strategies.length}`);
        if (currentIndex > 0) {
            const improvement = ((currentStrategy.score - bestStrategy.score) / currentStrategy.score) * 100;
            console.log(`Verbesserungspotential: ${improvement.toFixed(1)}% durch ${bestStrategy.name}`);
        }
    }
    console.log('\n✅ FAIRNESS CHECK ABGESCHLOSSEN');
    process.exit(0);
}
// Starte Fairness Check
if (require.main === module) {
    main().catch(error => {
        console.error('❌ Fehler beim Ausführen des Fairness Checks:', error);
        process.exit(1);
    });
}
