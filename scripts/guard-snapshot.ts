#!/usr/bin/env ts-node

import * as path from 'path';
import * as fs from 'fs';
import { FileSystemUtils } from './util/fs';
import { GitUtils } from './util/git';
import { Logger, CLIFormatter } from './util/log';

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

class GuardSnapshot {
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

  async createSnapshot(): Promise<string> {
    CLIFormatter.header('Creating Guard Snapshot');
    
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
    const snapshotName = `backup-${timestamp}`;
    const snapshotPath = path.join(this.projectRoot, this.config.backupDir, `${snapshotName}.zip`);
    
    Logger.info(`Creating snapshot: ${snapshotName}`);
    
    try {
      // Ensure backup directory exists
      await FileSystemUtils.ensureDir(path.join(this.projectRoot, this.config.backupDir));
      
      // Only backup essential source files, not everything
      const essentialPaths = [
        'src/**/*',
        'electron/**/*',
        'scripts/**/*',
        'docs/**/*',
        '*.json',
        '*.md',
        '*.ts',
        '*.tsx',
        '*.js',
        '*.jsx',
        '*.html',
        '*.css',
        '*.scss',
        '*.less',
        'vite.config.*',
        'tsconfig.json',
        'package.json',
        'package-lock.json'
      ];
      
      const files: FileInfo[] = [];
      
      for (const pattern of essentialPaths) {
        const patternFiles = await FileSystemUtils.walkDir(this.projectRoot, [], [pattern]);
        files.push(...patternFiles);
      }
      
      // Remove duplicates
      const uniqueFiles = files.filter((file, index, self) => 
        index === self.findIndex(f => f.path === file.path)
      );
      
      Logger.info(`Found ${uniqueFiles.length} files to backup`);
      
      // Create zip backup
      await FileSystemUtils.createZip(uniqueFiles, snapshotPath);
      
      Logger.info(`Snapshot created: ${snapshotPath}`);
      
      // Create Git tag if in a repository
      const isGitRepo = await GitUtils.isRepository(this.projectRoot);
      if (isGitRepo) {
        const tagName = `backup/${snapshotName}`;
        const success = await GitUtils.createTag(tagName, `Guard snapshot: ${snapshotName}`);
        
        if (success) {
          Logger.info(`Git tag created: ${tagName}`);
        } else {
          Logger.warn('Failed to create Git tag');
        }
      }
      
      // Write snapshot metadata
      const metadata = {
        timestamp: new Date().toISOString(),
        snapshotName,
        fileCount: files.length,
        totalSize: files.reduce((sum, file) => sum + file.size, 0),
        gitTag: isGitRepo ? `backup/${snapshotName}` : null
      };
      
      const metadataPath = path.join(this.projectRoot, this.config.backupDir, `${snapshotName}.json`);
      await FileSystemUtils.writeFile(metadataPath, JSON.stringify(metadata, null, 2));
      
      CLIFormatter.success(`Snapshot created successfully: ${snapshotName}`);
      Logger.info(`Metadata saved: ${metadataPath}`);
      
      return snapshotName;
      
    } catch (error) {
      CLIFormatter.error(`Failed to create snapshot: ${error}`);
      Logger.error('Snapshot creation failed:', error);
      throw error;
    }
  }

  async listSnapshots(): Promise<string[]> {
    const backupDir = path.join(this.projectRoot, this.config.backupDir);
    
    if (!await FileSystemUtils.exists(backupDir)) {
      return [];
    }
    
    const files = await FileSystemUtils.readDir(backupDir);
    return files
      .filter(file => file.endsWith('.zip'))
      .map(file => file.replace('.zip', ''))
      .sort()
      .reverse();
  }

  async getLatestSnapshot(): Promise<string | null> {
    const snapshots = await this.listSnapshots();
    return snapshots.length > 0 ? snapshots[0] : null;
  }
}

async function main() {
  const guard = new GuardSnapshot();
  
  try {
    const snapshotName = await guard.createSnapshot();
    console.log(`\nSnapshot created: ${snapshotName}`);
    console.log(`Location: ${path.join(process.cwd(), 'backups', `${snapshotName}.zip`)}`);
    
    // List all snapshots
    const snapshots = await guard.listSnapshots();
    if (snapshots.length > 1) {
      console.log('\nAll snapshots:');
      snapshots.forEach((snapshot, index) => {
        const marker = index === 0 ? ' (latest)' : '';
        console.log(`  ${snapshot}${marker}`);
      });
    }
    
  } catch (error) {
    console.error('Snapshot creation failed:', error);
    process.exit(1);
  }
}

if (require.main === module) {
  main();
}

export { GuardSnapshot };
