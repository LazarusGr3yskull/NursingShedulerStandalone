# 3-Jahres-Simulation Bericht

## Setup & Konfiguration

- **Seed**: 12345
- **Simulationsdauer**: 36 Monate
- **Start**: 2026-01
- **Demand Growth**: 6% pro Jahr
- **Sick Rate**: 2.5% pro Woche
- **Turnover**: 12% pro Jahr
- **Recertification**: 70% pro Quartal

## Jahresübersicht

| Jahr | Coverage % | Violations/100 | Fairness StdAbw | Night Gini | Staff Events |
|------|------------|----------------|-----------------|------------|--------------|
| 2025 | 100.0 | 0.00 | 324.3 | 0.000 | 20 |
| 2026 | 82.2 | 17.71 | 353.5 | 0.000 | 20 |
| 2027 | 74.7 | 25.37 | 354.7 | 0.000 | 20 |
| 2028 | 66.1 | 33.90 | 385.0 | 0.000 | 20 |

## Monatliche Details

### Coverage Entwicklung
```
Monat | Coverage% | Assigned | Open | Violations
------|-----------|----------|------|-----------
2025-01 | 100.0 | 353 | 0 | 0
2025-02 | 100.0 | 351 | 0 | 0
2025-03 | 100.0 | 352 | 0 | 0
2026-04 | 92.9 | 326 | 25 | 25
2026-05 | 92.9 | 328 | 25 | 25
2026-06 | 92.9 | 392 | 30 | 30
2026-07 | 78.7 | 277 | 75 | 75
2026-08 | 78.7 | 277 | 75 | 75
2026-09 | 78.8 | 278 | 75 | 75
2026-10 | 78.6 | 276 | 75 | 75
2026-11 | 78.6 | 330 | 90 | 90
2026-12 | 78.8 | 279 | 75 | 75
2026-13 | 78.6 | 276 | 75 | 75
2026-14 | 78.6 | 331 | 90 | 90
2026-15 | 78.7 | 277 | 75 | 75
2027-16 | 78.6 | 276 | 75 | 75
2027-17 | 78.7 | 222 | 60 | 60
2027-18 | 78.7 | 277 | 75 | 75
2027-19 | 78.7 | 277 | 75 | 75
2027-20 | 78.7 | 333 | 90 | 90
2027-21 | 78.8 | 278 | 75 | 75
2027-22 | 78.7 | 277 | 75 | 75
2027-23 | 78.7 | 333 | 90 | 90
2027-24 | 66.8 | 251 | 125 | 125
2027-25 | 66.9 | 253 | 125 | 125
2027-26 | 66.8 | 252 | 125 | 125
2027-27 | 66.8 | 251 | 125 | 125
2028-28 | 66.7 | 301 | 150 | 150
2028-29 | 66.8 | 252 | 125 | 125
2028-30 | 66.8 | 252 | 125 | 125
2028-31 | 66.8 | 251 | 125 | 125
2028-32 | 66.9 | 253 | 125 | 125
2028-33 | 66.8 | 251 | 125 | 125
2028-34 | 66.8 | 302 | 150 | 150
2028-35 | 66.8 | 252 | 125 | 125
2028-36 | 60.1 | 226 | 150 | 150
```

## Trends & Interpretation

### Coverage Trend
- ⚠️ Coverage verschlechtert sich um 33.9% über den Zeitraum

### Saisonalität
- **Sommer (Juli/August)**: Höchste Nachfrage durch Saisonalitätsfaktoren
- **Winter**: Reduzierte Nachfrage

### Staff Dynamics
- **Einstellungen**: 18 neue Mitarbeiter
- **Kündigungen**: 5 Mitarbeiter
- **Krankheitsfälle**: 11 temporäre Ausfälle
- **Zertifikatsverlängerungen**: 7 Reaktivierungen

## Artefakte

- **Monatliche Metriken**: `docs/audit/sim3y_monthly.csv`
- **Verletzungen**: `docs/audit/sim3y_violations.csv`
- **Stunden pro Mitarbeiter**: `docs/audit/sim3y_hours_by_nurse.csv`
- **Personalereignisse**: `docs/audit/sim3y_staff_events.csv`

## Reproduktion

```bash
npm run audit:sim3y
```

---
*Generiert am 2025-09-21*
