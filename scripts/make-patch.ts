#!/usr/bin/env ts-node

import * as path from 'path';
import * as fs from 'fs';
import { FileSystemUtils } from './util/fs';
import { GitUtils } from './util/git';
import { Logger, CLIFormatter, GuardLogger } from './util/log';

interface PatchInfo {
  timestamp: string;
  description: string;
  risk: 'low' | 'medium' | 'high';
  scope: string[];
  affectedAreas: string[];
  diff: string;
  rationale: string;
}

class PatchMaker {
  private projectRoot: string;
  private patchesDir: string;

  constructor() {
    this.projectRoot = process.cwd();
    this.patchesDir = path.join(this.projectRoot, 'patches');
  }

  async createPatch(description: string, risk: 'low' | 'medium' | 'high' = 'medium'): Promise<string> {
    CLIFormatter.header('Creating Patch');
    
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
    const patchName = `${timestamp}-${description.toLowerCase().replace(/[^a-z0-9]/g, '-')}`;
    
    Logger.info(`Creating patch: ${patchName}`);
    
    try {
      // Ensure patches directory exists
      await FileSystemUtils.ensureDir(this.patchesDir);
      
      // Get current changes
      const workingTreeDiff = await GitUtils.getWorkingTreeDiff();
      const stagedDiff = await GitUtils.getStagedDiff();
      const allChanges = workingTreeDiff + stagedDiff;
      
      if (!allChanges.trim()) {
        throw new Error('No changes detected to create patch from');
      }
      
      // Analyze changes
      const changedFiles = this.extractChangedFiles(allChanges);
      const affectedAreas = this.analyzeAffectedAreas(changedFiles);
      
      // Create patch info
      const patchInfo: PatchInfo = {
        timestamp: new Date().toISOString(),
        description,
        risk,
        scope: changedFiles,
        affectedAreas,
        diff: allChanges,
        rationale: this.generateRationale(description, changedFiles, affectedAreas, risk)
      };
      
      // Write patch files
      const patchPath = path.join(this.patchesDir, `${patchName}.diff`);
      const infoPath = path.join(this.patchesDir, `${patchName}.md`);
      
      await FileSystemUtils.writeFile(patchPath, allChanges);
      await FileSystemUtils.writeFile(infoPath, this.formatPatchInfo(patchInfo));
      
      Logger.info(`Patch created: ${patchName}`);
      Logger.info(`Diff file: ${patchPath}`);
      Logger.info(`Info file: ${infoPath}`);
      
      // Log patch creation
      await GuardLogger.logGuardAction('patch_created', {
        patchName,
        description,
        risk,
        fileCount: changedFiles.length,
        affectedAreas
      });
      
      CLIFormatter.success(`Patch created: ${patchName}`);
      
      return patchName;
      
    } catch (error) {
      CLIFormatter.error(`Failed to create patch: ${error}`);
      Logger.error('Patch creation failed:', error);
      throw error;
    }
  }

