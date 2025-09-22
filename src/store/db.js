// Database Store für Pflege-Kopilot
// Wrapper um Electron IPC für lokale JSON-Persistenz
const DEFAULT_DB = {
    nurses: [],
    demand: {},
    config: {
        timezone: 'Europe/Berlin',
        minRestHours: 12,
        maxConsecutiveDays: 7
    },
    lastRota: {},
    lastReport: {},
    metadata: {
        version: '1.0.0',
        lastModified: new Date().toISOString(),
        created: new Date().toISOString()
    }
};
class DatabaseStore {
    constructor() {
        this.cache = {};
        this.initialized = false;
    }
    async init() {
        if (this.initialized)
            return;
        try {
            // Lade alle Daten aus der lokalen Datenbank
            const allData = await window.pkapi.getAll();
            this.cache = { ...DEFAULT_DB, ...allData };
            this.initialized = true;
        }
        catch (error) {
            console.warn('Fehler beim Laden der Datenbank, verwende Standardwerte:', error);
            this.cache = { ...DEFAULT_DB };
            this.initialized = true;
        }
    }
    async save() {
        try {
            await window.pkapi.set('database', this.cache);
            this.cache.metadata = {
                ...this.cache.metadata,
                lastModified: new Date().toISOString()
            };
        }
        catch (error) {
            console.error('Fehler beim Speichern der Datenbank:', error);
            throw error;
        }
    }
    // Nurses
    async getNurses() {
        await this.init();
        return this.cache.nurses || [];
    }
    async setNurses(nurses) {
        await this.init();
        this.cache.nurses = nurses;
        await this.save();
    }
    async addNurse(nurse) {
        const nurses = await this.getNurses();
        nurses.push(nurse);
        await this.setNurses(nurses);
    }
    async updateNurse(email, updatedNurse) {
        const nurses = await this.getNurses();
        const index = nurses.findIndex(n => n.email === email);
        if (index !== -1) {
            nurses[index] = updatedNurse;
            await this.setNurses(nurses);
        }
    }
    async deleteNurse(email) {
        const nurses = await this.getNurses();
        const filtered = nurses.filter(n => n.email !== email);
        await this.setNurses(filtered);
    }
    // Demand
    async getDemand() {
        await this.init();
        return this.cache.demand || {};
    }
    async setDemand(demand) {
        await this.init();
        this.cache.demand = demand;
        await this.save();
    }
    async getWeekDemand(monday) {
        const demand = await this.getDemand();
        return demand[monday] || [];
    }
    async setWeekDemand(monday, weekDemand) {
        const demand = await this.getDemand();
        demand[monday] = weekDemand;
        await this.setDemand(demand);
    }
    // Rota/Report
    async getLastRota() {
        await this.init();
        return this.cache.lastRota || {};
    }
    async setLastRota(rota) {
        await this.init();
        this.cache.lastRota = rota;
        await this.save();
    }
    async getLastReport() {
        await this.init();
        return this.cache.lastReport || {};
    }
    async setLastReport(report) {
        await this.init();
        this.cache.lastReport = report;
        await this.save();
    }
    // Config
    async getConfig() {
        await this.init();
        return this.cache.config || DEFAULT_DB.config;
    }
    async setConfig(config) {
        await this.init();
        this.cache.config = { ...this.cache.config, ...config };
        await this.save();
    }
    // Metadata
    async getMetadata() {
        await this.init();
        return this.cache.metadata || DEFAULT_DB.metadata;
    }
    // Utility
    async clearAll() {
        this.cache = { ...DEFAULT_DB };
        await this.save();
    }
    async exportData() {
        await this.init();
        return this.cache;
    }
    async importData(data) {
        this.cache = { ...DEFAULT_DB, ...data };
        await this.save();
    }
    // Backup/Restore
    async createBackup() {
        const data = await this.exportData();
        return JSON.stringify(data, null, 2);
    }
    async restoreFromBackup(backupJson) {
        try {
            const data = JSON.parse(backupJson);
            await this.importData(data);
        }
        catch (error) {
            throw new Error('Ungültiges Backup-Format');
        }
    }
    // Statistics
    async getStats() {
        const nurses = await this.getNurses();
        const demand = await this.getDemand();
        const rota = await this.getLastRota();
        return {
            nurses: {
                total: nurses.length,
                active: nurses.filter(n => n.active).length,
                inactive: nurses.filter(n => !n.active).length
            },
            demand: {
                totalWeeks: Object.keys(demand).length,
                totalRows: Object.values(demand).flat().length
            },
            rota: {
                totalWeeks: Object.keys(rota).length,
                totalAssigned: Object.values(rota).reduce((sum, week) => sum + week.assigned, 0),
                totalOpen: Object.values(rota).reduce((sum, week) => sum + week.open, 0)
            }
        };
    }
}
// Singleton-Instanz
export const db = new DatabaseStore();
// React Hooks für einfache Verwendung
export function useDatabase() {
    return {
        getNurses: () => db.getNurses(),
        setNurses: (nurses) => db.setNurses(nurses),
        addNurse: (nurse) => db.addNurse(nurse),
        updateNurse: (email, nurse) => db.updateNurse(email, nurse),
        deleteNurse: (email) => db.deleteNurse(email),
        getDemand: () => db.getDemand(),
        setDemand: (demand) => db.setDemand(demand),
        getWeekDemand: (monday) => db.getWeekDemand(monday),
        setWeekDemand: (monday, weekDemand) => db.setWeekDemand(monday, weekDemand),
        getLastRota: () => db.getLastRota(),
        setLastRota: (rota) => db.setLastRota(rota),
        getLastReport: () => db.getLastReport(),
        setLastReport: (report) => db.setLastReport(report),
        getConfig: () => db.getConfig(),
        setConfig: (config) => db.setConfig(config),
        getStats: () => db.getStats(),
        clearAll: () => db.clearAll(),
        createBackup: () => db.createBackup(),
        restoreFromBackup: (backup) => db.restoreFromBackup(backup)
    };
}
