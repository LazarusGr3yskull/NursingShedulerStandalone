// Database Store für Pflege-Kopilot
// Wrapper um Electron IPC für lokale JSON-Persistenz

import { Nurse, DemandRow, WeekResult } from '../engine/types';

// TypeScript-Deklaration für Electron API
declare global {
  interface Window {
    pkapi: {
      get: (key: string) => Promise<any>;
      set: (key: string, value: any) => Promise<void>;
      getAll: () => Promise<Record<string, any>>;
      clear: () => Promise<void>;
    };
  }
}

export interface Database {
  nurses: Nurse[];
  demand: Record<string, DemandRow[]>;
  config: {
    timezone: string;
    minRestHours: number;
    maxConsecutiveDays: number;
  };
  lastRota: Record<string, WeekResult>;
  lastReport: Record<string, WeekResult>;
  metadata: {
    version: string;
    lastModified: string;
    created: string;
  };
}

const DEFAULT_DB: Database = {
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
  private cache: Partial<Database> = {};
  private initialized = false;

  async init(): Promise<void> {
    if (this.initialized) return;
    
    try {
      // Lade alle Daten aus der lokalen Datenbank
      const allData = await window.pkapi.getAll();
      this.cache = { ...DEFAULT_DB, ...allData };
      this.initialized = true;
    } catch (error) {
      console.warn('Fehler beim Laden der Datenbank, verwende Standardwerte:', error);
      this.cache = { ...DEFAULT_DB };
      this.initialized = true;
    }
  }

  private async save(): Promise<void> {
    try {
      await window.pkapi.set('database', this.cache);
      this.cache.metadata = {
        ...this.cache.metadata!,
        lastModified: new Date().toISOString()
      };
    } catch (error) {
      console.error('Fehler beim Speichern der Datenbank:', error);
      throw error;
    }
  }

  // Nurses
  async getNurses(): Promise<Nurse[]> {
    await this.init();
    return this.cache.nurses || [];
  }

  async setNurses(nurses: Nurse[]): Promise<void> {
    await this.init();
    this.cache.nurses = nurses;
    await this.save();
  }

  async addNurse(nurse: Nurse): Promise<void> {
    const nurses = await this.getNurses();
    nurses.push(nurse);
    await this.setNurses(nurses);
  }

  async updateNurse(email: string, updatedNurse: Nurse): Promise<void> {
    const nurses = await this.getNurses();
    const index = nurses.findIndex(n => n.email === email);
    if (index !== -1) {
      nurses[index] = updatedNurse;
      await this.setNurses(nurses);
    }
  }

  async deleteNurse(email: string): Promise<void> {
    const nurses = await this.getNurses();
    const filtered = nurses.filter(n => n.email !== email);
    await this.setNurses(filtered);
  }

  // Demand
  async getDemand(): Promise<Record<string, DemandRow[]>> {
    await this.init();
    return this.cache.demand || {};
  }

  async setDemand(demand: Record<string, DemandRow[]>): Promise<void> {
    await this.init();
    this.cache.demand = demand;
    await this.save();
  }

  async getWeekDemand(monday: string): Promise<DemandRow[]> {
    const demand = await this.getDemand();
    return demand[monday] || [];
  }

  async setWeekDemand(monday: string, weekDemand: DemandRow[]): Promise<void> {
    const demand = await this.getDemand();
    demand[monday] = weekDemand;
    await this.setDemand(demand);
  }

  // Rota/Report
  async getLastRota(): Promise<Record<string, WeekResult>> {
    await this.init();
    return this.cache.lastRota || {};
  }

  async setLastRota(rota: Record<string, WeekResult>): Promise<void> {
    await this.init();
    this.cache.lastRota = rota;
    await this.save();
  }

  async getLastReport(): Promise<Record<string, WeekResult>> {
    await this.init();
    return this.cache.lastReport || {};
  }

  async setLastReport(report: Record<string, WeekResult>): Promise<void> {
    await this.init();
    this.cache.lastReport = report;
    await this.save();
  }

  // Config
  async getConfig(): Promise<Database['config']> {
    await this.init();
    return this.cache.config || DEFAULT_DB.config;
  }

  async setConfig(config: Partial<Database['config']>): Promise<void> {
    await this.init();
    this.cache.config = { ...this.cache.config!, ...config };
    await this.save();
  }

  // Metadata
  async getMetadata(): Promise<Database['metadata']> {
    await this.init();
    return this.cache.metadata || DEFAULT_DB.metadata;
  }

  // Utility
  async clearAll(): Promise<void> {
    this.cache = { ...DEFAULT_DB };
    await this.save();
  }

  async exportData(): Promise<Database> {
    await this.init();
    return this.cache as Database;
  }

  async importData(data: Partial<Database>): Promise<void> {
    this.cache = { ...DEFAULT_DB, ...data };
    await this.save();
  }

  // Backup/Restore
  async createBackup(): Promise<string> {
    const data = await this.exportData();
    return JSON.stringify(data, null, 2);
  }

  async restoreFromBackup(backupJson: string): Promise<void> {
    try {
      const data = JSON.parse(backupJson);
      await this.importData(data);
    } catch (error) {
      throw new Error('Ungültiges Backup-Format');
    }
  }

  // Statistics
  async getStats(): Promise<{
    nurses: { total: number; active: number; inactive: number };
    demand: { totalWeeks: number; totalRows: number };
    rota: { totalWeeks: number; totalAssigned: number; totalOpen: number };
  }> {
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
    setNurses: (nurses: Nurse[]) => db.setNurses(nurses),
    addNurse: (nurse: Nurse) => db.addNurse(nurse),
    updateNurse: (email: string, nurse: Nurse) => db.updateNurse(email, nurse),
    deleteNurse: (email: string) => db.deleteNurse(email),
    
    getDemand: () => db.getDemand(),
    setDemand: (demand: Record<string, DemandRow[]>) => db.setDemand(demand),
    getWeekDemand: (monday: string) => db.getWeekDemand(monday),
    setWeekDemand: (monday: string, weekDemand: DemandRow[]) => db.setWeekDemand(monday, weekDemand),
    
    getLastRota: () => db.getLastRota(),
    setLastRota: (rota: Record<string, WeekResult>) => db.setLastRota(rota),
    getLastReport: () => db.getLastReport(),
    setLastReport: (report: Record<string, WeekResult>) => db.setLastReport(report),
    
    getConfig: () => db.getConfig(),
    setConfig: (config: Partial<Database['config']>) => db.setConfig(config),
    
    getStats: () => db.getStats(),
    clearAll: () => db.clearAll(),
    createBackup: () => db.createBackup(),
    restoreFromBackup: (backup: string) => db.restoreFromBackup(backup)
  };
}





