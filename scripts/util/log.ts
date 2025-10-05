import * as fs from 'fs';
import * as path from 'path';

export enum LogLevel {
  DEBUG = 0,
  INFO = 1,
  WARN = 2,
  ERROR = 3
}

export class Logger {
  private static logLevel: LogLevel = LogLevel.INFO;
  private static logFile?: string;

  static setLevel(level: LogLevel): void {
    this.logLevel = level;
  }

  static setLogFile(filePath: string): void {
    this.logFile = filePath;
  }

  private static formatMessage(level: string, message: string, ...args: any[]): string {
    const timestamp = new Date().toISOString();
    const formattedArgs = args.length > 0 ? ' ' + args.map(arg => 
      typeof arg === 'object' ? JSON.stringify(arg, null, 2) : String(arg)
    ).join(' ') : '';
    
    return `[${timestamp}] [${level}] ${message}${formattedArgs}`;
  }

  private static async writeToFile(message: string): Promise<void> {
    if (this.logFile) {
      try {
        await fs.promises.appendFile(this.logFile, message + '\n');
      } catch (error) {
        console.error('Failed to write to log file:', error);
      }
    }
  }

  static debug(message: string, ...args: any[]): void {
    if (this.logLevel <= LogLevel.DEBUG) {
      const formatted = this.formatMessage('DEBUG', message, ...args);
      console.debug(formatted);
      this.writeToFile(formatted);
    }
  }

  static info(message: string, ...args: any[]): void {
    if (this.logLevel <= LogLevel.INFO) {
      const formatted = this.formatMessage('INFO', message, ...args);
      console.log(formatted);
      this.writeToFile(formatted);
    }
  }

  static warn(message: string, ...args: any[]): void {
    if (this.logLevel <= LogLevel.WARN) {
      const formatted = this.formatMessage('WARN', message, ...args);
      console.warn(formatted);
      this.writeToFile(formatted);
    }
  }

  static error(message: string, ...args: any[]): void {
    if (this.logLevel <= LogLevel.ERROR) {
      const formatted = this.formatMessage('ERROR', message, ...args);
      console.error(formatted);
      this.writeToFile(formatted);
    }
  }
}

export class GuardLogger {
  private static reportFile = 'docs/GUARD_REPORT.md';

  static async logGuardAction(action: string, details: any): Promise<void> {
    const timestamp = new Date().toISOString();
    const report = {
      timestamp,
      action,
      details
    };

    try {
      await fs.promises.appendFile(this.reportFile, JSON.stringify(report, null, 2) + '\n\n');
    } catch (error) {
      Logger.error('Failed to write guard report:', error);
    }
  }

  static async writeReport(title: string, content: string): Promise<void> {
    const report = `# ${title}\n\nGenerated: ${new Date().toISOString()}\n\n${content}\n`;
    
    try {
      await fs.promises.writeFile(this.reportFile, report);
    } catch (error) {
      Logger.error('Failed to write guard report:', error);
    }
  }

  static async appendReport(content: string): Promise<void> {
    try {
      await fs.promises.appendFile(this.reportFile, content + '\n');
    } catch (error) {
      Logger.error('Failed to append to guard report:', error);
    }
  }
}

export class CLIFormatter {
  static success(message: string): void {
    console.log(`✅ ${message}`);
  }

  static error(message: string): void {
    console.log(`❌ ${message}`);
  }

  static warning(message: string): void {
    console.log(`⚠️  ${message}`);
  }

  static info(message: string): void {
    console.log(`ℹ️  ${message}`);
  }

  static progress(message: string): void {
    console.log(`🔄 ${message}`);
  }

  static header(message: string): void {
    console.log(`\n🔒 ${message}`);
    console.log('='.repeat(message.length + 3));
  }

  static subheader(message: string): void {
    console.log(`\n📋 ${message}`);
    console.log('-'.repeat(message.length + 3));
  }

  static list(items: string[]): void {
    items.forEach((item, index) => {
      console.log(`  ${index + 1}. ${item}`);
    });
  }

  static table(headers: string[], rows: string[][]): void {
    const colWidths = headers.map((header, i) => 
      Math.max(header.length, ...rows.map(row => row[i]?.length || 0))
    );

    const separator = colWidths.map(width => '-'.repeat(width)).join(' | ');
    const headerRow = headers.map((header, i) => 
      header.padEnd(colWidths[i])
    ).join(' | ');

    console.log(headerRow);
    console.log(separator);
    
    rows.forEach(row => {
      const rowStr = row.map((cell, i) => 
        (cell || '').padEnd(colWidths[i])
      ).join(' | ');
      console.log(rowStr);
    });
  }
}






