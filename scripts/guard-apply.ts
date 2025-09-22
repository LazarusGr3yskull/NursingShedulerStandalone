#!/usr/bin/env ts-node

import * as path from 'path';
import * as fs from 'fs';
import { FileSystemUtils } from './util/fs';
import { GitUtils } from './util/git';
import { Logger, CLIFormatter, GuardLogger } from './util/log';
import { GuardChecker } from './guard-check';
import { GuardSnapshot } from './guard-snapshot';

class GuardApplier {
  private projectRoot: string;
  private patchesDir: string;
  private backupDir: string;

  constructor() {
    this.projectRoot = process.cwd();
    this.patchesDir = path.join(this.projectRoot, 'patches');
    this.backupDir = path.join(this.projectRoot, 'backups');
  }

  async applyLatestPatch(): Promise<boolean> {
    CLIFormatter.header('Applying Latest Patch');
    
    try {
      // Get latest patch
      const patches = await this.listPatches();
      if (patches.length === 0) {
        throw new Error('No patches found to apply');
      }
      
      const latestPatch = patches[0];
      Logger.info(`Applying patch: ${latestPatch}`);
      
      return await this.applyPatch(latestPatch);
      
    } catch (error) {
      CLIFormatter.error(`Failed to apply latest patch: ${error}`);
      Logger.error('Patch application failed:', error);
      return false;
    }
  }

  async applyPatch(patchName: string): Promise<boolean> {
    CLIFormatter.header(`Applying Patch: ${patchName}`);
    
    try {
      // Verify patch exists
      const patchPath = path.join(this.patchesDir, `${patchName}.diff`);
      if (!await FileSystemUtils.exists(patchPath)) {
        throw new Error(`Patch not found: ${patchName}`);
      }
      
      // Create snapshot before applying
      const snapshot = new GuardSnapshot();
      const snapshotName = await snapshot.createSnapshot();
      Logger.info(`Pre-apply snapshot created: ${snapshotName}`);
      
      // Run guard checks first
      Logger.info('Running pre-apply checks...');
      const checker = new GuardChecker();
      const checkResult = await checker.runAllChecks();
      
      if (!checkResult.passed) {
        CLIFormatter.error('Pre-apply checks failed - patch will not be applied');
        Logger.error('Check failures:', checkResult.errors);
        
        // Log failed application
        await GuardLogger.logGuardAction('patch_apply_failed', {
          patchName,
          reason: 'pre_apply_checks_failed',
          errors: checkResult.errors
        });
        
        return false;
      }
      
      // Apply the patch
      Logger.info('Applying patch...');
      const success = await this.applyPatchFile(patchPath);
      
      if (!success) {
        CLIFormatter.error('Failed to apply patch file');
        return false;
      }
      
      // Run post-apply checks
      Logger.info('Running post-apply checks...');
      const postCheckResult = await checker.runAllChecks();
      
      if (!postCheckResult.passed) {
        CLIFormatter.error('Post-apply checks failed - reverting changes');
        Logger.error('Post-apply check failures:', postCheckResult.errors);
        
        // Revert to snapshot
        await this.revertToSnapshot(snapshotName);
        
        // Log failed application
        await GuardLogger.logGuardAction('patch_apply_failed', {
          patchName,
          reason: 'post_apply_checks_failed',
          errors: postCheckResult.errors
        });
        
        return false;
      }
      
      // Create post-apply snapshot
      const postSnapshotName = await snapshot.createSnapshot();
      Logger.info(`Post-apply snapshot created: ${postSnapshotName}`);
      
      // Log successful application
      await GuardLogger.logGuardAction('patch_applied', {
        patchName,
        preSnapshot: snapshotName,
        postSnapshot: postSnapshotName,
        checkResult: postCheckResult
      });
      
      CLIFormatter.success(`Patch applied successfully: ${patchName}`);
      Logger.info(`Pre-snapshot: ${snapshotName}`);
      Logger.info(`Post-snapshot: ${postSnapshotName}`);
      
      return true;
      
    } catch (error) {
      CLIFormatter.error(`Failed to apply patch: ${error}`);
      Logger.error('Patch application failed:', error);
      
      // Log failed application
      await GuardLogger.logGuardAction('patch_apply_failed', {
        patchName,
        reason: 'application_error',
        error: error.message
      });
      
      return false;
    }
  }

