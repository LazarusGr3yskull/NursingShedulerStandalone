# ⚙️ Configuration Guide

This guide explains how to customize the Pflege-Kopilot application to match your healthcare facility's specific requirements and regulations.

## 🏥 Overview

The Pflege-Kopilot is designed to be highly configurable to accommodate different healthcare settings, shift patterns, and regulatory requirements. All configuration is stored in the local database and can be modified through the application interface.

## 📋 Core Configuration Areas

### 1. Shift Times and Patterns

#### Standard Shift Configuration
```typescript
// Default shift times (can be customized)
const SHIFT_TIMES = {
  FRÜH: { start: '06:00', end: '14:00', duration: 8 },
  SPÄT: { start: '14:00', end: '22:00', duration: 8 },
  NACHT: { start: '22:00', end: '06:00', duration: 8 }
};
```

#### Customizing Shift Times
1. Navigate to **Settings** → **Shift Configuration**
2. Modify start/end times for each shift
3. Adjust break durations
4. Set minimum/maximum shift lengths

### 2. Rest Hour Requirements

#### German Healthcare Standards
```typescript
// Minimum rest hours between shifts
const REST_REQUIREMENTS = {
  minRestHours: 12,        // Minimum hours between shifts
  maxConsecutiveDays: 7,   // Maximum consecutive working days
  weekendRest: 36,         // Minimum weekend rest hours
  nightShiftRest: 24       // Additional rest after night shifts
};
```

#### Modifying Rest Rules
- **Minimum Rest Hours**: Time between end of one shift and start of next
- **Consecutive Days**: Maximum days in a row without rest
- **Weekend Rest**: Special rules for weekend shifts
- **Night Shift Recovery**: Additional rest after night shifts

### 3. Staff Roles and Skills

#### Default Role Configuration
```typescript
const ROLES = {
  PFK: { name: 'Pflegefachkraft', skills: ['basic_care', 'medication'] },
  PHK: { name: 'Pflegehilfskraft', skills: ['basic_care'] },
  PDL: { name: 'Pflegedienstleitung', skills: ['management', 'office'] },
  stPDL: { name: 'Stellvertretende PDL', skills: ['management', 'office'] }
};
```

#### Adding Custom Roles
1. Go to **Staff** → **Role Management**
2. Click **Add New Role**
3. Define role name and required skills
4. Set role-specific rules (e.g., PDL office-only assignments)

### 4. Unit-Specific Rules

#### Unit Configuration
```typescript
const UNITS = {
  TOUR: { 
    name: 'Tour', 
    requiredSkills: ['basic_care'],
    minStaff: 2,
    maxStaff: 4
  },
  OFFICE: {
    name: 'Office',
    requiredSkills: ['management'],
    allowedRoles: ['PDL', 'stPDL']
  }
};
```

#### Unit Rules
- **Minimum Staff**: Required number of staff per shift
- **Maximum Staff**: Maximum capacity per unit
- **Required Skills**: Mandatory skills for unit assignment
- **Allowed Roles**: Which roles can work in specific units

## 🔧 Advanced Configuration

### 1. Scheduling Algorithm Parameters

#### Assignment Priorities
```typescript
const ASSIGNMENT_PRIORITIES = {
  skillMatch: 10,          // Weight for skill matching
  availability: 8,         // Weight for staff availability
  workload: 6,             // Weight for balanced workload
  preferences: 4,          // Weight for staff preferences
  seniority: 2             // Weight for experience level
};
```

#### Algorithm Tuning
- **Skill Matching**: How important skill requirements are
- **Availability**: Weight of staff availability
- **Workload Balance**: Preference for even distribution
- **Staff Preferences**: Consideration of staff requests
- **Seniority**: Experience-based assignments

### 2. Validation Rules

#### Business Rule Configuration
```typescript
const VALIDATION_RULES = {
  enforceRestHours: true,
  checkConsecutiveDays: true,
  validateSkills: true,
  requirePDLInOffice: true,
  maxOvertimeHours: 40
};
```

#### Custom Validation
- **Rest Hour Enforcement**: Strict adherence to rest requirements
- **Consecutive Day Limits**: Prevent overworking
- **Skill Validation**: Ensure qualified staff assignments
- **PDL Office Rule**: Require PDL in office during business hours
- **Overtime Limits**: Maximum overtime per period