  async listPatches(): Promise<string[]> {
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

  async getLatestPatch(): Promise<string | null> {
    const patches = await this.listPatches();
    return patches.length > 0 ? patches[0] : null;
  }

  async getPatchInfo(patchName: string): Promise<PatchInfo | null> {
    const infoPath = path.join(this.patchesDir, `${patchName}.md`);
    
    if (!await FileSystemUtils.exists(infoPath)) {
      return null;
    }
    
    const content = await FileSystemUtils.readFile(infoPath);
    return this.parsePatchInfo(content.toString());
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

  private analyzeAffectedAreas(changedFiles: string[]): string[] {
    const areas = new Set<string>();
    
    for (const file of changedFiles) {
      if (file.startsWith('src/engine/')) {
        areas.add('Core Engine');
      } else if (file.startsWith('src/store/')) {
        areas.add('Data Store');
      } else if (file.startsWith('src/app/')) {
        areas.add('Application Logic');
      } else if (file.startsWith('src/pages/')) {
        areas.add('User Interface');
      } else if (file.startsWith('src/lib/')) {
        areas.add('Utilities');
      } else if (file.startsWith('electron/')) {
        areas.add('Electron Main Process');
      } else if (file.startsWith('scripts/')) {
        areas.add('Build Scripts');
      } else if (file.startsWith('docs/')) {
        areas.add('Documentation');
      }
    }
    
    return Array.from(areas);
  }

  private generateRationale(description: string, changedFiles: string[], affectedAreas: string[], risk: string): string {
    return `## Rationale

**Description:** ${description}

**Risk Level:** ${risk.toUpperCase()}

**Affected Areas:** ${affectedAreas.join(', ')}

**Files Changed:** ${changedFiles.length}
${changedFiles.map(f => `- ${f}`).join('\n')}

**Justification:**
This change addresses the requirement described above. The risk level has been assessed as ${risk} based on the affected areas and scope of changes.

**Testing Considerations:**
- [ ] Unit tests updated
- [ ] Integration tests pass
- [ ] Manual testing completed
- [ ] Performance impact assessed

**Rollback Plan:**
If issues arise, this patch can be reverted using the guard restore functionality.
`;
  }

  private formatPatchInfo(patchInfo: PatchInfo): string {
    return `# Patch: ${patchInfo.description}

**Created:** ${patchInfo.timestamp}
**Risk Level:** ${patchInfo.risk.toUpperCase()}

## Summary
${patchInfo.rationale}

## Technical Details

**Scope:** ${patchInfo.scope.length} files changed
${patchInfo.scope.map(f => `- ${f}`).join('\n')}

**Affected Areas:** ${patchInfo.affectedAreas.join(', ')}

## Diff Preview
\`\`\`diff
${patchInfo.diff.slice(0, 1000)}${patchInfo.diff.length > 1000 ? '\n... (truncated)' : ''}
\`\`\`

## Approval Required
This patch requires explicit approval before application due to:
- Risk level: ${patchInfo.risk}
- Affected areas: ${patchInfo.affectedAreas.join(', ')}
- File count: ${patchInfo.scope.length}
`;
  }

  private parsePatchInfo(content: string): PatchInfo | null {
    try {
      // Simple parsing - in a real implementation, you'd want more robust parsing
      const lines = content.split('\n');
      const description = lines[0].replace('# Patch: ', '');
      const timestamp = lines.find(l => l.startsWith('**Created:**'))?.replace('**Created:** ', '') || '';
      const risk = lines.find(l => l.startsWith('**Risk Level:**'))?.replace('**Risk Level:** ', '').toLowerCase() as 'low' | 'medium' | 'high' || 'medium';
      
      return {
        timestamp,
        description,
        risk,
        scope: [],
        affectedAreas: [],
        diff: '',
        rationale: content
      };
    } catch {
      return null;
    }
  }
}

async function main() {
  const args = process.argv.slice(2);
  const description = args[0] || 'patch';
  const risk = (args[1] as 'low' | 'medium' | 'high') || 'medium';
  
  const maker = new PatchMaker();
  
  try {
    const patchName = await maker.createPatch(description, risk);
    console.log(`\nPatch created: ${patchName}`);
    console.log(`Location: ${path.join(process.cwd(), 'patches', `${patchName}.diff`)}`);
    
    // Show patch info
    const info = await maker.getPatchInfo(patchName);
    if (info) {
      console.log('\nPatch Information:');
      console.log(`  Description: ${info.description}`);
      console.log(`  Risk Level: ${info.risk.toUpperCase()}`);
      console.log(`  Files: ${info.scope.length}`);
      console.log(`  Areas: ${info.affectedAreas.join(', ')}`);
    }
    
  } catch (error) {
    console.error('Patch creation failed:', error);
    process.exit(1);
  }
}

if (require.main === module) {
  main();
}

export { PatchMaker };
