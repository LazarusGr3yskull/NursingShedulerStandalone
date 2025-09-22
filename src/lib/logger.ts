// Logger für Pflege-Kopilot
// Ring-Buffer basiertes Logging mit Levels und Namespaces

export type LogLevel = 'debug' | 'info' | 'warn' | 'error';

export interface LogEntry {
  timestamp: string;
  level: LogLevel;
  namespace: string;
  message: string;
  data?: any;
  operation?: string;
  duration?: number;
}

export interface OperationContext {
  operation: string;
  startTime: number;
  data?: any;
}

class Logger {
  private buffer: LogEntry[] = [];
  private maxSize = 1000;
  private operations = new Map<string, OperationContext>();

  private addEntry(level: LogLevel, namespace: string, message: string, data?: any): void {
    const entry: LogEntry = {
      timestamp: new Date().toISOString(),
      level,
      namespace,
      message,
      data
    };

    this.buffer.push(entry);
    
    // Ring-Buffer: Entferne älteste Einträge
    if (this.buffer.length > this.maxSize) {
      this.buffer = this.buffer.slice(-this.maxSize);
    }

    // Console output
    const prefix = `[${entry.timestamp}] [${level.toUpperCase()}] [${namespace}]`;
    const consoleMethod = level === 'error' ? 'error' : 
                         level === 'warn' ? 'warn' : 
                         level === 'debug' ? 'log' : 'log';
    
    if (data) {
      console[consoleMethod](prefix, message, data);
    } else {
      console[consoleMethod](prefix, message);
    }

    // Send to main process for file logging
    if (typeof window !== 'undefined' && (window as any).pkapi?.log) {
      (window as any).pkapi.log(entry);
    }
  }

  debug(namespace: string, message: string, data?: any): void {
    this.addEntry('debug', namespace, message, data);
  }

  info(namespace: string, message: string, data?: any): void {
    this.addEntry('info', namespace, message, data);
  }

  warn(namespace: string, message: string, data?: any): void {
    this.addEntry('warn', namespace, message, data);
  }

  error(namespace: string, message: string, data?: any): void {
    this.addEntry('error', namespace, message, data);
  }

  startOp(operation: string, namespace: string, data?: any): OperationContext {
    const context: OperationContext = {
      operation,
      startTime: Date.now(),
      data
    };
    
    this.operations.set(operation, context);
    this.info(namespace, `Operation started: ${operation}`, data);
    
    return context;
  }

  endOk(operation: string, namespace: string, message?: string, data?: any): void {
    const context = this.operations.get(operation);
    if (!context) {
      this.warn(namespace, `Operation not found: ${operation}`);
      return;
    }

    const duration = Date.now() - context.startTime;
    this.operations.delete(operation);
    
    this.info(namespace, message || `Operation completed: ${operation}`, {
      ...data,
      duration: `${duration}ms`
    });
  }

  endErr(operation: string, namespace: string, error: Error | string, data?: any): void {
    const context = this.operations.get(operation);
    if (!context) {
      this.warn(namespace, `Operation not found: ${operation}`);
      return;
    }

    const duration = Date.now() - context.startTime;
    this.operations.delete(operation);
    
    this.error(namespace, `Operation failed: ${operation}`, {
      error: error instanceof Error ? error.message : error,
      stack: error instanceof Error ? error.stack : undefined,
      ...data,
      duration: `${duration}ms`
    });
  }

  getLogs(level?: LogLevel, namespace?: string, limit?: number): LogEntry[] {
    let filtered = this.buffer;
    
    if (level) {
      filtered = filtered.filter(entry => entry.level === level);
    }
    
    if (namespace) {
      filtered = filtered.filter(entry => entry.namespace === namespace);
    }
    
    if (limit) {
      filtered = filtered.slice(-limit);
    }
    
    return filtered;
  }

  clear(): void {
    this.buffer = [];
    this.operations.clear();
  }

  getStats(): {
    total: number;
    byLevel: Record<LogLevel, number>;
    byNamespace: Record<string, number>;
    activeOperations: number;
  } {
    const byLevel: Record<LogLevel, number> = {
      debug: 0,
      info: 0,
      warn: 0,
      error: 0
    };
    
    const byNamespace: Record<string, number> = {};
    
    this.buffer.forEach(entry => {
      byLevel[entry.level]++;
      byNamespace[entry.namespace] = (byNamespace[entry.namespace] || 0) + 1;
    });
    
    return {
      total: this.buffer.length,
      byLevel,
      byNamespace,
      activeOperations: this.operations.size
    };
  }
}

// Singleton instance
export const logger = new Logger();