### 3. Reporting Configuration

#### Report Templates
```typescript
const REPORT_CONFIG = {
  includePersonalData: false,    // GDPR compliance
  showSkillMismatches: true,     // Highlight skill issues
  includeWorkloadAnalysis: true, // Workload distribution
  exportFormats: ['PDF', 'Excel'] // Available export formats
};
```

## 🎯 Configuration Workflows

### Initial Setup

1. **Basic Configuration**
   ```
   Settings → General → Basic Setup
   - Facility name and timezone
   - Default shift patterns
   - Basic rest requirements
   ```

2. **Staff Configuration**
   ```
   Staff → Roles → Define Roles
   - Create role definitions
   - Set skill requirements
   - Configure role-specific rules
   ```

3. **Unit Configuration**
   ```
   Settings → Units → Unit Setup
   - Define care units
   - Set staffing requirements
   - Configure unit-specific rules
   ```

### Ongoing Maintenance

1. **Regular Updates**
   - Review and update shift patterns quarterly
   - Adjust rest requirements based on regulations
   - Update skill requirements as needed

2. **Seasonal Adjustments**
   - Holiday shift patterns
   - Summer/winter schedule variations
   - Special event coverage

## 📊 Configuration Validation

### Built-in Validation
The system automatically validates configuration changes:

```typescript
// Example validation checks
const validateConfiguration = (config) => {
  // Check for logical consistency
  if (config.minRestHours > config.maxShiftDuration) {
    throw new Error('Rest hours cannot exceed shift duration');
  }
  
  // Validate shift times
  if (config.shiftTimes.FRÜH.end > config.shiftTimes.SPÄT.start) {
    throw new Error('Shift times overlap');
  }
  
  // Check role definitions
  if (!config.roles.PDL.skills.includes('management')) {
    throw new Error('PDL role must include management skills');
  }
};
```

### Configuration Testing
```bash
# Test configuration validity
npm run qa:config

# Validate business rules
npm run qa:rules

# Test scheduling with current config
npm run qa:planner
```

## 🔄 Configuration Backup and Restore

### Automatic Backups
- Configuration changes are automatically backed up
- Backups stored in `/backups` directory
- Timestamped backup files for version control

### Manual Backup
```bash
# Create configuration snapshot
npm run guard:snapshot

# Restore from backup
npm run guard:restore
```

### Export/Import Configuration
1. **Export**: Settings → Advanced → Export Configuration
2. **Import**: Settings → Advanced → Import Configuration
3. **Validation**: System validates imported configuration

## 🚨 Common Configuration Issues

### Issue: Shifts Overlap
**Problem**: Shift end time is after next shift start time
**Solution**: Adjust shift times to ensure proper gaps

### Issue: Insufficient Rest Hours
**Problem**: Rest hours less than regulatory minimum
**Solution**: Increase `minRestHours` setting

### Issue: PDL Not Assigned to Office
**Problem**: PDL assigned to patient care units
**Solution**: Enable `requirePDLInOffice` rule

### Issue: Skill Mismatches
**Problem**: Staff assigned without required skills
**Solution**: Update role skill requirements or staff skill profiles

## 📈 Performance Optimization

### Large Facilities
For facilities with 50+ staff members:

```typescript
const PERFORMANCE_CONFIG = {
  batchSize: 25,           // Process staff in batches
  maxIterations: 1000,     // Limit algorithm iterations
  timeout: 30000,          // 30-second timeout
  parallelProcessing: true // Enable parallel processing
};
```

### Memory Management
```typescript
const MEMORY_CONFIG = {
  cacheSize: 100,          // Maximum cached schedules
  cleanupInterval: 3600,   // Cleanup every hour
  maxHistoryDays: 90       // Keep 90 days of history
};
```

## 🔍 Configuration Monitoring

### Health Checks
```bash
# Check configuration health
npm run doctor

# Validate all rules
npm run audit:logic

# Performance analysis
npm run audit:performance
```

### Configuration Reports
- **Rule Compliance Report**: Shows which rules are active
- **Performance Metrics**: Algorithm performance statistics
- **Validation Summary**: Configuration validation results

---

**Configuration complete!** ⚙️ Your Pflege-Kopilot is now tailored to your facility's needs.
