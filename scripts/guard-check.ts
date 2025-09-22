#!/usr/bin/env ts-node

import * as path from 'path';
import * as fs from 'fs';
import { exec } from 'child_process';
import { promisify } from 'util';
import { FileSystemUtils } from './util/fs';
import { GitUtils } from './util/git';
import { Logger, CLIFormatter, GuardLogger } from './util/log';

const execAsync = promisify(exec);

interface FailsafeConfig {
  protectedPaths: string[];
  allowedPaths: string[];
  requireFeatureFlagFor: string[];
  schemaVersionFile: string;
  tests: Record<string, string>;
  maxChangedFiles: number;
  maxDiffLines: number;
  backupDir: string;
  patchesDir: string;
  migrationsDir: string;
}

interface CheckResult {
  passed: boolean;
  errors: string[];
  warnings: string[];
  details: Record<string, any>;
}

class GuardChecker {
  private config: FailsafeConfig;
  private projectRoot: string;

  constructor() {
    this.projectRoot = process.cwd();
    this.config = this.loadConfig();
  }

  private loadConfig(): FailsafeConfig {
    const configPath = path.join(this.projectRoot, 'failsafe.config.json');
    const configData = fs.readFileSync(configPath, 'utf-8');
    return JSON.parse(configData);
  }

  async checkProtectedPaths(): Promise<CheckResult> {
    const result: CheckResult = {
      passed: true,
      errors: [],
      warnings: [],
      details: {}
    };

    CLIFormatter.subheader('Checking Protected Paths');

    try {
      // Get current working tree changes
      const workingTreeDiff = await GitUtils.getWorkingTreeDiff();
      const stagedDiff = await GitUtils.getStagedDiff();
      const allChanges = workingTreeDiff + stagedDiff;

      const changedFiles = this.extractChangedFiles(allChanges);
      result.details.changedFiles = changedFiles;

      // Check if any protected paths are modified
      const protectedChanges = this.getProtectedChanges(changedFiles);
      
      if (protectedChanges.length > 0) {
        result.passed = false;
        result.errors.push(`Protected paths modified: ${protectedChanges.join(', ')}`);
        
        // Check if changes are behind feature flags
        const hasFeatureFlags = await this.checkFeatureFlags(protectedChanges);
        if (!hasFeatureFlags) {
          result.errors.push('Protected path changes must be behind feature flags');
        }
      }

      // Check for changes requiring feature flags
      const flagRequiredChanges = this.getFlagRequiredChanges(changedFiles);
      if (flagRequiredChanges.length > 0) {
        const hasFeatureFlags = await this.checkFeatureFlags(flagRequiredChanges);
        if (!hasFeatureFlags) {
          result.warnings.push('Changes to flagged areas should use feature flags');
        }
      }

      // Check change scope
      if (changedFiles.length > this.config.maxChangedFiles) {
        result.warnings.push(`Too many changed files: ${changedFiles.length} > ${this.config.maxChangedFiles}`);
      }

      const totalDiffLines = this.countDiffLines(allChanges);
      if (totalDiffLines > this.config.maxDiffLines) {
        result.warnings.push(`Large diff: ${totalDiffLines} lines > ${this.config.maxDiffLines}`);
      }

    } catch (error) {
      result.passed = false;
      result.errors.push(`Failed to check protected paths: ${error}`);
    }

    return result;
  }

  async checkSchemaVersion(): Promise<CheckResult> {
    const result: CheckResult = {
      passed: true,
      errors: [],
      warnings: [],
      details: {}
    };

    CLIFormatter.subheader('Checking Schema Version');

    try {
      const schemaVersionPath = path.join(this.projectRoot, this.config.schemaVersionFile);
      
      if (!await FileSystemUtils.exists(schemaVersionPath)) {
        result.passed = false;
        result.errors.push('Schema version file not found');
        return result;
      }

      // Check if schema version file is modified
      const schemaDiff = await GitUtils.getFileDiff(schemaVersionPath);
      if (schemaDiff) {
        const versionMatch = schemaDiff.match(/export const schemaVersion = (\d+);/);
        if (versionMatch) {
          const newVersion = parseInt(versionMatch[1]);
          result.details.newVersion = newVersion;
          
          // Check if version increased
          const oldVersionMatch = schemaDiff.match(/-export const schemaVersion = (\d+);/);
          if (oldVersionMatch) {
            const oldVersion = parseInt(oldVersionMatch[1]);
            if (newVersion > oldVersion) {
              // Check if migration exists
              const migrationPath = path.join(
                this.projectRoot,
                this.config.migrationsDir,
                `v${oldVersion}_to_v${newVersion}.ts`
              );
              
              if (!await FileSystemUtils.exists(migrationPath)) {
                result.passed = false;
                result.errors.push(`Schema version increased but migration not found: ${migrationPath}`);
              } else {
                result.details.migrationFound = true;
              }
            } else if (newVersion < oldVersion) {
              result.passed = false;
              result.errors.push('Schema version cannot be decreased');
            }
          }
        }
      }

    } catch (error) {
      result.passed = false;
      result.errors.push(`Failed to check schema version: ${error}`);
    }

    return result;
  }

