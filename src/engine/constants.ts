// Konstanten für Pflege-Kopilot Engine
// Portiert von Google Apps Script Code.gs

export const TZ = 'Europe/Berlin';
export const DEFAULT_MIN_REST_HOURS = 12;
export const DEFAULT_MAX_CONSEC_DAYS = 7;

// Schicht-Zeiten
export const SHIFT_TIMES = {
  'Früh':  { start: '06:00', end: '14:00' },
  'Spät':  { start: '14:00', end: '22:00' },
  'Nacht': { start: '22:00', end: '08:00+1' }
} as const;

export const SHIFT_LENGTHS = { 
  'Früh': 8, 
  'Spät': 8, 
  'Nacht': 10 
} as const;

export const SHIFT_ORDER = ['Früh', 'Spät', 'Nacht'] as const;

// Rollen
export const ROLES = ['PFK', 'PHK', 'PDL', 'stPDL', 'BrüK', 'HW'] as const;

// Einheiten
export const UNITS = ['Tour', 'Office', 'Haushalt'] as const;

// Prioritäten
export const PRIORITIES = ['normal', 'high', 'low'] as const;

// Zertifikate
export const CERTIFICATES = ['BLS', 'ACLS'] as const;

// Header für verschiedene Tabellen
export const NURSES_HEADERS = [
  'email', 'nurse_id', 'name', 'role', 'unit', 'qualifications',
  'desired_weekly_hours', 'max_weekly_hours',
  'min_rest_hours', 'max_night_shifts_week', 'max_consecutive_days',
  'preferred_shift_types', 'preferred_units',
  'office_from', 'saturday_off', 'only_fd', 'max_sd_per_month',
  'cert_BLS_until', 'cert_ACLS_until', 'active', 'timestamp'
] as const;

export const DEMAND_HEADERS = [
  'date', 'shift', 'start_time', 'end_time', 'needed', 'required_skill',
  'preferred_skills', 'unit_name', 'priority', 'break_minutes', 'notes'
] as const;

export const ROTA_HEADERS = [
  'date', 'shift', 'slot', 'nurse_email', 'nurse_name', 'skills_ok',
  'pref_match', 'hours', 'comment'
] as const;

export const REPORT_HEADERS = [
  'date', 'shift', 'slot', 'required_skill', 'unit', 'reason'
] as const;





