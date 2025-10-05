# Fail-Safe Guard System

## Overview

The Fail-Safe Guard System provides a comprehensive safety net for the Pflege-Kopilot application, ensuring that only tested and approved changes are applied to the codebase. This system protects critical components while enabling controlled, safe development workflows.

## Core Principles

1. **Read-Only First**: All changes must be created as patches before application
2. **No Smash**: No file deletions or large refactors without patch preview
3. **Critical Path Protection**: Core engine and store changes require explicit approval
4. **Feature Flags**: New logic must be behind configurable flags
5. **Schema Versioning**: Data structure changes require version bumps and migrations
6. **Guard Checks**: All changes must pass comprehensive validation before application

## Protected Areas

### Critical Paths (Require Explicit Approval)
- `src/engine/**` - Core scheduling and planning logic
- `src/store/db.ts` - Database schema and operations
- `electron/**` - Electron main process and configuration

### Flagged Areas (Require Feature Flags)
- `src/engine/**` - All engine changes
- `src/store/**` - All store changes

### Allowed Areas (Standard Changes)
- `src/ui/**` - User interface components
- `src/app/**` - Application logic
- `src/pages/**` - Page components
- `src/lib/**` - Utility functions
- `scripts/**` - Build and development scripts
- `docs/**` - Documentation

## Workflow

### 1. Initialization
```bash
npm run guard:init
```
Creates the first snapshot and establishes the guard system.

### 2. Making Changes
```bash
# Create a patch for your changes
npm run guard:make-patch "description of changes"

# Check if changes are safe
npm run guard:check

# Apply changes (only if checks pass)
npm run guard:apply
```

### 3. Emergency Restore
```bash
# Restore to latest snapshot
npm run guard:restore

# Restore to specific snapshot
npm run guard:restore backup-2024-01-15T10-30-00
```

## Configuration

The guard system is configured via `failsafe.config.json`:

```json
{
  "protectedPaths": ["src/engine/**", "src/store/db.ts", "electron/**"],
  "allowedPaths": ["src/ui/**", "src/app/**", "src/pages/**", "src/lib/**", "scripts/**", "docs/**"],
  "requireFeatureFlagFor": ["src/engine/**", "src/store/**"],
  "schemaVersionFile": "src/store/schemaVersion.ts",
  "tests": {
    "smoke": "ts-node --transpile-only scripts/qa-smoke.ts",
    "planner": "ts-node --transpile-only scripts/qa-planner.ts",
    "e2e": "ts-node --transpile-only scripts/qa-e2e.ts"
  },
  "maxChangedFiles": 20,
  "maxDiffLines": 500
}
```

## Feature Flags

Feature flags are managed in `src/config/flags.ts`:

```typescript
export const flags = {
  plannerRulesMode: 'v1' as 'v1' | 'v2',
  enableNewUI: true,
  enableAdvancedScheduling: false,
  // ... more flags
} as const;
```

### Using Feature Flags
```typescript
import { flags } from '../config/flags';

if (flags.enableAdvancedScheduling) {
  // New feature code
} else {
  // Fallback code
}
```

## Schema Versioning

Database schema changes require version bumps and migrations:

### 1. Update Schema Version
```typescript
// src/store/schemaVersion.ts
export const schemaVersion = 2; // Increment from 1
```

### 2. Create Migration
```typescript
// src/store/migrations/v1_to_v2.ts
export function migrateV1ToV2(data: any): any {
  // Transform data from v1 to v2
  return {
    ...data,
    newField: 'defaultValue'
  };
}
```

## Guard Checks

The system performs comprehensive checks before applying changes:

### 1. Protected Path Validation
- Ensures no unauthorized changes to critical areas
- Verifies feature flags for flagged areas

### 2. Schema Validation
- Checks schema version increments
- Validates migration files exist

### 3. Test Execution
- Runs smoke tests
- Executes planner tests
- Performs end-to-end tests

### 4. Change Scope Analysis
- Warns about large changes
- Validates change scope

