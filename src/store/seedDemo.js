// Demo-Daten für Pflege-Kopilot
// Erstellt realistische Testdaten für die Entwicklung
import { createStandardWeekDemand, createRandomWeekDemand } from '../engine/demandTemplates';
import { mondaysCoveringMonth, nextMonth } from '../engine/dateFns';
/**
 * Generiert Demo-Pflegekräfte mit verschiedenen Rollen und Eigenschaften
 */
export function generateDemoNurses() {
    const now = new Date();
    const timestamp = now.toISOString();
    return [
        {
            email: 'anna.mueller@klinik.de',
            name: 'Anna Müller',
            role: 'PFK',
            unit: 'Tour',
            qualifications: ['BLS', 'ACLS', 'Notfall', 'Wundversorgung'],
            desired_weekly_hours: 40,
            max_weekly_hours: 45,
            min_rest_hours: 12,
            max_night_shifts_week: 3,
            max_consecutive_days: 6,
            preferred_shift_types: ['Früh', 'Spät'],
            preferred_units: ['Tour'],
            office_from: undefined,
            saturday_off: false,
            only_fd: false,
            max_sd_per_month: undefined,
            cert_BLS_until: '2024-12-31',
            cert_ACLS_until: '2024-12-31',
            active: true,
            timestamp
        },
        {
            email: 'peter.schmidt@klinik.de',
            name: 'Peter Schmidt',
            role: 'PHK',
            unit: 'Tour',
            qualifications: ['BLS', 'Leitung', 'Medikamentenvergabe'],
            desired_weekly_hours: 38,
            max_weekly_hours: 42,
            min_rest_hours: 12,
            max_night_shifts_week: 2,
            max_consecutive_days: 5,
            preferred_shift_types: ['Früh'],
            preferred_units: ['Tour'],
            office_from: undefined,
            saturday_off: true,
            only_fd: false,
            max_sd_per_month: 2,
            cert_BLS_until: '2024-12-31',
            cert_ACLS_until: undefined,
            active: true,
            timestamp
        },
        {
            email: 'maria.weber@klinik.de',
            name: 'Maria Weber',
            role: 'PDL',
            unit: 'Office',
            qualifications: ['Management', 'BWL', 'Personalwesen'],
            desired_weekly_hours: 40,
            max_weekly_hours: 40,
            min_rest_hours: 12,
            max_night_shifts_week: 0,
            max_consecutive_days: 5,
            preferred_shift_types: ['Früh'],
            preferred_units: ['Office'],
            office_from: '08:00',
            saturday_off: false,
            only_fd: true,
            max_sd_per_month: 0,
            cert_BLS_until: undefined,
            cert_ACLS_until: undefined,
            active: true,
            timestamp
        },
        {
            email: 'thomas.klein@klinik.de',
            name: 'Thomas Klein',
            role: 'stPDL',
            unit: 'Office',
            qualifications: ['Management', 'BLS', 'Qualitätsmanagement'],
            desired_weekly_hours: 38,
            max_weekly_hours: 40,
            min_rest_hours: 12,
            max_night_shifts_week: 0,
            max_consecutive_days: 5,
            preferred_shift_types: ['Früh'],
            preferred_units: ['Office'],
            office_from: '08:00',
            saturday_off: false,
            only_fd: true,
            max_sd_per_month: 0,
            cert_BLS_until: '2024-12-31',
            cert_ACLS_until: undefined,
            active: true,
            timestamp
        },
        {
            email: 'sabine.hoffmann@klinik.de',
            name: 'Sabine Hoffmann',
            role: 'BrüK',
            unit: 'Office',
            qualifications: ['Büro', 'SAP', 'Rechnungswesen'],
            desired_weekly_hours: 35,
            max_weekly_hours: 40,
            min_rest_hours: 12,
            max_night_shifts_week: 0,
            max_consecutive_days: 5,
            preferred_shift_types: ['Früh'],
            preferred_units: ['Office'],
            office_from: '08:00',
            saturday_off: false,
            only_fd: true,
            max_sd_per_month: 0,
            cert_BLS_until: undefined,
            cert_ACLS_until: undefined,
            active: true,
            timestamp
        },
        {
            email: 'klaus.wagner@klinik.de',
            name: 'Klaus Wagner',
            role: 'HW',
            unit: 'Haushalt',
            qualifications: ['Reinigung', 'Wäsche', 'Hygiene'],
            desired_weekly_hours: 30,
            max_weekly_hours: 35,
            min_rest_hours: 12,
            max_night_shifts_week: 0,
            max_consecutive_days: 5,
            preferred_shift_types: ['Früh'],
            preferred_units: ['Haushalt'],
            office_from: undefined,
            saturday_off: true,
            only_fd: true,
            max_sd_per_month: 0,
            cert_BLS_until: undefined,
            cert_ACLS_until: undefined,
            active: true,
            timestamp
        },
        {
            email: 'julia.richter@klinik.de',
            name: 'Julia Richter',
            role: 'PFK',
            unit: 'Tour',
            qualifications: ['BLS'],
            desired_weekly_hours: 32,
            max_weekly_hours: 40,
            min_rest_hours: 12,
            max_night_shifts_week: 2,
            max_consecutive_days: 4,
            preferred_shift_types: ['Früh', 'Spät'],
            preferred_units: ['Tour'],
            office_from: undefined,
            saturday_off: true,
            only_fd: false,
            max_sd_per_month: 1,
            cert_BLS_until: '2024-06-30', // Abgelaufen
            cert_ACLS_until: undefined,
            active: true,
            timestamp
        },
        {
            email: 'michael.bauer@klinik.de',
            name: 'Michael Bauer',
            role: 'PHK',
            unit: 'Tour',
            qualifications: ['BLS', 'ACLS', 'Intensivpflege'],
            desired_weekly_hours: 40,
            max_weekly_hours: 45,
            min_rest_hours: 12,
            max_night_shifts_week: 3,
            max_consecutive_days: 6,
            preferred_shift_types: ['Spät', 'Nacht'],
            preferred_units: ['Tour'],
            office_from: undefined,
            saturday_off: false,
            only_fd: false,
            max_sd_per_month: undefined,
            cert_BLS_until: '2024-12-31',
            cert_ACLS_until: '2024-03-31', // Abgelaufen
            active: true,
            timestamp
        },
        {
            email: 'sandra.koch@klinik.de',
            name: 'Sandra Koch',
            role: 'PFK',
            unit: 'Tour',
            qualifications: ['BLS', 'Pädiatrie'],
            desired_weekly_hours: 36,
            max_weekly_hours: 40,
            min_rest_hours: 12,
            max_night_shifts_week: 2,
            max_consecutive_days: 5,
            preferred_shift_types: ['Früh'],
            preferred_units: ['Tour'],
            office_from: undefined,
            saturday_off: false,
            only_fd: true,
            max_sd_per_month: 0,
            cert_BLS_until: '2024-12-31',
            cert_ACLS_until: undefined,
            active: true,
            timestamp
        },
        {
            email: 'robert.meyer@klinik.de',
            name: 'Robert Meyer',
            role: 'PHK',
            unit: 'Tour',
            qualifications: ['BLS', 'ACLS', 'Chirurgie'],
            desired_weekly_hours: 38,
            max_weekly_hours: 42,
            min_rest_hours: 12,
            max_night_shifts_week: 2,
            max_consecutive_days: 5,
            preferred_shift_types: ['Früh', 'Spät'],
            preferred_units: ['Tour'],
            office_from: undefined,
            saturday_off: false,
            only_fd: false,
            max_sd_per_month: 1,
            cert_BLS_until: '2024-12-31',
            cert_ACLS_until: '2024-12-31',
            active: true,
            timestamp
        },
        {
            email: 'petra.schulz@klinik.de',
            name: 'Petra Schulz',
            role: 'PFK',
            unit: 'Tour',
            qualifications: ['BLS', 'Geriatrie'],
            desired_weekly_hours: 30,
            max_weekly_hours: 35,
            min_rest_hours: 12,
            max_night_shifts_week: 1,
            max_consecutive_days: 4,
            preferred_shift_types: ['Früh'],
            preferred_units: ['Tour'],
            office_from: undefined,
            saturday_off: true,
            only_fd: true,
            max_sd_per_month: 0,
            cert_BLS_until: '2024-12-31',
            cert_ACLS_until: undefined,
            active: false, // Inaktiv
            timestamp
        },
        {
            email: 'uwe.hoffmann@klinik.de',
            name: 'Uwe Hoffmann',
            role: 'BrüK',
            unit: 'Office',
            qualifications: ['Büro', 'IT', 'Dokumentation'],
            desired_weekly_hours: 40,
            max_weekly_hours: 40,
            min_rest_hours: 12,
            max_night_shifts_week: 0,
            max_consecutive_days: 5,
            preferred_shift_types: ['Früh'],
            preferred_units: ['Office'],
            office_from: '08:00',
            saturday_off: false,
            only_fd: true,
            max_sd_per_month: 0,
            cert_BLS_until: undefined,
            cert_ACLS_until: undefined,
            active: true,
            timestamp
        }
    ];
}
/**
 * Generiert Demo-Bedarf für einen Monat
 */
