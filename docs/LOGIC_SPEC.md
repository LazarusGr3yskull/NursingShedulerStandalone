# Logik-Spezifikation Pflege-Kopilot Engine

**Version:** 1.0.0  
**Datum:** 2024-12-19  
**Engine-Mode:** v1 (Standard)  

## Überblick

Das Pflege-Kopilot System ist eine TypeScript/Electron-basierte Anwendung zur automatischen Dienstplanung für Pflegeeinrichtungen. Die Engine verwendet eine heuristische Optimierung mit regelbasierten Constraints.

## Kern-Konstanten

### Standardwerte
- **Minimale Ruhezeit:** 12 Stunden (DEFAULT_MIN_REST_HOURS)
- **Maximale aufeinanderfolgende Tage:** 7 Tage (DEFAULT_MAX_CONSEC_DAYS)
- **Zeitzone:** Europe/Berlin

### Schicht-Definitionen
| Schicht | Start | Ende | Länge | Pause |
|---------|-------|------|-------|-------|
| Früh    | 06:00 | 14:00 | 8h    | 30min |
| Spät    | 14:00 | 22:00 | 8h    | 30min |
| Nacht   | 22:00 | 08:00+1 | 10h  | 60min |

## Rollen und Hierarchie

### Verfügbare Rollen
1. **PFK** - Pflegefachkraft
2. **PHK** - Pflegehelfer/in
3. **PDL** - Pflegedienstleitung
4. **stPDL** - stellvertretende PDL
5. **BrüK** - Bürokraft
6. **HW** - Hauswirtschaft

### Einheiten
- **Tour** - Pflegetour (PFK, PHK)
- **Office** - Büro (PDL, stPDL, BrüK)
- **Haushalt** - Hauswirtschaft (HW)

## Regeln und Constraints

### I1: Eine Schicht pro Person pro Tag
- **Regel:** Jede Pflegekraft kann maximal eine Schicht pro Tag arbeiten
- **Implementierung:** `checkOneShiftPerDay()`
- **Toleranz:** 0% (Hard Constraint)

### I2: Ruhezeit zwischen Schichten
- **Regel:** Mindestens 12 Stunden Ruhezeit zwischen Schichtende und nächstem Schichtbeginn
- **Implementierung:** `checkRestTime()`
- **Sonderfall:** "Früh nach Nacht" am Folgetag verboten
- **Toleranz:** 0% (Hard Constraint)

### I3: Maximale aufeinanderfolgende Arbeitstage
- **Regel:** Maximal 7 aufeinanderfolgende Arbeitstage
- **Implementierung:** `checkConsecutiveDays()`
- **Override:** Pro Nurse individuell via `max_consecutive_days`
- **Toleranz:** 0% (Hard Constraint)

### I4: Nachtlimit pro Woche
- **Regel:** Begrenzte Anzahl von Nachtdiensten pro Woche
- **Implementierung:** `checkNightLimit()`
- **Default:** 999 (praktisch unbegrenzt)
- **Override:** Pro Nurse via `max_night_shifts_week`

### I5: PDL/stPDL nur Office
- **Regel:** PDL und stPDL arbeiten nur in Office-Einheiten
- **Implementierung:** `checkPDLOfficeOnly()`
- **Ausnahme:** Wenn `notes` "emergency" enthält
- **Office-Fenster:** Prüfung via `office_from` Zeit
- **Toleranz:** 0% (Hard Constraint)

### I6: Samstags-Frei Flag
- **Regel:** `saturday_off = true` → Keine Arbeit am Samstag
- **Implementierung:** `checkSaturdayOff()`
- **Toleranz:** 0% (Hard Constraint)

### I7: Nur Frühdienst Flag
- **Regel:** `only_fd = true` → Nur Frühdienste
- **Implementierung:** `checkOnlyFD()`
- **Toleranz:** 0% (Hard Constraint)

### I8: Zertifikate gültig
- **Regel:** BLS/ACLS Zertifikate müssen am Einsatztag gültig sein
- **Implementierung:** `certValid()`
- **Prüfung:** `cert_BLS_until`, `cert_ACLS_until` vs. Schichtdatum
- **Toleranz:** 0% (Hard Constraint)

