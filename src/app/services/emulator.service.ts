import { Injectable, NgZone } from '@angular/core';
import { BehaviorSubject, Observable, interval } from 'rxjs';
import { Terminal } from 'xterm';

import {
  EmulatorState,
  EmulatorMetrics,
  LinuxImage,
  EmulatorConfig,
} from '../models/emulator.models';
import type { V86Starter, V86StarterOptions } from '../types/v86';

@Injectable({
  providedIn: 'root',
})
export class EmulatorService {
  private emulator: V86Starter | null = null;
  private terminal: Terminal | null = null;
  private currentImage: LinuxImage | null = null;
  private startTime = 0;
  private metricsInterval?: ReturnType<typeof setInterval>;

  // Observables
  private stateSubject = new BehaviorSubject<EmulatorState>(EmulatorState.IDLE);
  private metricsSubject = new BehaviorSubject<EmulatorMetrics>({
    ips: 0,
    memoryUsage: 0,
    uptime: 0,
    state: EmulatorState.IDLE,
  });
  private loadingProgressSubject = new BehaviorSubject<number>(0);
  private serialOutputSubject = new BehaviorSubject<string>('');

  readonly state$ = this.stateSubject.asObservable();
  readonly metrics$ = this.metricsSubject.asObservable();
  readonly loadingProgress$ = this.loadingProgressSubject.asObservable();
  readonly serialOutput$ = this.serialOutputSubject.asObservable();

  constructor(private ngZone: NgZone) {
    this.loadV86Script();
  }

