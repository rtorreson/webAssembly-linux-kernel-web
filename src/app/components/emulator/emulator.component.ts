import {
  Component,
  OnInit,
  OnDestroy,
  ViewChild,
  signal,
  computed,
  ChangeDetectionStrategy,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Subject, takeUntil } from 'rxjs';
import { Terminal } from 'xterm';

import { TerminalComponent } from '../terminal/terminal.component';
import { EmulatorService } from '../../services/emulator.service';
import { GoWasmService } from '../../services/go-wasm.service';
import {
  EmulatorState,
  AVAILABLE_IMAGES,
  LinuxImage,
} from '../../models/emulator.models';

@Component({
  selector: 'app-emulator',
  standalone: true,
  imports: [CommonModule, FormsModule, TerminalComponent],
  template: `
    <div class="emulator-container">
      <!-- Header -->
      <header class="emulator-header">
        <div class="header-brand">
          <div class="logo">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <rect x="2" y="3" width="20" height="14" rx="2" ry="2"></rect>
              <line x1="8" y1="21" x2="16" y2="21"></line>
              <line x1="12" y1="17" x2="12" y2="21"></line>
            </svg>
          </div>
          <div class="brand-text">
            <h1>Linux Web Emulator</h1>
            <span class="version">v1.0.0</span>
          </div>
        </div>

        <div class="header-controls">
          <!-- Status Indicator -->
          <div class="status-indicator" [class]="'status-' + state()">
            <span class="status-dot"></span>
            <span class="status-text">{{ stateLabel() }}</span>
          </div>

          <!-- Image Selector -->
          <select
            class="image-selector"
            [(ngModel)]="selectedImageId"
            [disabled]="state() === 'running' || state() === 'booting'"
          >
            @for (image of availableImages; track image.id) {
              <option [value]="image.id">{{ image.name }} {{ image.version }}</option>
            }
          </select>

          <!-- Control Buttons -->
          <div class="control-buttons">
            @if (state() === 'idle' || state() === 'stopped' || state() === 'error') {
              <button class="btn btn-primary" (click)="startEmulator()">
                <svg viewBox="0 0 24 24" fill="currentColor">
                  <polygon points="5,3 19,12 5,21"></polygon>
                </svg>
                Iniciar
              </button>
            }
            @if (state() === 'running') {
              <button class="btn btn-warning" (click)="pauseEmulator()">
                <svg viewBox="0 0 24 24" fill="currentColor">
                  <rect x="6" y="4" width="4" height="16"></rect>
                  <rect x="14" y="4" width="4" height="16"></rect>
                </svg>
                Pausar
              </button>
            }
            @if (state() === 'paused') {
              <button class="btn btn-success" (click)="resumeEmulator()">
                <svg viewBox="0 0 24 24" fill="currentColor">
                  <polygon points="5,3 19,12 5,21"></polygon>
                </svg>
                Continuar
              </button>
            }
            @if (state() !== 'idle' && state() !== 'loading') {
              <button class="btn btn-danger" (click)="stopEmulator()">
                <svg viewBox="0 0 24 24" fill="currentColor">
                  <rect x="4" y="4" width="16" height="16" rx="2"></rect>
                </svg>
                Parar
              </button>
            }
            <button
              class="btn btn-secondary"
              (click)="restartEmulator()"
              [disabled]="state() === 'idle' || state() === 'loading'"
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <path d="M23 4v6h-6"></path>
                <path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10"></path>
              </svg>
              Reiniciar
            </button>
          </div>
        </div>
      </header>

      <!-- Main Content -->
      <main class="emulator-main">
        <!-- Loading Overlay -->
        @if (state() === 'loading' || state() === 'booting') {
          <div class="loading-overlay">
            <div class="loading-content">
              <div class="spinner"></div>
              <p class="loading-text">
                @if (state() === 'loading') {
                  Carregando emulador...
                } @else {
                  Inicializando Linux...
                }
              </p>
              <div class="loading-progress">
                <div class="progress-bar" [style.width.%]="loadingProgress()"></div>
              </div>
            </div>
          </div>
        }

        <!-- Terminal -->
        <app-terminal
          (ready)="onTerminalReady($event)"
          (dataOutput)="onTerminalInput($event)"
        />
      </main>

      <!-- Footer -->
      <footer class="emulator-footer">
        <div class="footer-left">
          <span class="metric">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M22 12h-4l-3 9L9 3l-3 9H2"></path>
            </svg>
            {{ metrics().ips | number }} IPS
          </span>
          <span class="metric">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <rect x="2" y="2" width="20" height="8" rx="2" ry="2"></rect>
              <rect x="2" y="14" width="20" height="8" rx="2" ry="2"></rect>
              <line x1="6" y1="6" x2="6.01" y2="6"></line>
              <line x1="6" y1="18" x2="6.01" y2="18"></line>
            </svg>
            {{ formatBytes(metrics().memoryUsage) }}
          </span>
          <span class="metric">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <circle cx="12" cy="12" r="10"></circle>
              <polyline points="12 6 12 12 16 14"></polyline>
            </svg>
            {{ formatUptime(metrics().uptime) }}
          </span>
        </div>
        <div class="footer-right">
          <span class="go-wasm-status" [class.ready]="goWasmReady()">
            Go WASM: {{ goWasmReady() ? 'Ready' : 'Loading...' }}
          </span>
        </div>
      </footer>
    </div>
  `,
  styles: [
    `
      .emulator-container {
        display: flex;
        flex-direction: column;
        height: 100%;
        width: 100%;
        background: linear-gradient(135deg, #0d1117 0%, #161b22 100%);
      }

      /* Header */
      .emulator-header {
        display: flex;
        justify-content: space-between;
        align-items: center;
        padding: 16px 24px;
        background: rgba(22, 27, 34, 0.8);
        backdrop-filter: blur(10px);
        border-bottom: 1px solid var(--border-primary);
        z-index: 10;
      }

      .header-brand {
        display: flex;
        align-items: center;
        gap: 12px;
      }

      .logo {
        width: 40px;
        height: 40px;
        background: linear-gradient(135deg, var(--accent-cyan), var(--accent-purple));
        border-radius: var(--radius-md);
        display: flex;
        align-items: center;
        justify-content: center;
        color: white;
      }

      .logo svg {
        width: 24px;
        height: 24px;
      }

      .brand-text h1 {
        font-family: var(--font-sans);
        font-size: 1.25rem;
        font-weight: 600;
        color: var(--text-primary);
        margin: 0;
      }

      .version {
        font-size: 0.75rem;
        color: var(--text-muted);
        font-family: var(--font-mono);
      }

      .header-controls {
        display: flex;
        align-items: center;
        gap: 16px;
      }

      /* Status Indicator */
      .status-indicator {
        display: flex;
        align-items: center;
        gap: 8px;
        padding: 6px 12px;
        border-radius: var(--radius-sm);
        background: var(--bg-tertiary);
        font-size: 0.875rem;
      }

      .status-dot {
        width: 8px;
        height: 8px;
        border-radius: 50%;
        background: var(--text-muted);
      }

      .status-idle .status-dot {
        background: var(--text-muted);
      }

      .status-loading .status-dot,
      .status-booting .status-dot {
        background: var(--accent-orange);
        animation: pulse 1s infinite;
      }

      .status-running .status-dot {
        background: var(--accent-green);
        box-shadow: 0 0 8px var(--accent-green);
      }

      .status-paused .status-dot {
        background: var(--accent-orange);
      }

      .status-stopped .status-dot {
        background: var(--text-muted);
      }

      .status-error .status-dot {
        background: var(--accent-red);
      }

      /* Image Selector */
      .image-selector {
        padding: 8px 12px;
        border-radius: var(--radius-sm);
        border: 1px solid var(--border-primary);
        background: var(--bg-tertiary);
        color: var(--text-primary);
        font-family: var(--font-sans);
        font-size: 0.875rem;
        cursor: pointer;
        outline: none;
        transition: border-color 0.2s ease;
      }

      .image-selector:hover:not(:disabled) {
        border-color: var(--accent-cyan);
      }

      .image-selector:disabled {
        opacity: 0.5;
        cursor: not-allowed;
      }

      /* Buttons */
      .control-buttons {
        display: flex;
        gap: 8px;
      }

      .btn {
        display: flex;
        align-items: center;
        gap: 6px;
        padding: 8px 16px;
        border-radius: var(--radius-sm);
        font-family: var(--font-sans);
        font-size: 0.875rem;
        font-weight: 500;
        cursor: pointer;
        transition: all 0.2s ease;
        border: none;
        outline: none;
      }

      .btn svg {
        width: 16px;
        height: 16px;
      }

      .btn-primary {
        background: linear-gradient(135deg, var(--accent-cyan), var(--accent-blue));
        color: white;
      }

      .btn-primary:hover {
        box-shadow: 0 0 20px rgba(88, 166, 255, 0.3);
        transform: translateY(-1px);
      }

      .btn-success {
        background: var(--accent-green);
        color: white;
      }

      .btn-warning {
        background: var(--accent-orange);
        color: white;
      }

      .btn-danger {
        background: var(--accent-red);
        color: white;
      }

      .btn-secondary {
        background: var(--bg-tertiary);
        color: var(--text-primary);
        border: 1px solid var(--border-primary);
      }

      .btn-secondary:hover:not(:disabled) {
        background: var(--border-primary);
      }

      .btn:disabled {
        opacity: 0.5;
        cursor: not-allowed;
        transform: none;
      }

      /* Main Content */
      .emulator-main {
        flex: 1;
        position: relative;
        padding: 16px 24px;
        overflow: hidden;
      }

      /* Loading Overlay */
      .loading-overlay {
        position: absolute;
        inset: 0;
        background: rgba(13, 17, 23, 0.9);
        backdrop-filter: blur(4px);
        display: flex;
        align-items: center;
        justify-content: center;
        z-index: 20;
        animation: fadeIn 0.3s ease;
      }

      .loading-content {
        text-align: center;
      }

      .spinner {
        width: 48px;
        height: 48px;
        border: 3px solid var(--border-primary);
        border-top-color: var(--accent-cyan);
        border-radius: 50%;
        animation: spin 1s linear infinite;
        margin: 0 auto 16px;
      }

      .loading-text {
        color: var(--text-primary);
        font-size: 1rem;
        margin-bottom: 16px;
      }

      .loading-progress {
        width: 200px;
        height: 4px;
        background: var(--bg-tertiary);
        border-radius: var(--radius-sm);
        overflow: hidden;
        margin: 0 auto;
      }

      .progress-bar {
        height: 100%;
        background: linear-gradient(90deg, var(--accent-cyan), var(--accent-purple));
        border-radius: var(--radius-sm);
        transition: width 0.3s ease;
      }

      /* Footer */
      .emulator-footer {
        display: flex;
        justify-content: space-between;
        align-items: center;
        padding: 12px 24px;
        background: var(--bg-secondary);
        border-top: 1px solid var(--border-primary);
        font-size: 0.75rem;
        font-family: var(--font-mono);
      }

      .footer-left {
        display: flex;
        gap: 24px;
      }

      .metric {
        display: flex;
        align-items: center;
        gap: 6px;
        color: var(--text-secondary);
      }

      .metric svg {
        width: 14px;
        height: 14px;
        opacity: 0.7;
      }

      .go-wasm-status {
        color: var(--text-muted);
      }

      .go-wasm-status.ready {
        color: var(--accent-green);
      }

      /* Animations */
      @keyframes pulse {
        0%,
        100% {
          opacity: 1;
        }
        50% {
          opacity: 0.5;
        }
      }

      @keyframes spin {
        to {
          transform: rotate(360deg);
        }
      }

      @keyframes fadeIn {
        from {
          opacity: 0;
        }
        to {
          opacity: 1;
        }
      }
    `,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class EmulatorComponent implements OnInit, OnDestroy {
  @ViewChild(TerminalComponent) terminalComponent!: TerminalComponent;

  readonly availableImages = AVAILABLE_IMAGES;
  selectedImageId = 'alpine-minimal';

  // Signals para estado reativo
  state = signal<EmulatorState>(EmulatorState.IDLE);
  loadingProgress = signal(0);
  goWasmReady = signal(false);
  metrics = signal({
    ips: 0,
    memoryUsage: 0,
    uptime: 0,
    state: EmulatorState.IDLE,
  });

  stateLabel = computed(() => {
    const labels: Record<EmulatorState, string> = {
      [EmulatorState.IDLE]: 'Ocioso',
      [EmulatorState.LOADING]: 'Carregando',
      [EmulatorState.BOOTING]: 'Iniciando',
      [EmulatorState.RUNNING]: 'Executando',
      [EmulatorState.PAUSED]: 'Pausado',
      [EmulatorState.STOPPED]: 'Parado',
      [EmulatorState.ERROR]: 'Erro',
    };
    return labels[this.state()];
  });

  private destroy$ = new Subject<void>();
  private terminal?: Terminal;

  constructor(
    private emulatorService: EmulatorService,
    private goWasmService: GoWasmService
  ) { }

  ngOnInit(): void {
    this.initServices();
    this.subscribeToEvents();
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
    this.emulatorService.stop();
  }

  private async initServices(): Promise<void> {
    // Inicializa Go WASM
    try {
      await this.goWasmService.initialize();
      this.goWasmReady.set(true);
    } catch (error) {
      console.error('Failed to initialize Go WASM:', error);
    }
  }

  private subscribeToEvents(): void {
    // Estado do emulador
    this.emulatorService.state$
      .pipe(takeUntil(this.destroy$))
      .subscribe((state) => {
        this.state.set(state);
      });

    // Métricas
    this.emulatorService.metrics$
      .pipe(takeUntil(this.destroy$))
      .subscribe((metrics) => {
        this.metrics.set(metrics);
      });

    // Progresso de loading
    this.emulatorService.loadingProgress$
      .pipe(takeUntil(this.destroy$))
      .subscribe((progress) => {
        this.loadingProgress.set(progress);
      });
  }

  onTerminalReady(terminal: Terminal): void {
    this.terminal = terminal;

    // Exibe mensagem de boas-vindas
    terminal.writeln('\x1b[36m╔══════════════════════════════════════════════════════════╗\x1b[0m');
    terminal.writeln('\x1b[36m║\x1b[0m  \x1b[1;37mLinux Web Emulator\x1b[0m                                      \x1b[36m║\x1b[0m');
    terminal.writeln('\x1b[36m║\x1b[0m  Execute Linux no seu navegador usando WebAssembly       \x1b[36m║\x1b[0m');
    terminal.writeln('\x1b[36m╚══════════════════════════════════════════════════════════╝\x1b[0m');
    terminal.writeln('');
    terminal.writeln('\x1b[33m→ Selecione uma imagem Linux e clique em "Iniciar"\x1b[0m');
    terminal.writeln('');
  }

  onTerminalInput(data: string): void {
    this.emulatorService.sendInput(data);
  }

  async startEmulator(): Promise<void> {
    const image = this.availableImages.find((i) => i.id === this.selectedImageId);
    if (!image) return;

    this.terminal?.clear();
    this.terminal?.writeln(`\x1b[32m[INFO]\x1b[0m Iniciando ${image.name} ${image.version}...`);
    this.terminal?.writeln('');

    try {
      await this.emulatorService.start(image, this.terminal!);
    } catch (error) {
      this.terminal?.writeln(`\x1b[31m[ERRO]\x1b[0m Falha ao iniciar emulador: ${error}`);
    }
  }

  pauseEmulator(): void {
    this.emulatorService.pause();
    this.terminal?.writeln('\x1b[33m[INFO]\x1b[0m Emulador pausado');
  }

  resumeEmulator(): void {
    this.emulatorService.resume();
    this.terminal?.writeln('\x1b[32m[INFO]\x1b[0m Emulador retomado');
  }

  stopEmulator(): void {
    this.emulatorService.stop();
    this.terminal?.writeln('\x1b[31m[INFO]\x1b[0m Emulador parado');
  }

  restartEmulator(): void {
    this.terminal?.clear();
    this.emulatorService.restart();
  }

  formatBytes(bytes: number): string {
    if (bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + ' ' + sizes[i];
  }

  formatUptime(ms: number): string {
    if (ms === 0) return '00:00:00';
    const seconds = Math.floor(ms / 1000) % 60;
    const minutes = Math.floor(ms / 60000) % 60;
    const hours = Math.floor(ms / 3600000);
    return `${hours.toString().padStart(2, '0')}:${minutes
      .toString()
      .padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
  }
}

