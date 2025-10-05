# 🤝 Contributing to Pflege-Kopilot

Thank you for your interest in contributing to the Pflege-Kopilot project! This document provides guidelines and information for contributors.

## 🎯 How to Contribute

### Types of Contributions

We welcome various types of contributions:

- **🐛 Bug Reports**: Report issues and bugs
- **✨ Feature Requests**: Suggest new features
- **📝 Documentation**: Improve or add documentation
- **💻 Code Contributions**: Submit code improvements
- **🧪 Testing**: Add or improve tests
- **🎨 UI/UX**: Design and user experience improvements
- **🌍 Localization**: Translation and localization support

## 🚀 Getting Started

### Prerequisites

- Node.js 18+ and npm
- Git
- Basic knowledge of React, TypeScript, and Electron
- Understanding of healthcare scheduling concepts

### Development Setup

1. **Fork the Repository**
   ```bash
   # Fork on GitHub, then clone your fork
   git clone https://github.com/YOUR_USERNAME/NursingShedulerStandalone.git
   cd NursingShedulerStandalone
   ```

2. **Install Dependencies**
   ```bash
   npm install
   ```

3. **Start Development Environment**
   ```bash
   npm run dev
   ```

4. **Run Tests**
   ```bash
   npm run qa:all
   ```

## 📋 Contribution Workflow

### 1. Create a Branch

```bash
# Create a new branch for your feature/fix
git checkout -b feature/your-feature-name
# or
git checkout -b fix/your-bug-fix
```

### 2. Make Changes

- Write clean, readable code
- Follow existing code style and patterns
- Add tests for new functionality
- Update documentation as needed

### 3. Test Your Changes

```bash
# Run all tests
npm run qa:all

# Run specific test suites
npm run qa:unit
npm run qa:smoke
npm run qa:planner

# Check code quality
npm run doctor
```

### 4. Commit Changes

```bash
# Use conventional commit messages
git add .
git commit -m "feat: add new scheduling algorithm"
# or
git commit -m "fix: resolve rest hour validation bug"
```

### 5. Push and Create Pull Request

```bash
git push origin feature/your-feature-name
```

Then create a Pull Request on GitHub.

## 📝 Code Style Guidelines

### TypeScript/JavaScript

```typescript
// Use TypeScript for type safety
interface Nurse {
  id: string;
  name: string;
  email: string;
  role: 'PFK' | 'PHK' | 'PDL' | 'stPDL';
  skills: string[];
  availability: Availability;
}

// Use descriptive function names
function validateNurseRules(nurse: Nurse, shift: Shift): boolean {
  // Implementation
}

// Use JSDoc for complex functions
/**
 * Generates a schedule for the specified time period
 * @param startDate - Start date for the schedule
 * @param endDate - End date for the schedule
 * @param demand - Shift demand requirements
 * @returns Generated schedule with assignments
 */
function generateSchedule(
  startDate: Date,
  endDate: Date,
  demand: DemandItem[]
): ScheduleResult {
  // Implementation
}
```

### React Components

```typescript
// Use functional components with hooks
import React, { useState, useEffect } from 'react';

interface NurseCardProps {
  nurse: Nurse;
  onEdit: (nurse: Nurse) => void;
  onDelete: (id: string) => void;
}

export const NurseCard: React.FC<NurseCardProps> = ({ 
  nurse, 
  onEdit, 
  onDelete 
}) => {
  const [isEditing, setIsEditing] = useState(false);

  return (
    <div className="nurse-card">
      {/* Component JSX */}
    </div>
  );
};
```

### CSS Styling

```css
/* Use BEM methodology for CSS classes */
.nurse-card {
  /* Base styles */
}

.nurse-card__header {
  /* Element styles */
}

.nurse-card--editing {
  /* Modifier styles */
}

/* Use CSS custom properties for theming */
:root {
  --primary-color: #2563eb;
  --secondary-color: #64748b;
  --success-color: #059669;
  --error-color: #dc2626;
}
```

## 🧪 Testing Guidelines

### Unit Tests

```typescript
// Test file: src/engine/__tests__/rules.test.ts
import { validateRestHours } from '../rules';

describe('validateRestHours', () => {
  it('should return true for sufficient rest hours', () => {
    const lastShift = { end: '22:00' };
    const nextShift = { start: '14:00' };
    const result = validateRestHours(lastShift, nextShift);
    expect(result).toBe(true);
  });

  it('should return false for insufficient rest hours', () => {
    const lastShift = { end: '22:00' };
    const nextShift = { start: '06:00' };
    const result = validateRestHours(lastShift, nextShift);
    expect(result).toBe(false);
  });
});
```

### Integration Tests