  /**
   * Carrega o script v86 dinamicamente
   */
  private async loadV86Script(): Promise<void> {
    if ((window as any).V86) return;

    return new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.src = '/v86/libv86.js';
      script.async = true;
      script.onload = () => resolve();
      script.onerror = () => reject(new Error('Failed to load v86'));
      document.head.appendChild(script);
    });
  }

  /**
   * Aguarda v86 estar disponível
   */
  private async waitForV86(): Promise<void> {
    const maxAttempts = 50;
    let attempts = 0;

    while (!(window as any).V86 && attempts < maxAttempts) {
      await new Promise((resolve) => setTimeout(resolve, 100));
      attempts++;
    }

    if (!(window as any).V86) {
      throw new Error('v86 not available');
    }
  }

  /**
   * Inicia o emulador com uma imagem Linux
   */
  async start(image: LinuxImage, terminal: Terminal): Promise<void> {
    if (this.emulator) {
      this.stop();
    }

    this.terminal = terminal;
    this.currentImage = image;
    this.setState(EmulatorState.LOADING);
    this.loadingProgressSubject.next(10);

    try {
      // Aguarda v86 estar disponível
      await this.waitForV86();
      this.loadingProgressSubject.next(30);

      // Configura opções do emulador
      const options = this.buildEmulatorOptions(image, terminal);
      this.loadingProgressSubject.next(50);

      // Cria instância do emulador
      this.ngZone.runOutsideAngular(() => {
        this.emulator = new (window as any).V86(options);
        this.setupEventListeners();
      });

      this.loadingProgressSubject.next(70);
      this.setState(EmulatorState.BOOTING);

      // Aguarda boot completar (simplificado)
      await this.waitForBoot();

      this.startTime = Date.now();
      this.startMetricsCollection();
      this.setState(EmulatorState.RUNNING);
      this.loadingProgressSubject.next(100);
    } catch (error) {
      console.error('Failed to start emulator:', error);
      this.setState(EmulatorState.ERROR);
      throw error;
    }
  }

  /**
   * Constrói opções do emulador v86
   */
  private buildEmulatorOptions(
    image: LinuxImage,
    terminal: Terminal
  ): V86StarterOptions {
    const baseOptions: V86StarterOptions = {
      wasm_path: '/v86/v86.wasm',
      memory_size: 256 * 1024 * 1024, // 256MB
      vga_memory_size: 8 * 1024 * 1024, // 8MB
      acpi: true,
      autostart: true,
      disable_keyboard: true,
      disable_mouse: true,
      serial_container_xtermjs: terminal,
      bios: {
        url: '/v86/seabios.bin',
      },
      vga_bios: {
        url: '/v86/vgabios.bin',
      },
    };

    // Boot via CDROM (ISO)
    if (image.bootType === 'cdrom' && image.cdrom) {
      baseOptions.cdrom = {
        url: image.cdrom,
        async: true,
      };
    }

    // Boot via kernel direto
    if (image.bootType === 'kernel') {
      if (image.cmdline) {
        baseOptions.cmdline = image.cmdline;
      }

      if (image.bzimage) {
        baseOptions.bzimage = {
          url: image.bzimage,
          async: true,
        };
      }

      if (image.initrd) {
        baseOptions.initrd = {
          url: image.initrd,
          async: true,
        };
      }

      if (image.rootfs) {
        baseOptions.hda = {
          url: image.rootfs,
          async: true,
        };
      }
    }

    return baseOptions;
  }

  /**
   * Configura listeners de eventos do emulador
   */
  private setupEventListeners(): void {
    if (!this.emulator) return;

    // Output serial
    this.emulator.add_listener('serial0-output-string', (data: string) => {
      this.ngZone.run(() => {
        this.serialOutputSubject.next(data);
      });
    });

    // Emulador pronto
    this.emulator.add_listener('emulator-ready', () => {
      console.log('Emulator ready');
    });

    // Emulador parou
    this.emulator.add_listener('emulator-stopped', () => {
      this.ngZone.run(() => {
        this.setState(EmulatorState.STOPPED);
      });
    });
  }

  /**
   * Aguarda boot do Linux
   */
  private async waitForBoot(): Promise<void> {
    // Timeout de 30 segundos para boot
    const timeout = 30000;
    const startTime = Date.now();

    return new Promise((resolve) => {
      const checkBoot = () => {
        const elapsed = Date.now() - startTime;
        const progress = Math.min(70 + (elapsed / timeout) * 30, 99);
        this.loadingProgressSubject.next(progress);

        if (elapsed >= timeout) {
          resolve();
          return;
        }

        // Verifica se emulador está rodando
        if (this.emulator?.is_running()) {
          setTimeout(() => resolve(), 2000); // Aguarda mais um pouco
          return;
        }

        setTimeout(checkBoot, 500);
      };

      checkBoot();
    });
  }

  /**
   * Inicia coleta de métricas
   */
  private startMetricsCollection(): void {
    this.stopMetricsCollection();

    this.metricsInterval = setInterval(() => {
      if (!this.emulator) return;

      try {
        const stats = this.emulator.get_statistics();
        const uptime = Date.now() - this.startTime;

        this.ngZone.run(() => {
          this.metricsSubject.next({
            ips: stats?.ips ?? 0,
            memoryUsage: stats?.memory ?? 0,
            uptime,
            state: this.stateSubject.value,
          });
        });
      } catch {
        // Ignora erros de métricas
      }
    }, 1000);
  }

  /**
   * Para coleta de métricas
   */
  private stopMetricsCollection(): void {
    if (this.metricsInterval) {
      clearInterval(this.metricsInterval);
      this.metricsInterval = undefined;
    }
  }

  /**
   * Pausa o emulador
   */
  pause(): void {
    if (this.emulator && this.stateSubject.value === EmulatorState.RUNNING) {
      this.emulator.stop();
      this.setState(EmulatorState.PAUSED);
    }
  }

  /**
   * Retoma o emulador
   */
  resume(): void {
    if (this.emulator && this.stateSubject.value === EmulatorState.PAUSED) {
      this.emulator.run();
      this.setState(EmulatorState.RUNNING);
    }
  }

  /**
   * Para o emulador
   */
  stop(): void {
    this.stopMetricsCollection();

    if (this.emulator) {
      try {
        this.emulator.stop();
        this.emulator.destroy();
      } catch {
        // Ignora erros ao destruir
      }
      this.emulator = null;
    }

    this.setState(EmulatorState.STOPPED);
    this.metricsSubject.next({
      ips: 0,
      memoryUsage: 0,
      uptime: 0,
      state: EmulatorState.STOPPED,
    });
  }

  /**
   * Reinicia o emulador
   */
  async restart(): Promise<void> {
    const image = this.currentImage;
    const terminal = this.terminal;

    this.stop();

    if (image && terminal) {
      await new Promise((resolve) => setTimeout(resolve, 500));
      await this.start(image, terminal);
    }
  }

  /**
   * Envia input para o emulador (via serial)
   */
  sendInput(data: string): void {
    if (this.emulator && this.stateSubject.value === EmulatorState.RUNNING) {
      this.emulator.serial0_send(data);
    }
  }

  /**
   * Salva estado do emulador
   */
  async saveState(): Promise<ArrayBuffer | null> {
    if (!this.emulator) return null;

    try {
      return await this.emulator.save_state();
    } catch (error) {
      console.error('Failed to save state:', error);
      return null;
    }
  }

  /**
   * Restaura estado do emulador
   */
  async restoreState(state: ArrayBuffer): Promise<void> {
    if (!this.emulator) {
      throw new Error('Emulator not running');
    }

    this.emulator.restore_state(state);
  }

  /**
   * Obtém estado atual
   */
  getState(): EmulatorState {
    return this.stateSubject.value;
  }

  /**
   * Verifica se está rodando
   */
  isRunning(): boolean {
    return this.stateSubject.value === EmulatorState.RUNNING;
  }

  /**
   * Define estado
   */
  private setState(state: EmulatorState): void {
    this.stateSubject.next(state);
  }
}

