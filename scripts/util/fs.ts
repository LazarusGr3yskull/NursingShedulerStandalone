import * as fs from 'fs';
import * as path from 'path';
import * as zlib from 'zlib';
import { promisify } from 'util';

const gzip = promisify(zlib.gzip);
const gunzip = promisify(zlib.gunzip);

export interface FileInfo {
  path: string;
  size: number;
  mtime: Date;
  content: Buffer;
}

export class FileSystemUtils {
  static async ensureDir(dirPath: string): Promise<void> {
    if (!fs.existsSync(dirPath)) {
      await fs.promises.mkdir(dirPath, { recursive: true });
    }
  }

  static async readFile(filePath: string): Promise<Buffer> {
    return fs.promises.readFile(filePath);
  }

  static async writeFile(filePath: string, content: Buffer | string): Promise<void> {
    await this.ensureDir(path.dirname(filePath));
    await fs.promises.writeFile(filePath, content);
  }

  static async readDir(dirPath: string): Promise<string[]> {
    return fs.promises.readdir(dirPath);
  }

  static async stat(filePath: string): Promise<fs.Stats> {
    return fs.promises.stat(filePath);
  }

  static async exists(filePath: string): Promise<boolean> {
    try {
      await fs.promises.access(filePath);
      return true;
    } catch {
      return false;
    }
  }

  static async createZip(files: FileInfo[], outputPath: string): Promise<void> {
    // Create a more efficient backup format
    const backupData = {
      version: '1.0',
      timestamp: new Date().toISOString(),
      fileCount: files.length,
      files: files.map(file => ({
        path: file.path,
        size: file.size,
        mtime: file.mtime.toISOString(),
        content: file.content.toString('base64') // Convert to base64 for JSON safety
      }))
    };
    
    const zipData = JSON.stringify(backupData, null, 2);
    const compressed = await gzip(Buffer.from(zipData));
    await this.writeFile(outputPath, compressed);
  }

  static async extractZip(zipPath: string): Promise<FileInfo[]> {
    const compressed = await this.readFile(zipPath);
    const decompressed = await gunzip(compressed);
    const backupData = JSON.parse(decompressed.toString());
    
    // Convert back from backup format
    return backupData.files.map((file: any) => ({
      path: file.path,
      size: file.size,
      mtime: new Date(file.mtime),
      content: Buffer.from(file.content, 'base64')
    }));
  }

  static async copyFile(src: string, dest: string): Promise<void> {
    await this.ensureDir(path.dirname(dest));
    await fs.promises.copyFile(src, dest);
  }

  static async removeFile(filePath: string): Promise<void> {
    if (await this.exists(filePath)) {
      await fs.promises.unlink(filePath);
    }
  }

  static async removeDir(dirPath: string): Promise<void> {
    if (await this.exists(dirPath)) {
      await fs.promises.rm(dirPath, { recursive: true, force: true });
    }
  }

  static async walkDir(dirPath: string, ignorePatterns: string[] = [], includePatterns: string[] = []): Promise<FileInfo[]> {
    const files: FileInfo[] = [];
    
    const shouldIgnore = (filePath: string): boolean => {
      return ignorePatterns.some(pattern => {
        if (pattern.includes('**')) {
          const regex = new RegExp(pattern.replace(/\*\*/g, '.*'));
          return regex.test(filePath);
        }
        return filePath.includes(pattern);
      });
    };

    const shouldInclude = (filePath: string): boolean => {
      if (includePatterns.length === 0) return true;
      
      return includePatterns.some(pattern => {
        if (pattern.includes('**')) {
          const regex = new RegExp(pattern.replace(/\*\*/g, '.*'));
          return regex.test(filePath);
        }
        return filePath.includes(pattern);
      });
    };

    const walk = async (currentPath: string): Promise<void> => {
      const stat = await this.stat(currentPath);
      
      if (stat.isDirectory()) {
        const entries = await this.readDir(currentPath);
        for (const entry of entries) {
          const fullPath = path.join(currentPath, entry);
          if (!shouldIgnore(fullPath)) {
            await walk(fullPath);
          }
        }
      } else if (stat.isFile()) {
        if (!shouldIgnore(currentPath) && shouldInclude(currentPath)) {
          const content = await this.readFile(currentPath);
          files.push({
            path: currentPath,
            size: stat.size,
            mtime: stat.mtime,
            content
          });
        }
      }
    };

    await walk(dirPath);
    return files;
  }

  static async safeWrite(filePath: string, content: Buffer | string, backupPath?: string): Promise<void> {
    if (backupPath && await this.exists(filePath)) {
      await this.copyFile(filePath, backupPath);
    }
    
    const tempPath = filePath + '.tmp';
    await this.writeFile(tempPath, content);
    await fs.promises.rename(tempPath, filePath);
  }
}
