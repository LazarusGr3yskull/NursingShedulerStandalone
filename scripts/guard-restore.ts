#!/usr/bin/env ts-node

import * as path from 'path';
import * as fs from 'fs';
import { FileSystemUtils } from './util/fs';
import { GitUtils } from './util/git';
import { Logger, CLIFormatter, GuardLogger } from './util/log';
import { GuardSnapshot } from './guard-snapshot';

class GuardRestorer {
  private projectRoot: string;
  private backupDir: string;

  constructor() {
    this.projectRoot = process.cwd();
    this.backupDir = path.join(this.projectRoot, 'backups');
  }

  async restoreLatest(): Promise<boolean> {
    CLIFormatter.header('Restoring Latest Snapshot');
    
    try {
      const snapshot = new GuardSnapshot();
      const latestSnapshot = await snapshot.getLatestSnapshot();
      
      if (!latestSnapshot) {
        throw new Error('No snapshots found to restore');
      }
      
      Logger.info(`Restoring latest snapshot: ${latestSnapshot}`);
      return await this.restoreSnapshot(latestSnapshot);
      
    } catch (error) {
      CLIFormatter.error(`Failed to restore latest snapshot: ${error}`);
      Logger.error('Restore failed:', error);
      return false;
    }
  }

  async restoreSnapshot(snapshotName: string): Promise<boolean> {
    CLIFormatter.header(`Restoring Snapshot: ${snapshotName}`);
    
    try {
      // Verify snapshot exists
      const snapshotPath = path.join(this.backupDir, `${snapshotName}.zip`);
      if (!await FileSystemUtils.exists(snapshotPath)) {
        throw new Error(`Snapshot not found: ${snapshotName}`);
      }
      
      // Create current state backup before restore
      const currentSnapshot = new GuardSnapshot();
      const currentBackupName = await currentSnapshot.createSnapshot();
      Logger.info(`Current state backed up as: ${currentBackupName}`);
      
      // Confirm restore action
      if (!await this.confirmRestore(snapshotName)) {
        Logger.info('Restore cancelled by user');
        return false;
      }
      
      // Extract and restore files
      Logger.info('Extracting snapshot...');
      const files = await FileSystemUtils.extractZip(snapshotPath);
      
      Logger.info(`Restoring ${files.length} files...`);
      
      // Clear current directory (except protected files)
      await this.clearCurrentState();
      
      // Restore files
      for (const file of files) {
        const fullPath = path.join(this.projectRoot, file.path);
        await FileSystemUtils.ensureDir(path.dirname(fullPath));
        await FileSystemUtils.writeFile(fullPath, file.content);
      }
      
      // Restore Git state if applicable
      await this.restoreGitState(snapshotName);
      
      // Log successful restore
      await GuardLogger.logGuardAction('snapshot_restored', {
        snapshotName,
        currentBackup: currentBackupName,
        fileCount: files.length
      });
      
      CLIFormatter.success(`Snapshot restored successfully: ${snapshotName}`);
      Logger.info(`Current state backed up as: ${currentBackupName}`);
      
      return true;
      
    } catch (error) {
      CLIFormatter.error(`Failed to restore snapshot: ${error}`);
      Logger.error('Restore failed:', error);
      
      // Log failed restore
      await GuardLogger.logGuardAction('snapshot_restore_failed', {
        snapshotName,
        error: error.message
      });
      
      return false;
    }
  }

  async listSnapshots(): Promise<string[]> {
    if (!await FileSystemUtils.exists(this.backupDir)) {
      return [];
    }
    
    const files = await FileSystemUtils.readDir(this.backupDir);
    return files
      .filter(file => file.endsWith('.zip'))
      .map(file => file.replace('.zip', ''))
      .sort()
      .reverse();
  }

  async getSnapshotInfo(snapshotName: string): Promise<any> {
    const metadataPath = path.join(this.backupDir, `${snapshotName}.json`);
    
    if (!await FileSystemUtils.exists(metadataPath)) {
      return null;
    }
    
    const content = await FileSystemUtils.readFile(metadataPath);
    return JSON.parse(content.toString());
  }

  private async confirmRestore(snapshotName: string): Promise<boolean> {
    const readline = require('readline');
    const rl = readline.createInterface({
      input: process.stdin,
      output: process.stdout
    });
    
    return new Promise((resolve) => {
      console.log(`\n⚠️  WARNING: This will restore the project to snapshot: ${snapshotName}`);
      console.log('This action will overwrite all current changes.');
      console.log('A backup of the current state will be created first.');
      
      rl.question('\nAre you sure you want to continue? (yes/no): ', (answer: string) => {
        rl.close();
        resolve(answer.toLowerCase() === 'yes' || answer.toLowerCase() === 'y');
      });
    });
  }

  private async clearCurrentState(): Promise<void> {
    const protectedFiles = [
      'node_modules',
      'dist',
      'dist-renderer',
      'release',
      '.git',
      'backups',
      'patches'
    ];
    
    const entries = await FileSystemUtils.readDir(this.projectRoot);
    
    for (const entry of entries) {
      const fullPath = path.join(this.projectRoot, entry);
      const stat = await FileSystemUtils.stat(fullPath);
      
      if (stat.isDirectory() && !protectedFiles.includes(entry)) {
        await FileSystemUtils.removeDir(fullPath);
      } else if (stat.isFile() && !protectedFiles.some(pf => entry.includes(pf))) {
        await FileSystemUtils.removeFile(fullPath);
      }
    }
  }

  private async restoreGitState(snapshotName: string): Promise<void> {
    const isGitRepo = await GitUtils.isRepository(this.projectRoot);
    if (!isGitRepo) {
      return;
    }
    
    try {
      // Check if there's a corresponding Git tag
      const tagName = `backup/${snapshotName}`;
      
      // Reset to the tag if it exists
      const { exec } = require('child_process');
      const { promisify } = require('util');
      const execAsync = promisify(exec);
      
      try {
        await execAsync(`git reset --hard ${tagName}`, { cwd: this.projectRoot });
        Logger.info(`Git state restored to tag: ${tagName}`);
      } catch {
        Logger.warn(`Git tag not found: ${tagName}, keeping current Git state`);
      }
      
    } catch (error) {
      Logger.warn('Failed to restore Git state:', error);
    }
  }
}

async function main() {
  const args = process.argv.slice(2);
  const snapshotName = args[0];
  
  const restorer = new GuardRestorer();
  
  try {
    let success: boolean;
    
    if (snapshotName) {
      success = await restorer.restoreSnapshot(snapshotName);
    } else {
      success = await restorer.restoreLatest();
    }
    
    if (success) {
      console.log('\n✅ Snapshot restored successfully');
      process.exit(0);
    } else {
      console.log('\n❌ Snapshot restore failed');
      process.exit(1);
    }
    
  } catch (error) {
    console.error('Snapshot restore failed:', error);
    process.exit(1);
  }
}

if (require.main === module) {
  main();
}

export { GuardRestorer };
