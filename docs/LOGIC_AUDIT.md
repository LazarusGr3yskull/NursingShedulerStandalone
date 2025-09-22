# Logic Audit Bericht - Pflege-Kopilot Engine

**Datum:** 2025-09-21  
**Version:** 1.0.0  
**Engine-Mode:** v1 (Standard) - Simplified Fallback  

## Überblick

Dieser Bericht dokumentiert die Ergebnisse der umfassenden Logik-Verifikation der Pflege-Kopilot Engine.

### Szenarien
- **S1 (Deterministisch):** Standard-Monats-Demand

## Invarianten-Checkliste

| Invariante | Beschreibung | S1 | Total |
|------------|--------------|----|-------|
| I1 | 1 Schicht/Person/Tag | 0 | 0 |
| I2 | Ruhezeit ≥ 12h | 0 | 0 |

## Metriken

### S1 (Deterministisch)
- **Zugewiesen:** 0
- **Offen:** 375
- **Coverage:** 0.0%
- **Fairness StdDev:** NaNh
- **RMSE vs. Soll:** 29.94h
- **Schicht-Präferenz:** 0.0%
- **Unit-Präferenz:** 0.0%

## Reproduktion

```bash
npm run audit:logic
```

## Artefakte

- `docs/audit/violations.csv` - Alle Regelverletzungen
- `docs/LOGIC_SPEC.md` - Detaillierte Logik-Spezifikation

## Hinweise

⚠️ **Simplified Mode:** Dieses Audit verwendet Fallback-Implementierungen ohne Engine-Imports.
Für vollständige Funktionalität sollten die Engine-Module kompiliert und verfügbar sein.
