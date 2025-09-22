# Pflege-Kopilot Standalone

Eine Desktop-Anwendung für die automatisierte Dienstplanung in Pflegeeinrichtungen. Portiert von Google Apps Script zu einer eigenständigen Electron-App.

## 🚀 Schnellstart

### Voraussetzungen

- **Node.js** 18+ ([Download](https://nodejs.org/))
- **npm** (kommt mit Node.js)
- **Git** (optional, für Entwicklung)

### Installation

```bash
# Repository klonen (oder ZIP entpacken)
git clone <repository-url>
cd KaunAiNursingStandalone

# Abhängigkeiten installieren
npm install
```

### Entwicklung starten

```bash
# Entwicklungsserver starten (Vite + Electron)
npm run dev
```

Die App öffnet sich automatisch in einem Electron-Fenster.

## 🎨 Design & Animation

### UI-Features

Die App verfügt über ein modernes, Apple-inspiriertes Design mit:

- **Design-Tokens**: Konsistente Farben, Schriften und Abstände
- **QuantumField Background**: GPU-beschleunigter WebGL-Hintergrund mit subtiler Quantenfeld-Animation
- **Responsive Design**: Automatische Anpassung an verschiedene Bildschirmgrößen
- **Barrierefreiheit**: Unterstützung für `prefers-reduced-motion` und `prefers-color-scheme`
- **Performance-Monitoring**: Automatische FPS-Überwachung und Animation-Optimierung

### QuantumField Background

Ein subtiler, GPU-basierter Hintergrund mit "Quantenfeld"-Ästhetik:

- **WebGL-beschleunigt**: Nutzt WebGL für flüssige Animationen
- **Automatischer Fallback**: CSS-Gradient bei fehlendem WebGL oder reduzierten Animationen
- **Konfigurierbar**: Intensität, Geschwindigkeit und Deckkraft über Flags steuerbar
- **Performance-sicher**: Automatische Deaktivierung bei schlechter Performance
- **Reduzierte Bewegung**: Respektiert `prefers-reduced-motion` Einstellungen

### Animation steuern

- **Feature-Flag**: `enableQuantumField` in `src/config/flags.ts`
- **Automatische Deaktivierung**: Bei fehlendem WebGL oder schlechter Performance
- **Reduzierte Bewegung**: Respektiert System-Einstellungen für reduzierte Animationen

### Performance-Hinweise

- Animationen nutzen nur leichte CSS-Effekte (Opacity, Filter, Background-Position)
- Bei Laptops < 2018: Animationen ggf. manuell deaktivieren
- FPS-Anzeige im Debug-Panel (Ctrl+`) verfügbar

## 🚀 Schnellstart (Windows)

### 1. Installation
```bash
npm install
```

### 2. Diagnose (optional)
```bash
npm run doctor
```
→ System-Check und Problemdiagnose

### 3. App starten
```bash
npm run dev
```
→ Electron-Fenster öffnet sich automatisch

### 4. Bei Problemen
```bash
npm run reset
```
→ Kompletter Reset (node_modules + cache)

## 📋 App-Nutzung

### 5. Demo-Daten laden
1. **Tab "Pflegekräfte"** → Button **"Demo laden"** klicken
2. → 12 Demo-Pflegekräfte werden geladen (verschiedene Rollen, Flags, Zertifikate)

### 6. Bedarf planen
1. **Tab "Bedarf"** → Monat auswählen
2. **Monats-Buttons**: "Monat (Standard)" oder "Monat (Random)" für ganzen Monat
3. **Wochen-Buttons**: Einzelne Wochen bearbeiten
4. → Standard-Bedarfsvorlage wird erstellt

### 7. Dienstplan generieren
1. **Tab "Generieren"** → Button **"Dienstplan für nächsten Monat erzeugen"** klicken
2. → Automatische Zuweisung basierend auf Regeln
3. → Statistiken werden angezeigt (Zuweisungen, offene Slots)

### 8. Manuelle Zuweisung (NEU!)
1. **Tab "Rota"** → Woche auswählen
2. Bei offenen Slots: **"+ Zuweisen"** klicken
3. Pflegekraft auswählen → **Dry-Run-Prüfung**
4. Bei grünem Ergebnis: **"Zuweisen"** bestätigen
5. Bei rotem Ergebnis: Konkrete Gründe anzeigen

### 9. Berichte anzeigen
1. **Tab "Berichte"** → Dienstplan-Übersicht anzeigen
2. Button **"Alle als CSV"** → Datei herunterladen
3. Wechsel zwischen "Dienstplan" und "Offene Slots"

### 10. Debug-Panel (NEU!)
1. **Ctrl+~** drücken → Debug-Panel öffnen
2. Live-Logs anzeigen, filtern, analysieren
3. **Ctrl+~** erneut → Panel schließen

### 11. Datenbank-Pfad
- **Windows:** `%APPDATA%/Pflege-Kopilot/pk-db.json`
- **macOS:** `~/Library/Application Support/Pflege-Kopilot/pk-db.json`
- **Linux:** `~/.config/Pflege-Kopilot/pk-db.json`

### 12. Installer erstellen
```bash
npm run dist
```
→ Installer wird unter `release/` erstellt

### Produktions-Build

```bash
# Renderer bauen
npm run build

# Electron-App packen
npm run dist
```

Der Installer wird unter `release/` erstellt.

## 📋 Funktionen

### 👥 Pflegekräfte verwalten
- CRUD-Operationen für Pflegekräfte
- Rollen: PFK, PHK, PDL, stPDL, BrüK, HW
- Qualifikationen und Zertifikate (BLS, ACLS)
- Arbeitszeit-Präferenzen und Limits
- Demo-Daten verfügbar

### 📋 Schichtbedarf planen
- Wochenansicht für Bedarfsplanung
- Standard-Templates (Eldebna-Defaults)
- Zufalls-Bedarf für Stress-Tests
- In-place-Bearbeitung
- Monatsübersicht

### ⚙️ Dienstplan generieren
- Automatische Zuweisung basierend auf Regeln
- Berücksichtigung von:
  - Ruhezeiten (min. 12h)
  - 1 Schicht pro Tag
  - Nachtlimit pro Woche
  - Aufeinanderfolgende Arbeitstage (max. 7)
  - PDL/stPDL nur Office (außer "emergency")
  - Samstags-Frei / Nur Frühdienst
  - Zertifikat-Gültigkeit
- Scoring-System für faire Verteilung

### 📊 Berichte und Export
- Dienstplan-Übersicht (Rota)
- Offene Slots-Report
- CSV-Export für alle Daten
- Statistiken und Erfolgsraten

## 🏗️ Architektur

### Engine (Pure TypeScript)
- `src/engine/types.ts` - TypeScript-Definitionen
- `src/engine/constants.ts` - Konstanten und Konfiguration
- `src/engine/dateFns.ts` - Datumsfunktionen
- `src/engine/rules.ts` - Geschäftsregeln
- `src/engine/demandTemplates.ts` - Bedarfsvorlagen
- `src/engine/generator.ts` - Zuweisungslogik

### React UI
- `src/app/App.tsx` - Hauptkomponente mit Tab-Navigation
- `src/pages/` - Seitenkomponenten (Nurses, Demand, Generate, Reports)

### Store & Persistenz
- `src/store/db.ts` - Datenbank-Wrapper
- `src/store/seedDemo.ts` - Demo-Daten
- `electron/main.js` - Electron-Hauptprozess mit IPC
- `electron/preload.js` - Sichere API-Brücke

## 📁 Datenbank

Die App speichert alle Daten lokal in einer JSON-Datei:

**Windows:** `%APPDATA%/Pflege-Kopilot/pk-db.json`  
**macOS:** `~/Library/Application Support/Pflege-Kopilot/pk-db.json`  
**Linux:** `~/.config/Pflege-Kopilot/pk-db.json`

### Datenstruktur

```json
{
  "nurses": [...],
  "demand": {
    "2024-01-01": [...],
    "2024-01-08": [...]
  },
  "config": {
    "timezone": "Europe/Berlin",
    "minRestHours": 12,
    "maxConsecutiveDays": 7
  },
  "lastRota": {...},
  "lastReport": {...},
  "metadata": {...}
}
```

## 🔧 Konfiguration

### Schichtzeiten
```typescript
const SHIFT_TIMES = {
  'Früh':  { start: '06:00', end: '14:00' },
  'Spät':  { start: '14:00', end: '22:00' },
  'Nacht': { start: '22:00', end: '08:00+1' }
};
```

### Regeln
- **Ruhezeit:** Mindestens 12 Stunden zwischen Schichten
- **1 Schicht/Tag:** Maximal eine Schicht pro Tag
- **Nachtlimit:** Konfigurierbar pro Pflegekraft
- **Consecutive:** Maximal 7 aufeinanderfolgende Arbeitstage
- **PDL Office:** PDL/stPDL nur im Büro (außer "emergency")
- **Samstags-Frei:** Konfigurierbar pro Pflegekraft
- **Nur Frühdienst:** Konfigurierbar pro Pflegekraft
- **Zertifikate:** BLS/ACLS-Gültigkeit wird geprüft

## 🐛 Troubleshooting

### Automatische Diagnose
```bash
npm run doctor
```
→ System-Check und Problemdiagnose

### Kompletter Reset
```bash
npm run reset
```
→ Löscht node_modules, cache und installiert neu

### Port 5173 belegt
```bash
# Prozess finden
netstat -ano | findstr :5173

# Prozess beenden (PID aus netstat)
taskkill /PID <PID> /F

# Oder anderen Port verwenden
# vite.config.ts: server: { port: 5174 }
```

### Electron nicht gefunden
```bash
# Lokal installieren
npm install electron

# Oder npx verwenden (bereits im Script)
npx electron --version
```

### OneDrive-Probleme
**Warnung:** Projekt liegt in OneDrive-Ordner!
- **Problem:** Performance-Probleme, Sync-Konflikte
- **Lösung:** Projekt in lokalen Ordner verschieben
- **Empfohlen:** `C:\dev\KaunAiNursingStandalone`

### Node-gyp Fehler (Windows)
```bash
# Visual Studio Build Tools installieren
npm install --global windows-build-tools

# Oder mit Chocolatey
choco install visualstudio2019buildtools
```

### Datenbank-Reset
```bash
# Datenbank löschen (App schließen vorher!)
# Windows
del "%APPDATA%\Pflege-Kopilot\pk-db.json"

# macOS
rm "~/Library/Application Support/Pflege-Kopilot/pk-db.json"

# Linux
rm "~/.config/Pflege-Kopilot/pk-db.json"
```

### Performance-Probleme
- Große Datenmengen (>1000 Pflegekräfte) können langsam werden
- Regelmäßig Datenbank-Backup erstellen
- Bei Problemen: Demo-Daten laden und testen

## 📝 Entwicklung

### Projekt-Struktur
```
src/
├── engine/           # Pure TypeScript Engine
├── app/             # React App-Komponenten
├── pages/           # Seiten-Komponenten
└── store/           # Datenbank & Demo-Daten

electron/
├── main.js          # Electron Hauptprozess
└── preload.js       # IPC-Brücke

dist-renderer/       # Vite Build-Output
release/             # Electron Builder Output
```

### Scripts
```bash
npm run dev          # Entwicklung (Vite + Electron)
npm run build        # Renderer bauen
npm run build:electron # Electron TypeScript kompilieren
npm run pack         # App packen (ohne Installer)
npm run dist         # Installer erstellen

# Tests (NEU!)
npm run qa:unit      # Unit Tests (Einzelfunktionen)
npm run qa:smoke     # Smoke Tests (Grundfunktionen)
npm run qa:planner   # Planner Tests (Monats-Planung)
npm run qa:e2e       # E2E Tests (Komplette Workflows)
npm run qa:all       # Alle Tests ausführen
npm run logs:coverage # Log-Coverage prüfen
```

### Code-Style
- TypeScript für alle neuen Dateien
- React Hooks für State-Management
- Funktionale Komponenten
- Deutsche UI-Texte
- Englische Code-Kommentare

## 🤝 Beitragen

1. Fork des Repositories
2. Feature-Branch erstellen (`git checkout -b feature/AmazingFeature`)
3. Änderungen committen (`git commit -m 'Add some AmazingFeature'`)
4. Branch pushen (`git push origin feature/AmazingFeature`)
5. Pull Request erstellen

## 📄 Lizenz

Dieses Projekt steht unter der MIT-Lizenz. Siehe `LICENSE` für Details.

## 🙏 Danksagungen

- Portiert von Google Apps Script "Pflege-Kopilot"
- Basierend auf Eldebna-Dienstplanungslogik
- Verwendet Electron, Vite, React und TypeScript

---

**Hinweis:** Diese App ist für den internen Gebrauch in Pflegeeinrichtungen entwickelt worden. Bitte testen Sie alle Funktionen gründlich vor dem produktiven Einsatz.
