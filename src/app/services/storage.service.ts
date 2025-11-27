import { Injectable } from '@angular/core';
import { Observable, from, of } from 'rxjs';
import { catchError, map } from 'rxjs/operators';

const DB_NAME = 'linux-emulator-db';
const DB_VERSION = 1;
const STORE_SNAPSHOTS = 'snapshots';
const STORE_CONFIG = 'config';

export interface StoredSnapshot {
  id: string;
  name: string;
  timestamp: number;
  size: number;
  data: ArrayBuffer;
}

@Injectable({
  providedIn: 'root',
})
export class StorageService {
  private db: IDBDatabase | null = null;

  constructor() {
    this.initDatabase();
  }

  /**
   * Inicializa o banco de dados IndexedDB
   */
  private async initDatabase(): Promise<void> {
    return new Promise((resolve, reject) => {
      const request = indexedDB.open(DB_NAME, DB_VERSION);

      request.onerror = () => {
        console.error('Failed to open IndexedDB:', request.error);
        reject(request.error);
      };

      request.onsuccess = () => {
        this.db = request.result;
        resolve();
      };

      request.onupgradeneeded = (event) => {
        const db = (event.target as IDBOpenDBRequest).result;

        // Store para snapshots
        if (!db.objectStoreNames.contains(STORE_SNAPSHOTS)) {
          const snapshotStore = db.createObjectStore(STORE_SNAPSHOTS, {
            keyPath: 'id',
          });
          snapshotStore.createIndex('name', 'name', { unique: false });
          snapshotStore.createIndex('timestamp', 'timestamp', { unique: false });
        }

        // Store para configurações
        if (!db.objectStoreNames.contains(STORE_CONFIG)) {
          db.createObjectStore(STORE_CONFIG, { keyPath: 'key' });
        }
      };
    });
  }

  /**
   * Garante que o banco está pronto
   */
  private async ensureDb(): Promise<IDBDatabase> {
    if (this.db) return this.db;

    await this.initDatabase();
    if (!this.db) throw new Error('Database not available');
    return this.db;
  }

  // === Snapshots ===

  /**
   * Salva um snapshot
   */
  async saveSnapshot(snapshot: StoredSnapshot): Promise<void> {
    const db = await this.ensureDb();

    return new Promise((resolve, reject) => {
      const transaction = db.transaction([STORE_SNAPSHOTS], 'readwrite');
      const store = transaction.objectStore(STORE_SNAPSHOTS);

      const request = store.put(snapshot);

      request.onsuccess = () => resolve();
      request.onerror = () => reject(request.error);
    });
  }

  /**
   * Obtém um snapshot por ID
   */
  async getSnapshot(id: string): Promise<StoredSnapshot | null> {
    const db = await this.ensureDb();

    return new Promise((resolve, reject) => {
      const transaction = db.transaction([STORE_SNAPSHOTS], 'readonly');
      const store = transaction.objectStore(STORE_SNAPSHOTS);

      const request = store.get(id);

      request.onsuccess = () => resolve(request.result || null);
      request.onerror = () => reject(request.error);
    });
  }

  /**
   * Lista todos os snapshots (sem dados)
   */
  async listSnapshots(): Promise<Omit<StoredSnapshot, 'data'>[]> {
    const db = await this.ensureDb();

    return new Promise((resolve, reject) => {
      const transaction = db.transaction([STORE_SNAPSHOTS], 'readonly');
      const store = transaction.objectStore(STORE_SNAPSHOTS);

      const request = store.getAll();

      request.onsuccess = () => {
        const snapshots = request.result.map(
          ({ data, ...snapshot }: StoredSnapshot) => snapshot
        );
        resolve(snapshots);
      };
      request.onerror = () => reject(request.error);
    });
  }

  /**
   * Remove um snapshot
   */
  async deleteSnapshot(id: string): Promise<void> {
    const db = await this.ensureDb();

    return new Promise((resolve, reject) => {
      const transaction = db.transaction([STORE_SNAPSHOTS], 'readwrite');
      const store = transaction.objectStore(STORE_SNAPSHOTS);

      const request = store.delete(id);

      request.onsuccess = () => resolve();
      request.onerror = () => reject(request.error);
    });
  }

  /**
   * Remove todos os snapshots
   */
  async clearSnapshots(): Promise<void> {
    const db = await this.ensureDb();

    return new Promise((resolve, reject) => {
      const transaction = db.transaction([STORE_SNAPSHOTS], 'readwrite');
      const store = transaction.objectStore(STORE_SNAPSHOTS);

      const request = store.clear();

      request.onsuccess = () => resolve();
      request.onerror = () => reject(request.error);
    });
  }

  // === Configurações ===

  /**
   * Salva uma configuração
   */
  async setConfig<T>(key: string, value: T): Promise<void> {
    const db = await this.ensureDb();

    return new Promise((resolve, reject) => {
      const transaction = db.transaction([STORE_CONFIG], 'readwrite');
      const store = transaction.objectStore(STORE_CONFIG);

      const request = store.put({ key, value });

      request.onsuccess = () => resolve();
      request.onerror = () => reject(request.error);
    });
  }

  /**
   * Obtém uma configuração
   */
  async getConfig<T>(key: string): Promise<T | null> {
    const db = await this.ensureDb();

    return new Promise((resolve, reject) => {
      const transaction = db.transaction([STORE_CONFIG], 'readonly');
      const store = transaction.objectStore(STORE_CONFIG);

      const request = store.get(key);

      request.onsuccess = () => {
        resolve(request.result?.value ?? null);
      };
      request.onerror = () => reject(request.error);
    });
  }

  /**
   * Remove uma configuração
   */
  async deleteConfig(key: string): Promise<void> {
    const db = await this.ensureDb();

    return new Promise((resolve, reject) => {
      const transaction = db.transaction([STORE_CONFIG], 'readwrite');
      const store = transaction.objectStore(STORE_CONFIG);

      const request = store.delete(key);

      request.onsuccess = () => resolve();
      request.onerror = () => reject(request.error);
    });
  }

  // === LocalStorage (fallback) ===

  /**
   * Salva no localStorage
   */
  setLocal(key: string, value: unknown): void {
    try {
      localStorage.setItem(
        `linux-emulator:${key}`,
        JSON.stringify(value)
      );
    } catch (error) {
      console.error('localStorage setItem failed:', error);
    }
  }

  /**
   * Obtém do localStorage
   */
  getLocal<T>(key: string): T | null {
    try {
      const item = localStorage.getItem(`linux-emulator:${key}`);
      return item ? JSON.parse(item) : null;
    } catch {
      return null;
    }
  }

  /**
   * Remove do localStorage
   */
  removeLocal(key: string): void {
    localStorage.removeItem(`linux-emulator:${key}`);
  }

  /**
   * Limpa todo o localStorage do app
   */
  clearLocal(): void {
    const keysToRemove: string[] = [];

    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (key?.startsWith('linux-emulator:')) {
        keysToRemove.push(key);
      }
    }

    keysToRemove.forEach((key) => localStorage.removeItem(key));
  }
}

