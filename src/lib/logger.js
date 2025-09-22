// Logger für Pflege-Kopilot
// Ring-Buffer basiertes Logging mit Levels und Namespaces
class Logger {
    constructor() {
        this.buffer = [];
        this.maxSize = 1000;
        this.operations = new Map();
    }
    addEntry(level, namespace, message, data) {
        const entry = {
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
        }
        else {
            console[consoleMethod](prefix, message);
        }
        // Send to main process for file logging
        if (typeof window !== 'undefined' && window.pkapi?.log) {
            window.pkapi.log(entry);
        }
    }
    debug(namespace, message, data) {
        this.addEntry('debug', namespace, message, data);
    }
    info(namespace, message, data) {
        this.addEntry('info', namespace, message, data);
    }
    warn(namespace, message, data) {
        this.addEntry('warn', namespace, message, data);
    }
    error(namespace, message, data) {
        this.addEntry('error', namespace, message, data);
    }
    startOp(operation, namespace, data) {
        const context = {
            operation,
            startTime: Date.now(),
            data
        };
        this.operations.set(operation, context);
        this.info(namespace, `Operation started: ${operation}`, data);
        return context;
    }
    endOk(operation, namespace, message, data) {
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
    endErr(operation, namespace, error, data) {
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
    getLogs(level, namespace, limit) {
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
    clear() {
        this.buffer = [];
        this.operations.clear();
    }
    getStats() {
        const byLevel = {
            debug: 0,
            info: 0,
            warn: 0,
            error: 0
        };
        const byNamespace = {};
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
            memory: performance.memory ? {
                used: Math.round(performance.memory.usedJSHeapSize / 1024 / 1024),
                total: Math.round(performance.memory.totalJSHeapSize / 1024 / 1024),
                limit: Math.round(performance.memory.jsHeapSizeLimit / 1024 / 1024)
            } : 'N/A',
            logs: stats,
            timestamp: new Date().toISOString()
        });
    },
    // Function execution tracking
    functionCall: (fnName, args, context) => {
        logger.debug('DEBUG', `FUNCTION.CALL: ${fnName}`, { args, context });
    },
    functionReturn: (fnName, result, duration) => {
        logger.debug('DEBUG', `FUNCTION.RETURN: ${fnName}`, { result, duration: duration ? `${duration}ms` : undefined });
    },
    // Error analysis
    errorAnalysis: (error, context) => {
        logger.error('DEBUG', 'ERROR.ANALYSIS', {
            message: error.message,
            stack: error.stack,
            context,
            timestamp: new Date().toISOString()
        });
    },
    // Performance monitoring
    performance: (operation, startTime, data) => {
        const duration = Date.now() - startTime;
        logger.info('DEBUG', `PERFORMANCE: ${operation}`, { duration: `${duration}ms`, data });
    }
};
// Convenience functions for common namespaces
export const demandLogger = {
    monthStart: (mode) => logger.startOp('DEMAND.MONTH.START', 'DEMAND', { mode }),
    monthEnd: (mode, count) => logger.endOk('DEMAND.MONTH.START', 'DEMAND', 'DEMAND.MONTH.END', { mode, count }),
    addStart: (row) => logger.startOp('DEMAND.ADD.START', 'DEMAND', row),
    addEnd: (row) => logger.endOk('DEMAND.ADD.START', 'DEMAND', 'DEMAND.ADD.END', row),
    // Enhanced debugging
    monthFill: (mode, year, month) => logger.startOp('DEMAND.MONTH.FILL', 'DEMAND', { mode, year, month }),
    monthFillEnd: (mode, totalRows, weeks) => logger.endOk('DEMAND.MONTH.FILL', 'DEMAND', 'DEMAND.MONTH.FILL.END', { mode, totalRows, weeks })
};
export const genLogger = {
    weekStart: (week) => logger.startOp('GEN.WEEK.START', 'GENERATOR', { week }),
    weekEnd: (week, assigned, open) => logger.endOk('GEN.WEEK.START', 'GENERATOR', 'GEN.WEEK.END', { week, assigned, open }),
    summary: (totalAssigned, totalOpen) => logger.info('GENERATOR', 'GEN.SUMMARY', { totalAssigned, totalOpen }),
    // Enhanced debugging
    monthStart: (nurses) => logger.startOp('GEN.MONTH', 'GENERATOR', { nurses }),
    monthEnd: (totalAssigned, totalOpen, weeks, coverage) => logger.endOk('GEN.MONTH', 'GENERATOR', 'GEN.MONTH.END', { totalAssigned, totalOpen, weeks, coverage })
};
export const assignLogger = {
    try: (nurse, demand) => logger.startOp('ASSIGN.MANUAL.TRY', 'ASSIGN', { nurse, demand }),
    ok: (nurse, demand) => logger.endOk('ASSIGN.MANUAL.TRY', 'ASSIGN', 'ASSIGN.MANUAL.OK', { nurse, demand }),
    fail: (nurse, demand, reasons) => logger.endErr('ASSIGN.MANUAL.TRY', 'ASSIGN', 'ASSIGN.MANUAL.FAIL', { nurse, demand, reasons }),
    // Enhanced debugging
    dryRun: (nurse, demand, result) => logger.debug('ASSIGN', 'DRY_RUN', { nurse, demand, result }),
    commit: (nurse, demand, slot) => logger.info('ASSIGN', 'COMMIT', { nurse, demand, slot })
};
export const rotaLogger = {
    renderDay: (date, assigned, needed) => logger.info('ROTA', 'ROTA.UI.RENDER.DAY', { date, assigned, needed, diff: needed - assigned }),
    // Enhanced debugging
    renderWeek: (week, stats) => logger.info('ROTA', 'ROTA.UI.RENDER.WEEK', { week, stats }),
    buttonClick: (button, context) => logger.debug('ROTA', 'BUTTON.CLICK', { button, context })
};
// UI debugging
export const uiLogger = {
    tabChange: (from, to) => logger.debug('UI', 'TAB.CHANGE', { from, to }),
    buttonClick: (button, context) => logger.debug('UI', 'BUTTON.CLICK', { button, context }),
    modalOpen: (modal, context) => logger.debug('UI', 'MODAL.OPEN', { modal, context }),
    modalClose: (modal, result) => logger.debug('UI', 'MODAL.CLOSE', { modal, result }),
    error: (component, error, context) => logger.error('UI', `ERROR.${component}`, { error, context })
};
