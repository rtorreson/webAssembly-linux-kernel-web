import {
  Component,
  ElementRef,
  ViewChild,
  AfterViewInit,
  OnDestroy,
  Output,
  EventEmitter,
  Input,
  ChangeDetectionStrategy,
  NgZone,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { Terminal } from 'xterm';
import { FitAddon } from 'xterm-addon-fit';
import { WebLinksAddon } from 'xterm-addon-web-links';

export interface TerminalConfig {
  fontSize?: number;
  fontFamily?: string;
  cursorBlink?: boolean;
  cursorStyle?: 'block' | 'underline' | 'bar';
  theme?: TerminalTheme;
}

export interface TerminalTheme {
  background: string;
  foreground: string;
  cursor: string;
  cursorAccent: string;
  selectionBackground: string;
  black: string;
  red: string;
  green: string;
  yellow: string;
  blue: string;
  magenta: string;
  cyan: string;
  white: string;
  brightBlack: string;
  brightRed: string;
  brightGreen: string;
  brightYellow: string;
  brightBlue: string;
  brightMagenta: string;
  brightCyan: string;
  brightWhite: string;
}

const DEFAULT_THEME: TerminalTheme = {
  background: '#0a0e14',
  foreground: '#e6edf3',
  cursor: '#58a6ff',
  cursorAccent: '#0a0e14',
  selectionBackground: 'rgba(88, 166, 255, 0.3)',
  black: '#0d1117',
  red: '#f85149',
  green: '#3fb950',
  yellow: '#d29922',
  blue: '#58a6ff',
  magenta: '#a371f7',
  cyan: '#39c5cf',
  white: '#e6edf3',
  brightBlack: '#6e7681',
  brightRed: '#ff7b72',
  brightGreen: '#56d364',
  brightYellow: '#e3b341',
  brightBlue: '#79c0ff',
  brightMagenta: '#bc8cff',
  brightCyan: '#56d4dd',
  brightWhite: '#ffffff',
};

@Component({
  selector: 'app-terminal',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="terminal-wrapper" #terminalContainer>
      <div class="terminal-inner" #terminalElement></div>
    </div>
  `,
  styles: [
    `
      .terminal-wrapper {
        width: 100%;
        height: 100%;
        background: var(--bg-terminal, #0a0e14);
        border-radius: var(--radius-md, 8px);
        overflow: hidden;
        position: relative;
      }

      .terminal-inner {
        width: 100%;
        height: 100%;
        padding: 12px;
      }

      /* xterm.js styles override */
      :host ::ng-deep .xterm {
        height: 100%;
        padding: 0;
      }

      :host ::ng-deep .xterm-viewport {
        overflow-y: auto !important;
      }

      :host ::ng-deep .xterm-viewport::-webkit-scrollbar {
        width: 8px;
      }

      :host ::ng-deep .xterm-viewport::-webkit-scrollbar-track {
        background: transparent;
      }

      :host ::ng-deep .xterm-viewport::-webkit-scrollbar-thumb {
        background: rgba(255, 255, 255, 0.15);
        border-radius: 4px;
      }

      :host ::ng-deep .xterm-viewport::-webkit-scrollbar-thumb:hover {
        background: rgba(255, 255, 255, 0.25);
      }
    `,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TerminalComponent implements AfterViewInit, OnDestroy {
  @ViewChild('terminalElement') terminalElement!: ElementRef<HTMLDivElement>;
  @ViewChild('terminalContainer') terminalContainer!: ElementRef<HTMLDivElement>;

  @Input() config: TerminalConfig = {};

  @Output() dataOutput = new EventEmitter<string>();
  @Output() ready = new EventEmitter<Terminal>();

  private terminal!: Terminal;
  private fitAddon!: FitAddon;
  private webLinksAddon!: WebLinksAddon;
  private resizeObserver?: ResizeObserver;

  constructor(private ngZone: NgZone) {}

  ngAfterViewInit(): void {
    this.ngZone.runOutsideAngular(() => {
      this.initTerminal();
    });
  }

  ngOnDestroy(): void {
    this.dispose();
  }

  private initTerminal(): void {
    const theme = { ...DEFAULT_THEME, ...this.config.theme };

    this.terminal = new Terminal({
      fontSize: this.config.fontSize ?? 14,
      fontFamily:
        this.config.fontFamily ??
        "'JetBrains Mono', 'Fira Code', 'Cascadia Code', monospace",
      cursorBlink: this.config.cursorBlink ?? true,
      cursorStyle: this.config.cursorStyle ?? 'bar',
      theme,
      allowTransparency: true,
      scrollback: 10000,
      convertEol: true,
      disableStdin: false,
      windowsMode: false,
      drawBoldTextInBrightColors: true,
    });

    // Addons
    this.fitAddon = new FitAddon();
    this.webLinksAddon = new WebLinksAddon();

    this.terminal.loadAddon(this.fitAddon);
    this.terminal.loadAddon(this.webLinksAddon);

    // Abre no elemento DOM
    this.terminal.open(this.terminalElement.nativeElement);

    // Ajusta tamanho
    requestAnimationFrame(() => {
      this.fit();
    });

    // Observador de redimensionamento
    this.resizeObserver = new ResizeObserver(() => {
      this.fit();
    });
    this.resizeObserver.observe(this.terminalContainer.nativeElement);

    // Event listeners
    this.terminal.onData((data) => {
      this.ngZone.run(() => {
        this.dataOutput.emit(data);
      });
    });

    // Emite evento ready
    this.ngZone.run(() => {
      this.ready.emit(this.terminal);
    });
  }

  /**
   * Escreve dados no terminal
   */
  write(data: string): void {
    this.terminal?.write(data);
  }

  /**
   * Escreve uma linha no terminal
   */
  writeln(data: string): void {
    this.terminal?.writeln(data);
  }

  /**
   * Limpa o terminal
   */
  clear(): void {
    this.terminal?.clear();
  }

  /**
   * Reseta o terminal
   */
  reset(): void {
    this.terminal?.reset();
  }

  /**
   * Foca no terminal
   */
  focus(): void {
    this.terminal?.focus();
  }

  /**
   * Ajusta tamanho do terminal
   */
  fit(): void {
    try {
      this.fitAddon?.fit();
    } catch {
      // Ignora erros de fit quando elemento não está visível
    }
  }

  /**
   * Obtém instância do terminal
   */
  getTerminal(): Terminal {
    return this.terminal;
  }

  /**
   * Obtém dimensões do terminal
   */
  getDimensions(): { cols: number; rows: number } {
    return {
      cols: this.terminal?.cols ?? 80,
      rows: this.terminal?.rows ?? 24,
    };
  }

  /**
   * Scrolla para o final
   */
  scrollToBottom(): void {
    this.terminal?.scrollToBottom();
  }

  private dispose(): void {
    this.resizeObserver?.disconnect();
    this.terminal?.dispose();
  }
}