### I9: Wochenstunden-Limit
- **Regel:** Maximal `max_weekly_hours` pro Woche
- **Implementierung:** `checkWeeklyHours()`
- **Default:** Unbegrenzt (wenn nicht gesetzt)
- **Toleranz:** 0% (Hard Constraint)

### I10: Spätdienst-Limit pro Monat
- **Regel:** `max_sd_per_month` begrenzt Spätdienste
- **Implementierung:** `checkLateShiftLimit()`
- **Aktuell:** Max 1 Spätdienst pro Woche wenn Limit gesetzt
- **Toleranz:** 0% (Hard Constraint)

## Scoring-Heuristik

### Kandidaten-Bewertung (niedrigere Scores = besser)

1. **Wunschstunden-Auffüllung** (höchste Priorität)
   - Score: `-(hoursNeeded * 0.5)`
   - Je mehr Stunden fehlen, desto besser die Bewertung

2. **Präferenzen**
   - Schicht-Präferenz: `-1.0`
   - Unit-Match: `-0.5`

3. **Arbeitslast-Ausgleich**
   - Aktuelle Stunden: `+(currentHours / 20)`
   - Arbeitstage diese Woche: `+(workDaysThisWeek * 0.1)`

4. **Schicht-spezifische Ausgleichung**
   - Nacht: `+(nightCount * 0.2)`
   - Spät: `+(lateCount * 0.1)`

## Bedarfsvorlagen

### Standard-Woche (Eldebna-Defaults)
- **PFK Früh:** 2 (Mo-Fr), 1 (Wochenende)
- **PHK Früh:** 3 (Mo-Fr), 2 (Wochenende)
- **PHK Spät:** 2 (täglich)
- **HW Früh:** 2 (Mo-Fr)
- **Office:** 1 PDL + 1 stPDL + 2 BrüK (Mo-Fr)

### Zufalls-Woche (Stress-Test)
- Variable Bedarfe mit Random-Faktoren
- Optional Nacht an 2-3 Tagen/Woche
- Variable BrüK-Anzahl

## Datenstrukturen

### Nurse Interface
```typescript
interface Nurse {
  email: string;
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
  only_fd: boolean;
  max_sd_per_month?: number;
  cert_BLS_until?: string; // ISO date
  cert_ACLS_until?: string; // ISO date
  active: boolean;
}
```

### DemandRow Interface
```typescript
interface DemandRow {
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
```

## Engine-Funktionen

### Hauptfunktionen
- `generateForWeek(nurses, demand)` → `WeekResult`
- `generateForMonth(nurses, monthDemand)` → `MonthResult`
- `createStandardWeekDemand(mondayISO)` → `DemandRow[]`
- `createRandomWeekDemand(mondayISO)` → `DemandRow[]`
- `createMonthDemandStandard(year, month)` → `DemandRow[]`

### Validierung
- `validateNurse(nurse)` → `string[]`
- `validateDemandRow(row)` → `string[]`
- `checkAllRules(nurse, demand, state)` → `boolean`

### Hilfsfunktionen
- `findCandidates(nurses, demand, state)` → `Candidate[]`
- `selectBestCandidate(candidates, demand, state)` → `Candidate`
- `getReasonForOpenSlot(nurses, demand, state)` → `string`

## Konfiguration

### Datenbank-Config
```typescript
interface Config {
  timezone: string;        // "Europe/Berlin"
  minRestHours: number;    // 12
  maxConsecutiveDays: number; // 7
}
```

### Engine-Modi
- **v1 (Standard):** Aktuelle Implementierung
- **v2 (Geplant):** Erweiterte Optimierung (nicht implementiert)

## Bekannte Limitationen

1. **Monte-Carlo:** Keine native Monte-Carlo Simulation
2. **Tie-Breaker:** Einfache Score-basierte Auswahl
3. **Fairness:** Keine explizite Gini-Koeffizient Berechnung
4. **Coverage:** Basis-Coverage ohne erweiterte Metriken
5. **Präferenzen:** Nur binäre Präferenz-Matches

## Reproduzierbarkeit

### Seeds
- Zufalls-Bedarf: Deterministisch via `Math.random()` (nicht seedbar)
- Nurse-Daten: Statische Testdaten
- Datum: ISO-Format (YYYY-MM-DD)

### Debugging
- Umfangreiches Logging via `debugLogger`
- Performance-Tracking
- Function-Call-Tracking
