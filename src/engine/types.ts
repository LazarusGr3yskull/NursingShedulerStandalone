// TypeScript Types für Pflege-Kopilot Engine
// Portiert von Google Apps Script Code.gs

export interface Nurse {
  email: string;
  nurse_id?: string;
  name: string;
  role: 'PFK' | 'PHK' | 'PDL' | 'stPDL' | 'BrüK' | 'HW';
  unit: string;
  qualifications: string[];
  desired_weekly_hours?: number;
  max_weekly_hours?: number;
  min_rest_hours?: number;
  max_night_shifts_week?: number;
  max_consecutive_days?: number;
  preferred_shift_types: string[];
  preferred_units: string[];
  office_from?: string; // HH:MM format
  saturday_off: boolean;
  only_fd: boolean; // nur Frühdienst
  max_sd_per_month?: number; // max Spätdienste pro Monat
  cert_BLS_until?: string; // ISO date
  cert_ACLS_until?: string; // ISO date
  active: boolean;
  timestamp?: string;
}

export interface DemandRow {
  date: string; // ISO date
  shift: 'Früh' | 'Spät' | 'Nacht';
  start_time: string; // HH:MM
  end_time: string; // HH:MM
  needed: number;
  required_skill: string[];
  preferred_skills: string[];
  unit_name: string;
  priority: 'normal' | 'high' | 'low';
  break_minutes: number;
  notes: string;
}

export interface AssignmentMeta {
  id: string;                 // stable uuid
  source: 'auto' | 'manual' | 'swap';
  createdAt: string;          // ISO
  updatedAt?: string;         // ISO
  audit?: string;             // z.B. Grund/Kommentar
}

export interface RotaRow {
  date: string; // ISO date
  shift: 'Früh' | 'Spät' | 'Nacht';
  slot: number;
  nurse_email: string;
  nurse_name: string;
  skills_ok: boolean | 'n/a';
  pref_match: boolean;
  hours: number;
  comment: string;
  meta?: AssignmentMeta;      // Optional metadata for tracking
}

export interface ReportRow {
  date: string; // ISO date
  shift: 'Früh' | 'Spät' | 'Nacht';
  slot: number;
  required_skill: string;
  unit: string;
  reason: string;
}

export interface WeekResult {
  assigned: number;
  open: number;
  rota: RotaRow[];
  report: ReportRow[];
}

export interface WeekDemand {
  monday: string; // ISO date
  year: number;
  week: number;
  demand: DemandRow[];
}

export interface MonthResult {
  assigned: number;
  open: number;
  weeks: WeekResult[];
}





