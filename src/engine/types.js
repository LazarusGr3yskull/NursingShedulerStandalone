// TypeScript Types für Pflege-Kopilot Engine
// Portiert von Google Apps Script Code.gs

/**
 * @typedef {Object} Nurse
 * @property {string} email
 * @property {string} [nurse_id]
 * @property {string} name
 * @property {'PFK'|'PHK'|'PDL'|'stPDL'|'BrüK'|'HW'} role
 * @property {string} unit
 * @property {string[]} qualifications
 * @property {number} [desired_weekly_hours]
 * @property {number} [max_weekly_hours]
 * @property {number} [min_rest_hours]
 * @property {number} [max_night_shifts_week]
 * @property {number} [max_consecutive_days]
 * @property {string[]} preferred_shift_types
 * @property {string[]} preferred_units
 * @property {string} [office_from] - HH:MM format
 * @property {boolean} saturday_off
 * @property {boolean} only_fd - nur Frühdienst
 * @property {number} [max_sd_per_month] - max Spätdienste pro Monat
 * @property {string} [cert_BLS_until] - ISO date
 * @property {string} [cert_ACLS_until] - ISO date
 * @property {boolean} active
 * @property {string} [timestamp]
 */

/**
 * @typedef {Object} DemandRow
 * @property {string} date - ISO date
 * @property {'Früh'|'Spät'|'Nacht'} shift
 * @property {string} start_time - HH:MM
 * @property {string} end_time - HH:MM
 * @property {number} needed
 * @property {string[]} required_skill
 * @property {string[]} preferred_skills
 * @property {string} unit_name
 * @property {'normal'|'high'|'low'} priority
 * @property {number} break_minutes
 * @property {string} notes
 */

/**
 * @typedef {Object} RotaRow
 * @property {string} date - ISO date
 * @property {'Früh'|'Spät'|'Nacht'} shift
 * @property {number} slot
 * @property {string} nurse_email
 * @property {string} nurse_name
 * @property {boolean|'n/a'} skills_ok
 * @property {boolean} pref_match
 * @property {number} hours
 * @property {string} comment
 */

/**
 * @typedef {Object} ReportRow
 * @property {string} date - ISO date
 * @property {'Früh'|'Spät'|'Nacht'} shift
 * @property {number} slot
 * @property {string} required_skill
 * @property {string} unit
 * @property {string} reason
 */

/**
 * @typedef {Object} WeekResult
 * @property {number} assigned
 * @property {number} open
 * @property {RotaRow[]} rota
 * @property {ReportRow[]} report
 */

/**
 * @typedef {Object} WeekDemand
 * @property {string} monday - ISO date
 * @property {number} year
 * @property {number} week
 * @property {DemandRow[]} demand
 */

/**
 * @typedef {Object} MonthResult
 * @property {number} assigned
 * @property {number} open
 * @property {WeekResult[]} weeks
 */

// Export empty object to make this a module
export {};