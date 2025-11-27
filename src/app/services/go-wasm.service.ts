import { Injectable, NgZone } from '@angular/core';
import { BehaviorSubject, Observable } from 'rxjs';

import {
  GoWasmBridge,
  GoWasmState,
  ValidationResult,
  SnapshotInfo,
  MetricsData,
  LogLevel,
} from '../models/go-wasm.models';

declare global {
  interface Window {
    Go: new () => GoInstance;
    GoWasm: GoWasmBridge;
  }
}

interface GoInstance {
  importObject: WebAssembly.Imports;
  run(instance: WebAssembly.Instance): Promise<void>;
}

@Injectable({
  providedIn: 'root',
})
export class GoWasmService {
  private go: GoInstance | null = null;
  private wasmInstance: WebAssembly.Instance | null = null;

  private stateSubject = new BehaviorSubject<GoWasmState>(GoWasmState.UNLOADED);
  readonly state$ = this.stateSubject.asObservable();

  constructor(private ngZone: NgZone) {}

  /**
   * Inicializa o módulo Go WASM
   */
  async initialize(): Promise<void> {
    if (this.stateSubject.value === GoWasmState.READY) {
      return;
    }

    this.stateSubject.next(GoWasmState.LOADING);

    try {
      // Carrega wasm_exec.js
      await this.loadWasmExec();

      // Carrega e instancia o módulo WASM
      await this.loadWasmModule();

      // Aguarda Go WASM estar pronto
      await this.waitForReady();

      this.stateSubject.next(GoWasmState.READY);
      console.log('Go WASM module initialized');
    } catch (error) {
      console.error('Failed to initialize Go WASM:', error);
      this.stateSubject.next(GoWasmState.ERROR);
      throw error;
    }
  }

  /**
   * Carrega o script wasm_exec.js
   */
  private loadWasmExec(): Promise<void> {
    return new Promise((resolve, reject) => {
      if (window.Go) {
        resolve();
        return;
      }

      const script = document.createElement('script');
      script.src = '/wasm/wasm_exec.js';
      script.async = true;
      script.onload = () => resolve();
      script.onerror = () => reject(new Error('Failed to load wasm_exec.js'));
      document.head.appendChild(script);
    });
  }

  /**
   * Carrega o módulo WASM
   */
  private async loadWasmModule(): Promise<void> {
    this.go = new window.Go();

    const result = await WebAssembly.instantiateStreaming(
      fetch('/wasm/main.wasm'),
      this.go.importObject
    );

    this.wasmInstance = result.instance;

    // Executa o módulo Go (em background)
    this.ngZone.runOutsideAngular(() => {
      this.go!.run(this.wasmInstance!).catch((err: Error) => {
        console.error('Go WASM runtime error:', err);
      });
    });
  }

  /**
   * Aguarda GoWasm estar disponível
   */
  private async waitForReady(): Promise<void> {
    const maxAttempts = 50;
    let attempts = 0;

    while (!window.GoWasm && attempts < maxAttempts) {
      await new Promise((resolve) => setTimeout(resolve, 100));
      attempts++;
    }

    if (!window.GoWasm) {
      throw new Error('GoWasm not available after timeout');
    }
  }

  /**
   * Obtém versão do módulo
   */
  getVersion(): string {
    this.ensureReady();
    return window.GoWasm.getVersion();
  }

  /**
   * Salva configuração
   */
  saveConfig(key: string, value: string): boolean {
    this.ensureReady();
    return window.GoWasm.saveConfig(key, value);
  }

  /**
   * Carrega configuração
   */
  loadConfig(key: string): string {
    this.ensureReady();
    return window.GoWasm.loadConfig(key);
  }

  /**
   * Valida configuração
   */
  validateConfig(config: object): ValidationResult {
    this.ensureReady();
    return window.GoWasm.validateConfig(JSON.stringify(config));
  }

  /**
   * Cria snapshot
   */
  createSnapshot(name: string, data?: Uint8Array): SnapshotInfo {
    this.ensureReady();

    if (data) {
      // Converte Uint8Array para Array para passar ao Go
      const arrayData = Array.from(data);
      return (window.GoWasm as any).createSnapshot(name, arrayData);
    }

    return window.GoWasm.createSnapshot(name);
  }

  /**
   * Lista snapshots
   */
  listSnapshots(): SnapshotInfo[] {
    this.ensureReady();
    return window.GoWasm.listSnapshots();
  }

  /**
   * Remove snapshot
   */
  deleteSnapshot(id: string): boolean {
    this.ensureReady();
    return window.GoWasm.deleteSnapshot(id);
  }

  /**
   * Registra log
   */
  log(level: LogLevel, message: string, data?: Record<string, unknown>): void {
    this.ensureReady();
    window.GoWasm.log(level, message, data ? JSON.stringify(data) : undefined);
  }

  /**
   * Obtém métricas
   */
  getMetrics(): MetricsData {
    this.ensureReady();
    return window.GoWasm.getMetrics();
  }

  /**
   * Reseta métricas
   */
  resetMetrics(): void {
    this.ensureReady();
    window.GoWasm.resetMetrics();
  }

  /**
   * Gera ID de sessão
   */
  generateSessionId(): string {
    this.ensureReady();
    return (window.GoWasm as any).generateSessionId();
  }

  /**
   * Verifica se está pronto
   */
  isReady(): boolean {
    return this.stateSubject.value === GoWasmState.READY && !!window.GoWasm;
  }

  /**
   * Obtém estado atual
   */
  getState(): GoWasmState {
    return this.stateSubject.value;
  }

  /**
   * Garante que o módulo está pronto
   */
  private ensureReady(): void {
    if (!this.isReady()) {
      throw new Error('Go WASM module not ready');
    }
  }
}

