# Diagnostik und Umgebung - Pflege-Kopilot Engine

**Version:** 1.0.0  
**Datum:** 2024-12-19  
**Typ:** Read-Only Audit System  

## Überblick

Dieses Dokument beschreibt die Umgebung und Kompatibilität des Logic Audit Systems für die Pflege-Kopilot Engine.

## System-Anforderungen

### Node.js & npm
- **Node.js:** >= 16.0.0 (empfohlen: >= 18.0.0)
- **npm:** >= 8.0.0
- **TypeScript:** >= 5.0.0
- **ts-node:** >= 10.9.2

### Betriebssystem
- **Windows:** 10/11 (getestet)
- **macOS:** 12+ (kompatibel)
- **Linux:** Ubuntu 20.04+ (kompatibel)

## Installation

### 1. Abhängigkeiten installieren
```bash
npm install
```

### 2. ts-node installieren (falls nicht vorhanden)
```bash
npm install -D ts-node
```

### 3. Audit-System testen
```bash
npm run audit:logic
```

## Verfügbare Scripts

### Haupt-Audit
```bash
npm run audit:logic
```
Führt den vollständigen Logic Audit durch:
- S1: Deterministischer Monats-Audit
- S2: Monte-Carlo Simulation (10 Läufe)
- Invarianten-Prüfung (I1-I10)
- Metriken-Berechnung
- CSV-Export

### Zusätzliche Checks
```bash
# Consistency Check (manuell)
ts-node --transpile-only scripts/logic-consistency.ts

# Fairness Check (manuell)
ts-node --transpile-only scripts/logic-fairness.ts
```

## Artefakte

### Generierte Dateien
- `docs/LOGIC_AUDIT.md` - Hauptbericht mit Ergebnissen
- `docs/LOGIC_SPEC.md` - Detaillierte Logik-Spezifikation
- `docs/audit/violations.csv` - Alle Regelverletzungen
- `docs/audit/coverage_by_week.csv` - Coverage-Metriken
- `docs/audit/consistency.csv` - Consistency-Issues
- `docs/audit/fairness_comparison.csv` - Fairness-Vergleich

### Testdaten
- `fixtures/nurses.demo.json` - 12 Test-Pflegekräfte
- `fixtures/config.json` - Engine-Konfiguration

## Engine-Import

### Defensive Imports
Das Audit-System verwendet defensive Imports mit Fallback-Funktionen:

```typescript
// Versuche Engine-Imports
try {
  const generator = require('../src/engine/generator');
  const demandTemplates = require('../src/engine/demandTemplates');
  // ... weitere Imports
} catch (error) {
  // Fallback-Funktionen
  console.error('Engine-Funktionen nicht verfügbar');
}
```

### Verfügbare Funktionen
- `generateForWeek(nurses, demand)` → `WeekResult`
- `createMonthDemandStandard(year, month)` → `DemandRow[]`
- `createRandomWeekDemand(mondayISO)` → `DemandRow[]`
- `mondaysCoveringMonth(year, month)` → `Array<{monday: Date}>`
- `nextMonth()` → `{year: number, month: number}`

## Fehlerbehandlung

### Häufige Probleme

#### 1. Engine-Funktionen nicht gefunden
```
❌ Fehler beim Importieren der Engine-Funktionen
```
**Lösung:** Prüfe ob `src/engine/` Verzeichnis existiert und kompiliert ist.

#### 2. ts-node nicht installiert
```
'ts-node' is not recognized as an internal or external command
```
**Lösung:** `npm install -D ts-node`

#### 3. TypeScript-Kompilierung fehlgeschlagen
```
Type error in scripts/logic-audit.ts
```
**Lösung:** Prüfe TypeScript-Konfiguration und Abhängigkeiten.

#### 4. Testdaten nicht gefunden
```
⚠️ Erstelle Fallback-Testdaten
```
**Lösung:** Prüfe ob `fixtures/nurses.demo.json` existiert.

### Debug-Modus

#### Verbose Logging aktivieren
```bash
DEBUG=* npm run audit:logic
```

#### Einzelne Checks ausführen
```bash
# Nur S1 (Deterministisch)
ts-node --transpile-only scripts/logic-audit.ts --scenario=s1

# Nur S2 (Monte-Carlo)
ts-node --transpile-only scripts/logic-audit.ts --scenario=s2
```

## Performance

### Erwartete Laufzeiten
- **S1 (Deterministisch):** 2-5 Sekunden
- **S2 (Monte-Carlo):** 10-30 Sekunden
- **Consistency Check:** 1-3 Sekunden
- **Fairness Check:** 5-15 Sekunden

### Speicherverbrauch
- **Basis:** ~50MB
- **Monte-Carlo:** ~100MB
- **Alle Checks:** ~150MB

## Kompatibilität

### Engine-Versionen
- **v1 (Standard):** Vollständig unterstützt
- **v2 (Geplant):** Grundsätzlich kompatibel

### Datenformate
- **Nurse-Interface:** Vollständig kompatibel
- **DemandRow-Interface:** Vollständig kompatibel
- **RotaRow-Interface:** Vollständig kompatibel

## Sicherheit

### Read-Only Modus
Das Audit-System ist vollständig read-only:
- Keine Änderungen an `src/` oder `electron/`
- Nur Lese-Zugriff auf Engine-Funktionen
- Generiert nur Berichte und CSVs

### Datenintegrität
- Keine Modifikation der Produktionsdaten
- Isolierte Testdaten in `fixtures/`
- Defensive Programmierung mit Fallbacks

## Wartung

### Regelmäßige Ausführung
```bash
# Täglich (empfohlen)
npm run audit:logic

# Wöchentlich (erweitert)
npm run audit:logic && ts-node scripts/logic-consistency.ts
```

### Updates
- Audit-Scripts sind versioniert
- Kompatibel mit Engine-Updates
- Fallback-Funktionen für neue Versionen

## Support

### Logs
- Alle Ausgaben werden in der Konsole angezeigt
- Fehler werden mit Exit-Codes gemeldet
- CSV-Export für detaillierte Analyse

### Exit-Codes
- `0`: Audit erfolgreich
- `1`: Audit fehlgeschlagen (Verletzungen gefunden)
- `2`: System-Fehler (Import, Konfiguration)

### Kontakt
Bei Problemen oder Fragen:
1. Prüfe dieses Dokument
2. Führe `npm run doctor` aus
3. Prüfe die generierten Logs
4. Kontaktiere das Entwicklungsteam