export function generateDemoDemand(year, month) {
    const mondays = mondaysCoveringMonth(year, month);
    const demand = {};
    mondays.forEach((monday, index) => {
        const mondayISO = monday.monday.toISOString().split('T')[0];
        // Erste Woche: Standard-Bedarf
        if (index === 0) {
            demand[mondayISO] = createStandardWeekDemand(mondayISO);
        }
        // Zweite Woche: Random-Bedarf
        else if (index === 1) {
            demand[mondayISO] = createRandomWeekDemand(mondayISO);
        }
        // Weitere Wochen: Standard-Bedarf mit Variationen
        else {
            const standardDemand = createStandardWeekDemand(mondayISO);
            // Füge gelegentlich zusätzliche Schichten hinzu
            if (Math.random() > 0.5) {
                const additionalShifts = [
                    {
                        date: mondayISO,
                        shift: 'Nacht',
                        start_time: '22:00',
                        end_time: '08:00+1',
                        needed: 1,
                        required_skill: ['PFK'],
                        preferred_skills: [],
                        unit_name: 'Tour',
                        priority: 'normal',
                        break_minutes: 60,
                        notes: 'Zusätzliche Nachtschicht'
                    }
                ];
                demand[mondayISO] = [...standardDemand, ...additionalShifts];
            }
            else {
                demand[mondayISO] = standardDemand;
            }
        }
    });
    return demand;
}
/**
 * Generiert Demo-Bedarf für den nächsten Monat
 */