## Patch System

### Creating Patches
```bash
npm run guard:make-patch "Add new scheduling algorithm" high
```

This creates:
- `patches/YYYYMMDD-HHMM-description.diff` - Unified diff
- `patches/YYYYMMDD-HHMM-description.md` - Patch information

### Patch Information
Each patch includes:
- Description and rationale
- Risk assessment (low/medium/high)
- Affected areas and files
- Testing considerations
- Rollback plan

## Snapshots

### Automatic Snapshots
- Created before applying patches
- Created after successful patch application
- Tagged in Git (if repository)

### Manual Snapshots
```bash
npm run guard:snapshot
```

### Snapshot Management
- Stored in `backups/` directory
- Compressed using gzip
- Include metadata and Git tags

## Emergency Procedures

### 1. Restore Latest Snapshot
```bash
npm run guard:restore
```

### 2. Restore Specific Snapshot
```bash
npm run guard:restore backup-2024-01-15T10-30-00
```

### 3. List Available Snapshots
```bash
ls backups/
```

## Best Practices

### 1. Always Use Patches
- Never apply changes directly
- Always create patches first
- Review patches before applying

### 2. Test Before Apply
- Run `guard:check` before applying
- Fix issues before proceeding
- Don't force unsafe changes

### 3. Use Feature Flags
- Gate new features behind flags
- Enable gradual rollouts
- Easy rollback if needed

### 4. Incremental Changes
- Keep changes small and focused
- One feature per patch
- Clear descriptions and rationale

### 5. Regular Snapshots
- Create snapshots before major changes
- Keep multiple snapshots
- Document snapshot purposes

## Troubleshooting

### Common Issues

#### 1. Protected Path Violations
```
Error: Protected paths modified: src/engine/scheduler.ts
```
**Solution**: Use feature flags or get explicit approval

#### 2. Schema Version Issues
```
Error: Schema version increased but migration not found
```
**Solution**: Create migration file in `src/store/migrations/`

#### 3. Test Failures
```
Error: qa:smoke test failed
```
**Solution**: Fix failing tests before applying changes

#### 4. Large Changes
```
Warning: Too many changed files: 25 > 20
```
**Solution**: Break changes into smaller patches

### Recovery Procedures

#### 1. Patch Application Failed
- Check `docs/GUARD_REPORT.md` for details
- Fix issues and retry
- Use `guard:restore` if needed

#### 2. Corrupted State
- Restore from latest snapshot
- Recreate patches if necessary
- Contact system administrator

#### 3. Git Issues
- Guard system works without Git
- Git tags are optional
- Focus on snapshot restoration

## Monitoring and Reporting

### Guard Reports
- Generated in `docs/GUARD_REPORT.md`
- Include check results and details
- Updated with each guard operation

### Logging
- All operations logged
- Timestamps and details
- Error tracking and debugging

### Metrics
- Change frequency and scope
- Test pass rates
- Snapshot usage

## Integration

### CI/CD Integration
```yaml
# GitHub Actions example
- name: Run Guard Checks
  run: npm run guard:check
```

### Pre-commit Hooks
```bash
# .git/hooks/pre-commit
#!/bin/bash
npm run guard:check
```

### IDE Integration
- Use guard scripts in VS Code tasks
- Configure build processes
- Set up debugging workflows

## Security Considerations

### Access Control
- Guard scripts require appropriate permissions
- Snapshot files should be protected
- Patch files contain sensitive information

### Backup Security
- Snapshots include all project files
- Store backups securely
- Regular backup rotation

### Audit Trail
- All operations logged
- Change history tracked
- Compliance reporting

## Performance

### Optimization
- Incremental snapshots
- Compressed storage
- Parallel test execution

### Monitoring
- Operation timing
- Resource usage
- Storage requirements

## Support

### Documentation
- This guide
- Inline code comments
- API documentation

### Troubleshooting
- Check logs first
- Review guard reports
- Use restore procedures

### Contact
- System administrator
- Development team
- Issue tracking system






