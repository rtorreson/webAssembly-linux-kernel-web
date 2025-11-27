/**
 * Type definitions for v86 emulator
 */

declare global {
  interface Window {
    V86: typeof V86Starter;
  }
}

export interface V86StarterOptions {
  /** URL to WASM file */
  wasm_path?: string;
  /** Memory size in bytes */
  memory_size?: number;
  /** VGA memory size in bytes */
  vga_memory_size?: number;
  /** Enable ACPI */
  acpi?: boolean;
  /** Initial state from snapshot */
  initial_state?: {
    url?: string;
    buffer?: ArrayBuffer;
  };
  /** BIOS configuration */
  bios?: {
    url?: string;
    buffer?: ArrayBuffer;
  };
  /** VGA BIOS configuration */
  vga_bios?: {
    url?: string;
    buffer?: ArrayBuffer;
  };
  /** Kernel image */
  bzimage?: {
    url?: string;
    buffer?: ArrayBuffer;
    async?: boolean;
  };
  /** Initial ramdisk */
  initrd?: {
    url?: string;
    buffer?: ArrayBuffer;
    async?: boolean;
  };
  /** Primary hard disk */
  hda?: {
    url?: string;
    buffer?: ArrayBuffer;
    async?: boolean;
    size?: number;
  };
  /** Secondary hard disk */
  hdb?: {
    url?: string;
    buffer?: ArrayBuffer;
    async?: boolean;
    size?: number;
  };
  /** Primary CD-ROM */
  cdrom?: {
    url?: string;
    buffer?: ArrayBuffer;
    async?: boolean;
  };
  /** Floppy disk */
  fda?: {
    url?: string;
    buffer?: ArrayBuffer;
  };
  /** Kernel command line */
  cmdline?: string;
  /** Disable keyboard */
  disable_keyboard?: boolean;
  /** Disable mouse */
  disable_mouse?: boolean;
  /** Auto start emulation */
  autostart?: boolean;
  /** VGA screen container */
  screen_container?: HTMLElement;
  /** Serial terminal (xterm.js) */
  serial_container_xtermjs?: any;
  /** Network relay URL */
  network_relay_url?: string;
  /** Enable logging */
  log_level?: number;
}

export declare class V86Starter {
  constructor(options: V86StarterOptions);

  /** Run the emulator */
  run(): void;

  /** Stop the emulator */
  stop(): void;

  /** Restart the emulator */
  restart(): void;

  /** Destroy the emulator instance */
  destroy(): void;

  /** Check if running */
  is_running(): boolean;

  /** Add event listener */
  add_listener(event: string, callback: (...args: any[]) => void): void;

  /** Remove event listener */
  remove_listener(event: string, callback: (...args: any[]) => void): void;

  /** Send characters to serial port */
  serial0_send(data: string): void;

  /** Send key code */
  keyboard_send_scancodes(codes: number[]): void;

  /** Send text (types characters) */
  keyboard_send_text(text: string): void;

  /** Save state */
  save_state(): Promise<ArrayBuffer>;

  /** Restore state */
  restore_state(state: ArrayBuffer): void;

  /** Create screenshot */
  screen_make_screenshot(): ImageData;

  /** Get statistics */
  get_statistics(): V86Statistics;

  /** Get instruction count */
  get_instruction_counter(): number;

  /** Lock mouse */
  lock_mouse(): void;

  /** Unlock mouse */
  unlock_mouse(): void;

  /** Set scale */
  screen_set_scale(x: number, y: number): void;

  /** Go fullscreen */
  screen_go_fullscreen(): void;
}

export interface V86Statistics {
  /** Instructions per second */
  ips: number;
  /** Current memory usage */
  memory: number;
}

export interface V86Events {
  /** Emulator started */
  'emulator-started': () => void;
  /** Emulator stopped */
  'emulator-stopped': () => void;
  /** Emulator ready */
  'emulator-ready': () => void;
  /** Serial output from port 0 */
  'serial0-output-byte': (byte: number) => void;
  /** Serial output string from port 0 */
  'serial0-output-string': (string: string) => void;
  /** Screen update */
  'screen-put-char': (row: number, col: number, chr: number, color: number) => void;
  /** Mouse enable/disable */
  'mouse-enable': (enabled: boolean) => void;
  /** IDE read start */
  'ide-read-start': () => void;
  /** IDE read end */
  'ide-read-end': (error: boolean) => void;
  /** Network adapter attached */
  'net0-attached': () => void;
}

