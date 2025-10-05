import { exec } from 'child_process';
import { promisify } from 'util';
import * as path from 'path';
import * as fs from 'fs';

const execAsync = promisify(exec);

export class GitUtils {
  private static isGitRepo: boolean | null = null;

  static async isRepository(dirPath: string): Promise<boolean> {
    if (this.isGitRepo !== null) {
      return this.isGitRepo;
    }

    try {
      await execAsync('git rev-parse --git-dir', { cwd: dirPath });
      this.isGitRepo = true;
      return true;
    } catch {
      this.isGitRepo = false;
      return false;
    }
  }

  static async createTag(tagName: string, message?: string): Promise<boolean> {
    try {
      const command = message 
        ? `git tag -a "${tagName}" -m "${message}"`
        : `git tag "${tagName}"`;
      
      await execAsync(command);
      return true;
    } catch (error) {
      console.error(`Failed to create tag ${tagName}:`, error);
      return false;
    }
  }

  static async getCurrentBranch(): Promise<string | null> {
    try {
      const { stdout } = await execAsync('git branch --show-current');
      return stdout.trim();
    } catch {
      return null;
    }
  }

  static async getLastCommitHash(): Promise<string | null> {
    try {
      const { stdout } = await execAsync('git rev-parse HEAD');
      return stdout.trim();
    } catch {
      return null;
    }
  }

  static async getStatus(): Promise<string> {
    try {
      const { stdout } = await execAsync('git status --porcelain');
      return stdout;
    } catch {
      return '';
    }
  }

  static async hasUncommittedChanges(): Promise<boolean> {
    const status = await this.getStatus();
    return status.trim().length > 0;
  }

  static async getDiff(fromCommit?: string, toCommit?: string): Promise<string> {
    try {
      const command = fromCommit && toCommit
        ? `git diff ${fromCommit}..${toCommit}`
        : fromCommit
        ? `git diff ${fromCommit}`
        : 'git diff';
      
      const { stdout } = await execAsync(command);
      return stdout;
    } catch {
      return '';
    }
  }

  static async getStagedDiff(): Promise<string> {
    try {
      const { stdout } = await execAsync('git diff --cached');
      return stdout;
    } catch {
      return '';
    }
  }

  static async getWorkingTreeDiff(): Promise<string> {
    try {
      const { stdout } = await execAsync('git diff');
      return stdout;
    } catch {
      return '';
    }
  }

  static async getFileDiff(filePath: string): Promise<string> {
    try {
      const { stdout } = await execAsync(`git diff -- "${filePath}"`);
      return stdout;
    } catch {
      return '';
    }
  }

  static async addFile(filePath: string): Promise<boolean> {
    try {
      await execAsync(`git add "${filePath}"`);
      return true;
    } catch {
      return false;
    }
  }

  static async commit(message: string): Promise<boolean> {
    try {
      await execAsync(`git commit -m "${message}"`);
      return true;
    } catch {
      return false;
    }
  }

  static async getConfig(key: string): Promise<string | null> {
    try {
      const { stdout } = await execAsync(`git config --get ${key}`);
      return stdout.trim();
    } catch {
      return null;
    }
  }

  static async setConfig(key: string, value: string): Promise<boolean> {
    try {
      await execAsync(`git config ${key} "${value}"`);
      return true;
    } catch {
      return false;
    }
  }
}