```typescript
// Test file: scripts/qa-integration.ts
describe('Schedule Generation Integration', () => {
  it('should generate valid schedule for standard week', async () => {
    const demand = createStandardWeekDemand();
    const nurses = createTestNurses();
    
    const result = await generateSchedule(demand, nurses);
    
    expect(result.assigned).toBeGreaterThan(0);
    expect(result.violations).toHaveLength(0);
  });
});
```

## 📚 Documentation Standards

### Code Documentation

```typescript
/**
 * Validates if a nurse can be assigned to a specific shift
 * based on German healthcare regulations
 * 
 * @param nurse - The nurse to validate
 * @param shift - The shift to assign
 * @param existingSchedule - Current schedule for context
 * @returns Validation result with details
 * 
 * @example
 * ```typescript
 * const nurse = { id: '1', role: 'PFK', skills: ['basic_care'] };
 * const shift = { date: '2024-01-15', shift: 'Früh', unit: 'Tour' };
 * const result = validateNurseAssignment(nurse, shift, schedule);
 * ```
 */
function validateNurseAssignment(
  nurse: Nurse,
  shift: Shift,
  existingSchedule: Schedule
): ValidationResult {
  // Implementation
}
```

### README Updates

When adding new features, update relevant documentation:
- README.md for major features
- docs/ folder for detailed guides
- Inline code comments for complex logic

## 🐛 Bug Reports

### Before Reporting

1. Check existing issues
2. Try the latest version
3. Run system diagnostics: `npm run doctor`

### Bug Report Template

```markdown
**Bug Description**
A clear description of the bug.

**Steps to Reproduce**
1. Go to '...'
2. Click on '....'
3. Scroll down to '....'
4. See error

**Expected Behavior**
What you expected to happen.

**Actual Behavior**
What actually happened.

**Environment**
- OS: [e.g., Windows 10, macOS 12, Ubuntu 20.04]
- Node.js version: [e.g., 18.17.0]
- Application version: [e.g., 1.0.0]

**Additional Context**
Any other context about the problem.
```

## ✨ Feature Requests

### Feature Request Template

```markdown
**Feature Description**
A clear description of the feature you'd like to see.

**Use Case**
Describe the problem this feature would solve.

**Proposed Solution**
Describe your proposed solution.

**Alternatives Considered**
Describe any alternative solutions you've considered.

**Additional Context**
Any other context or screenshots about the feature request.
```

## 🏥 Healthcare Domain Knowledge

### Understanding the Context

The Pflege-Kopilot is designed for German healthcare facilities. Contributors should understand:

- **German Healthcare Regulations**: Rest hours, consecutive day limits
- **Nursing Roles**: PFK (Pflegefachkraft), PHK (Pflegehilfskraft), PDL (Pflegedienstleitung)
- **Shift Patterns**: Früh (early), Spät (late), Nacht (night)
- **Healthcare Units**: Tour, Office, ICU, etc.

### Business Rules

Key business rules to consider:
- Minimum 12 hours rest between shifts
- Maximum 7 consecutive working days
- PDL must be in office during business hours
- Skill requirements for different units
- Workload balancing across staff

## 🔍 Code Review Process

### Review Criteria

Pull requests will be reviewed for:

- **Functionality**: Does the code work as intended?
- **Code Quality**: Is the code clean and maintainable?
- **Testing**: Are there adequate tests?
- **Documentation**: Is the code well-documented?
- **Performance**: Does it impact performance?
- **Security**: Are there any security concerns?

### Review Process

1. **Automated Checks**: CI/CD pipeline runs tests
2. **Code Review**: Maintainers review the code
3. **Testing**: Manual testing if needed
4. **Approval**: Maintainer approval required
5. **Merge**: Code is merged to main branch

## 🎉 Recognition

Contributors will be recognized in:
- CONTRIBUTORS.md file
- Release notes
- GitHub contributors page

## 📞 Getting Help

### Communication Channels

- **GitHub Issues**: For bug reports and feature requests
- **GitHub Discussions**: For questions and general discussion
- **Pull Request Comments**: For code review discussions

### Code of Conduct

We are committed to providing a welcoming and inclusive environment. Please:

- Be respectful and constructive
- Focus on the code, not the person
- Help others learn and improve
- Follow the [Contributor Covenant Code of Conduct](https://www.contributor-covenant.org/)

## 🚀 Release Process

### Version Numbering

We follow [Semantic Versioning](https://semver.org/):
- **MAJOR**: Breaking changes
- **MINOR**: New features (backward compatible)
- **PATCH**: Bug fixes (backward compatible)

### Release Schedule

- **Patch releases**: As needed for bug fixes
- **Minor releases**: Monthly for new features
- **Major releases**: When breaking changes are needed

---

**Thank you for contributing to Pflege-Kopilot!** 🤝

Your contributions help make nursing scheduling more efficient and compliant with healthcare regulations.