  async checkFeatureFlags(changedFiles: string[]): Promise<boolean> {
    try {
      const flagsPath = path.join(this.projectRoot, 'src/config/flags.ts');
      if (!await FileSystemUtils.exists(flagsPath)) {
        return false;
      }

      const flagsDiff = await GitUtils.getFileDiff(flagsPath);
      return flagsDiff.length > 0;
    } catch {
      return false;
    }
  }

  async runTests(): Promise<CheckResult> {
    const result: CheckResult = {
      passed: true,
      errors: [],
      warnings: [],
      details: {}
    };

    CLIFormatter.subheader('Running Tests');

    for (const [testName, testCommand] of Object.entries(this.config.tests)) {
      try {
        Logger.info(`Running ${testName} test...`);
        const { stdout, stderr } = await execAsync(testCommand, { 
          cwd: this.projectRoot,
          timeout: 30000 // 30 second timeout
        });
        
        result.details[testName] = {
          passed: true,
          stdout: stdout.trim(),
          stderr: stderr.trim()
        };
        
        Logger.info(`${testName} test passed`);
        
      } catch (error: any) {
        result.passed = false;
        result.errors.push(`${testName} test failed: ${error.message}`);
        result.details[testName] = {
          passed: false,
          error: error.message,
          stdout: error.stdout || '',
          stderr: error.stderr || ''
        };
        
        Logger.error(`${testName} test failed:`, error);
      }
    }

    return result;
  }

  private extractChangedFiles(diff: string): string[] {
    const files = new Set<string>();
    const lines = diff.split('\n');
    
    for (const line of lines) {
      const match = line.match(/^[+-]{3} [ab]\/?(.+)$/);
      if (match) {
        files.add(match[1]);
      }
    }
    
    return Array.from(files);
  }

  private getProtectedChanges(changedFiles: string[]): string[] {
    return changedFiles.filter(file => 
      this.config.protectedPaths.some(pattern => 
        this.matchesPattern(file, pattern)
      )
    );
  }

  private getFlagRequiredChanges(changedFiles: string[]): string[] {
    return changedFiles.filter(file => 
      this.config.requireFeatureFlagFor.some(pattern => 
        this.matchesPattern(file, pattern)
      )
    );
  }

  private matchesPattern(file: string, pattern: string): boolean {
    if (pattern.includes('**')) {
      const regex = new RegExp(pattern.replace(/\*\*/g, '.*'));
      return regex.test(file);
    }
    return file.includes(pattern);
  }

  private countDiffLines(diff: string): number {
    return diff.split('\n').filter(line => line.startsWith('+') || line.startsWith('-')).length;
  }

  async runAllChecks(): Promise<CheckResult> {
    CLIFormatter.header('Running Guard Checks');
    
    const results: CheckResult[] = [];
    
    // Run all checks
    results.push(await this.checkProtectedPaths());
    results.push(await this.checkSchemaVersion());
    results.push(await this.runTests());
    
    // Combine results
    const combinedResult: CheckResult = {
      passed: results.every(r => r.passed),
      errors: results.flatMap(r => r.errors),
      warnings: results.flatMap(r => r.warnings),
      details: Object.assign({}, ...results.map(r => r.details))
    };
    
    // Log results
    if (combinedResult.passed) {
      CLIFormatter.success('All guard checks passed');
    } else {
      CLIFormatter.error('Guard checks failed');
      combinedResult.errors.forEach(error => CLIFormatter.error(`  ${error}`));
    }
    
    if (combinedResult.warnings.length > 0) {
      combinedResult.warnings.forEach(warning => CLIFormatter.warning(`  ${warning}`));
    }
    
    // Write report
    await this.writeReport(combinedResult);
    
    return combinedResult;
  }

  private async writeReport(result: CheckResult): Promise<void> {
    const reportContent = `
# Guard Check Report

**Timestamp:** ${new Date().toISOString()}
**Status:** ${result.passed ? '✅ PASSED' : '❌ FAILED'}

## Summary
- **Errors:** ${result.errors.length}
- **Warnings:** ${result.warnings.length}

## Errors
${result.errors.length > 0 ? result.errors.map(e => `- ${e}`).join('\n') : 'None'}

## Warnings
${result.warnings.length > 0 ? result.warnings.map(w => `- ${w}`).join('\n') : 'None'}

## Details
\`\`\`json
${JSON.stringify(result.details, null, 2)}
\`\`\`
`;

    await GuardLogger.writeReport('Guard Check Report', reportContent);
  }
}

async function main() {
  const checker = new GuardChecker();
  
  try {
    const result = await checker.runAllChecks();
    
    if (result.passed) {
      console.log('\n✅ All checks passed - changes are safe to apply');
      process.exit(0);
    } else {
      console.log('\n❌ Checks failed - changes are not safe to apply');
      process.exit(1);
    }
    
  } catch (error) {
    console.error('Guard check failed:', error);
    process.exit(1);
  }
}

if (require.main === module) {
  main();
}

export { GuardChecker };