// Enhanced debugging utilities
export const debugLogger = {
  // System health checks
  systemCheck: () => {
    const stats = logger.getStats();
    logger.info('DEBUG', 'SYSTEM.CHECK', {
      memory: (performance as any).memory ? {
        used: Math.round((performance as any).memory.usedJSHeapSize / 1024 / 1024),
        total: Math.round((performance as any).memory.totalJSHeapSize / 1024 / 1024),
        limit: Math.round((performance as any).memory.jsHeapSizeLimit / 1024 / 1024)
      } : 'N/A',
      logs: stats,
      timestamp: new Date().toISOString()
    });
  },
  
  // Function execution tracking
  functionCall: (fnName: string, args: any[], context?: any) => {
    logger.debug('DEBUG', `FUNCTION.CALL: ${fnName}`, { args, context });
  },
  
  functionReturn: (fnName: string, result: any, duration?: number) => {
    logger.debug('DEBUG', `FUNCTION.RETURN: ${fnName}`, { result, duration: duration ? `${duration}ms` : undefined });
  },
  
  // Error analysis
  errorAnalysis: (error: Error, context: any) => {
    logger.error('DEBUG', 'ERROR.ANALYSIS', {
      message: error.message,
      stack: error.stack,
      context,
      timestamp: new Date().toISOString()
    });
  },
  
  // Performance monitoring
  performance: (operation: string, startTime: number, data?: any) => {
    const duration = Date.now() - startTime;
    logger.info('DEBUG', `PERFORMANCE: ${operation}`, { duration: `${duration}ms`, data });
  }
};

// Convenience functions for common namespaces
export const demandLogger = {
  monthStart: (mode: string) => logger.startOp('DEMAND.MONTH.START', 'DEMAND', { mode }),
  monthEnd: (mode: string, count: number) => logger.endOk('DEMAND.MONTH.START', 'DEMAND', 'DEMAND.MONTH.END', { mode, count }),
  addStart: (row: any) => logger.startOp('DEMAND.ADD.START', 'DEMAND', row),
  addEnd: (row: any) => logger.endOk('DEMAND.ADD.START', 'DEMAND', 'DEMAND.ADD.END', row),
  // Enhanced debugging
  monthFill: (mode: string, year: number, month: number) => logger.startOp('DEMAND.MONTH.FILL', 'DEMAND', { mode, year, month }),
  monthFillEnd: (mode: string, totalRows: number, weeks: number) => logger.endOk('DEMAND.MONTH.FILL', 'DEMAND', 'DEMAND.MONTH.FILL.END', { mode, totalRows, weeks })
};

export const genLogger = {
  weekStart: (week: string) => logger.startOp('GEN.WEEK.START', 'GENERATOR', { week }),
  weekEnd: (week: string, assigned: number, open: number) => logger.endOk('GEN.WEEK.START', 'GENERATOR', 'GEN.WEEK.END', { week, assigned, open }),
  summary: (totalAssigned: number, totalOpen: number) => logger.info('GENERATOR', 'GEN.SUMMARY', { totalAssigned, totalOpen }),
  // Enhanced debugging
  monthStart: (nurses: number) => logger.startOp('GEN.MONTH', 'GENERATOR', { nurses }),
  monthEnd: (totalAssigned: number, totalOpen: number, weeks: number, coverage: number) => logger.endOk('GEN.MONTH', 'GENERATOR', 'GEN.MONTH.END', { totalAssigned, totalOpen, weeks, coverage })
};

export const assignLogger = {
  try: (nurse: string, demand: any) => logger.startOp('ASSIGN.MANUAL.TRY', 'ASSIGN', { nurse, demand }),
  ok: (nurse: string, demand: any) => logger.endOk('ASSIGN.MANUAL.TRY', 'ASSIGN', 'ASSIGN.MANUAL.OK', { nurse, demand }),
  fail: (nurse: string, demand: any, reasons: string[]) => logger.endErr('ASSIGN.MANUAL.TRY', 'ASSIGN', 'ASSIGN.MANUAL.FAIL', { nurse, demand, reasons }),
  // Enhanced debugging
  dryRun: (nurse: string, demand: any, result: any) => logger.debug('ASSIGN', 'DRY_RUN', { nurse, demand, result }),
  commit: (nurse: string, demand: any, slot: number) => logger.info('ASSIGN', 'COMMIT', { nurse, demand, slot })
};

export const rotaLogger = {
  renderDay: (date: string, assigned: number, needed: number) => logger.info('ROTA', 'ROTA.UI.RENDER.DAY', { date, assigned, needed, diff: needed - assigned }),
  // Enhanced debugging
  renderWeek: (week: string, stats: any) => logger.info('ROTA', 'ROTA.UI.RENDER.WEEK', { week, stats }),
  buttonClick: (button: string, context: any) => logger.debug('ROTA', 'BUTTON.CLICK', { button, context })
};

// UI debugging
export const uiLogger = {
  tabChange: (from: string, to: string) => logger.debug('UI', 'TAB.CHANGE', { from, to }),
  buttonClick: (button: string, context: any) => logger.debug('UI', 'BUTTON.CLICK', { button, context }),
  modalOpen: (modal: string, context: any) => logger.debug('UI', 'MODAL.OPEN', { modal, context }),
  modalClose: (modal: string, result?: any) => logger.debug('UI', 'MODAL.CLOSE', { modal, result }),
  error: (component: string, error: any, context?: any) => logger.error('UI', `ERROR.${component}`, { error, context })
};