  private async applyPatchFile(patchPath: string): Promise<boolean> {
    try {
      const patchContent = await FileSystemUtils.readFile(patchPath);
      const patchText = patchContent.toString();
      
      // Parse and apply the patch
      const lines = patchText.split('\n');
      let currentFile = '';
      let fileContent: string[] = [];
      let inFile = false;
      
      for (const line of lines) {
        if (line.startsWith('+++ b/') || line.startsWith('--- a/')) {
          // Save previous file if any
          if (inFile && currentFile) {
            await this.applyFileChanges(currentFile, fileContent);
          }
          
          // Start new file
          currentFile = line.replace(/^[+-]{3} [ab]\/?/, '');
          fileContent = [];
          inFile = true;
          
          // Read existing file content
          if (await FileSystemUtils.exists(currentFile)) {
            const existingContent = await FileSystemUtils.readFile(currentFile);
            fileContent = existingContent.toString().split('\n');
          }
        } else if (inFile && (line.startsWith('+') || line.startsWith('-') || line.startsWith(' '))) {
          const operation = line[0];
          const content = line.slice(1);
          
          if (operation === '+') {
            fileContent.push(content);
          } else if (operation === '-') {
            // Remove line (find and remove)
            const index = fileContent.findIndex(l => l === content);
            if (index !== -1) {
              fileContent.splice(index, 1);
            }
          }
          // ' ' means context line, no change needed
        }
      }
      
      // Apply last file
      if (inFile && currentFile) {
        await this.applyFileChanges(currentFile, fileContent);
      }
      
      return true;
      
    } catch (error) {
      Logger.error('Failed to apply patch file:', error);
      return false;
    }
  }

  private async applyFileChanges(filePath: string, content: string[]): Promise<void> {
    const fullPath = path.join(this.projectRoot, filePath);
    const fileContent = content.join('\n');
    
    await FileSystemUtils.ensureDir(path.dirname(fullPath));
    await FileSystemUtils.writeFile(fullPath, fileContent);
  }

  private async revertToSnapshot(snapshotName: string): Promise<void> {
    CLIFormatter.warning(`Reverting to snapshot: ${snapshotName}`);
    
    try {
      const snapshotPath = path.join(this.backupDir, `${snapshotName}.zip`);
      const files = await FileSystemUtils.extractZip(snapshotPath);
      
      // Restore all files
      for (const file of files) {
        const fullPath = path.join(this.projectRoot, file.path);
        await FileSystemUtils.ensureDir(path.dirname(fullPath));
        await FileSystemUtils.writeFile(fullPath, file.content);
      }
      
      Logger.info(`Reverted to snapshot: ${snapshotName}`);
      
    } catch (error) {
      Logger.error('Failed to revert to snapshot:', error);
      throw error;
    }
  }

  private async listPatches(): Promise<string[]> {
    if (!await FileSystemUtils.exists(this.patchesDir)) {
      return [];
    }
    
    const files = await FileSystemUtils.readDir(this.patchesDir);
    return files
      .filter(file => file.endsWith('.diff'))
      .map(file => file.replace('.diff', ''))
      .sort()
      .reverse();
  }
}

async function main() {
  const args = process.argv.slice(2);
  const patchName = args[0];
  
  const applier = new GuardApplier();
  
  try {
    let success: boolean;
    
    if (patchName) {
      success = await applier.applyPatch(patchName);
    } else {
      success = await applier.applyLatestPatch();
    }
    
    if (success) {
      console.log('\n✅ Patch applied successfully');
      process.exit(0);
    } else {
      console.log('\n❌ Patch application failed');
      process.exit(1);
    }
    
  } catch (error) {
    console.error('Patch application failed:', error);
    process.exit(1);
  }
}

if (require.main === module) {
  main();
}

export { GuardApplier };