export function generateNextMonthDemoDemand() {
    const next = nextMonth();
    return generateDemoDemand(next.year, next.month);
}
/**
 * Erstellt eine vollständige Demo-Datenbank
 */
export function createDemoDatabase() {
    return {
        nurses: generateDemoNurses(),
        demand: generateNextMonthDemoDemand()
    };
}
/**
 * Validiert Demo-Daten
 */
export function validateDemoData(data) {
    const errors = [];
    // Validiere Pflegekräfte
    if (data.nurses.length === 0) {
        errors.push('Keine Pflegekräfte in Demo-Daten');
    }
    const activeNurses = data.nurses.filter(n => n.active);
    if (activeNurses.length === 0) {
        errors.push('Keine aktiven Pflegekräfte in Demo-Daten');
    }
    // Validiere Rollenverteilung
    const roles = data.nurses.map(n => n.role);
    const requiredRoles = ['PFK', 'PHK', 'PDL', 'stPDL', 'BrüK', 'HW'];
    const missingRoles = requiredRoles.filter(role => !roles.includes(role));
    if (missingRoles.length > 0) {
        errors.push(`Fehlende Rollen in Demo-Daten: ${missingRoles.join(', ')}`);
    }
    // Validiere Bedarf
    const demandWeeks = Object.keys(data.demand);
    if (demandWeeks.length === 0) {
        errors.push('Kein Bedarf in Demo-Daten');
    }
    const totalDemandRows = Object.values(data.demand).flat().length;
    if (totalDemandRows === 0) {
        errors.push('Keine Bedarfszeilen in Demo-Daten');
    }
    return errors;
}
/**
 * Erstellt Demo-Daten mit verschiedenen Szenarien
 */
export function createScenarioData(scenario) {
    const baseNurses = generateDemoNurses();
    const next = nextMonth();
    const mondays = mondaysCoveringMonth(next.year, next.month);
    const demand = {};
    switch (scenario) {
        case 'normal':
            return createDemoDatabase();
        case 'stress':
            // Weniger Pflegekräfte, mehr Bedarf
            const stressNurses = baseNurses.filter(n => n.active).slice(0, 6);
            mondays.forEach(monday => {
                const mondayISO = monday.monday.toISOString().split('T')[0];
                const standardDemand = createStandardWeekDemand(mondayISO);
                // Verdopple den Bedarf
                const doubledDemand = standardDemand.map(d => ({ ...d, needed: d.needed * 2 }));
                demand[mondayISO] = doubledDemand;
            });
            return { nurses: stressNurses, demand };
        case 'minimal':
            // Wenige Pflegekräfte, wenig Bedarf
            const minimalNurses = baseNurses.filter(n => n.active).slice(0, 4);
            mondays.forEach(monday => {
                const mondayISO = monday.monday.toISOString().split('T')[0];
                const standardDemand = createStandardWeekDemand(mondayISO);
                // Reduziere den Bedarf
                const reducedDemand = standardDemand.map(d => ({
                    ...d,
                    needed: Math.max(1, Math.floor(d.needed / 2))
                }));
                demand[mondayISO] = reducedDemand;
            });
            return { nurses: minimalNurses, demand };
        default:
            return createDemoDatabase();
    }
}
