import { writable, get } from 'svelte/store';
import type { Terminal } from 'xterm';
import {
    EmulatorState,
    type EmulatorMetrics,
    type LinuxImage,
    type EmulatorConfig,
} from '../models/emulator.models';
import type { V86Starter, V86StarterOptions } from '../types/v86';

// Re-define V86 types locally if needed, or rely on the d.ts file we saw earlier.
// Since we are in TS, we need the types.
// I'll assume we can use the global V86 type or the one from legacy.
// For now let's define the interface we need or use 'any' for V86Starter constructor if types are tricky to import cross-project.

// Stores
export const emulatorState = writable<EmulatorState>(EmulatorState.IDLE);
export const emulatorMetrics = writable<EmulatorMetrics>({
    ips: 0,
    memoryUsage: 0,
    uptime: 0,
    state: EmulatorState.IDLE,
});
export const loadingProgress = writable<number>(0);
export const serialOutput = writable<string>('');

// Internal state
let emulator: any | null = null; // V86Starter
let terminal: Terminal | null = null;
let currentImage: LinuxImage | null = null;
let startTime = 0;
let metricsInterval: ReturnType<typeof setInterval> | undefined;

/**
 * Carrega o script v86 dinamicamente
 */
async function loadV86Script(): Promise<void> {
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
async function waitForV86(): Promise<void> {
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
export async function startEmulator(image: LinuxImage, term: Terminal): Promise<void> {
    if (emulator) {
        stopEmulator();
    }

    terminal = term;
    currentImage = image;
    emulatorState.set(EmulatorState.LOADING);
    loadingProgress.set(10);

    try {
        // Carrega script se necessário
        await loadV86Script();

        // Aguarda v86 estar disponível
        await waitForV86();
        loadingProgress.set(30);

        // Configura opções do emulador
        const options = buildEmulatorOptions(image);
        loadingProgress.set(50);

        // Cria instância do emulador
        emulator = new (window as any).V86(options);
        setupEventListeners();

        loadingProgress.set(70);
        emulatorState.set(EmulatorState.BOOTING);

        // Aguarda boot completar (simplificado)
        await waitForBoot();

        startTime = Date.now();
        startMetricsCollection();
        emulatorState.set(EmulatorState.RUNNING);
        loadingProgress.set(100);
    } catch (error) {
        console.error('Failed to start emulator:', error);
        emulatorState.set(EmulatorState.ERROR);
        throw error;
    }
}

/**
 * Constrói opções do emulador v86
 */
function buildEmulatorOptions(image: LinuxImage): any {
    const baseOptions: any = {
        wasm_path: '/v86/v86.wasm',
        memory_size: 256 * 1024 * 1024, // 256MB
        vga_memory_size: 8 * 1024 * 1024, // 8MB
        acpi: true,
        autostart: true,
        disable_keyboard: true,
        disable_mouse: true,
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
        // Adiciona cmdline se disponível
        if (image.cmdline) {
            baseOptions.cmdline = image.cmdline;
        }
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
function setupEventListeners(): void {
    if (!emulator) return;

    // Output serial - escreve no terminal
    emulator.add_listener('serial0-output-byte', (byte: number) => {
        if (terminal) {
            terminal.write(new Uint8Array([byte]));
        }
    });

    // Output serial string (apenas para debug/store, não escreve no terminal para evitar duplicata)
    emulator.add_listener('serial0-output-string', (data: string) => {
        serialOutput.set(data);
    });

    // Emulador pronto
    emulator.add_listener('emulator-ready', () => {
        console.log('Emulator ready');
    });

    // Emulador parou
    emulator.add_listener('emulator-stopped', () => {
        emulatorState.set(EmulatorState.STOPPED);
    });
}

/**
 * Aguarda boot do Linux
 */
async function waitForBoot(): Promise<void> {
    const timeout = 30000;
    const startTime = Date.now();

    return new Promise((resolve) => {
        const checkBoot = () => {
            const elapsed = Date.now() - startTime;
            const progress = Math.min(70 + (elapsed / timeout) * 30, 99);
            loadingProgress.set(progress);

            if (elapsed >= timeout) {
                resolve();
                return;
            }

            // Verifica se emulador está rodando
            if (emulator?.is_running()) {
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
function startMetricsCollection(): void {
    stopMetricsCollection();

    metricsInterval = setInterval(() => {
        if (!emulator) return;

        try {
            const stats = emulator.get_statistics();
            const uptime = Date.now() - startTime;

            emulatorMetrics.set({
                ips: stats?.ips ?? 0,
                memoryUsage: stats?.memory ?? 0,
                uptime,
                state: get(emulatorState),
            });
        } catch {
            // Ignora erros de métricas
        }
    }, 1000);
}

/**
 * Para coleta de métricas
 */
function stopMetricsCollection(): void {
    if (metricsInterval) {
        clearInterval(metricsInterval);
        metricsInterval = undefined;
    }
}

/**
 * Pausa o emulador
 */
export function pauseEmulator(): void {
    if (emulator && get(emulatorState) === EmulatorState.RUNNING) {
        emulator.stop();
        emulatorState.set(EmulatorState.PAUSED);
    }
}

/**
 * Retoma o emulador
 */
export function resumeEmulator(): void {
    if (emulator && get(emulatorState) === EmulatorState.PAUSED) {
        emulator.run();
        emulatorState.set(EmulatorState.RUNNING);
    }
}

/**
 * Para o emulador
 */
export function stopEmulator(): void {
    stopMetricsCollection();

    if (emulator) {
        try {
            emulator.stop();
            emulator.destroy();
        } catch {
            // Ignora erros ao destruir
        }
        emulator = null;
    }

    emulatorState.set(EmulatorState.STOPPED);
    emulatorMetrics.set({
        ips: 0,
        memoryUsage: 0,
        uptime: 0,
        state: EmulatorState.STOPPED,
    });
}

/**
 * Reinicia o emulador
 */
export async function restartEmulator(): Promise<void> {
    const image = currentImage;
    const term = terminal;

    stopEmulator();

    if (image && term) {
        await new Promise((resolve) => setTimeout(resolve, 500));
        await startEmulator(image, term);
    }
}

/**
 * Envia input para o emulador (via serial)
 */
export function sendInput(data: string): void {
    if (emulator && get(emulatorState) === EmulatorState.RUNNING) {
        // Envia cada caractere como byte
        for (let i = 0; i < data.length; i++) {
            const charCode = data.charCodeAt(i);
            emulator.bus.send('serial0-input', charCode);
        }
    }
}
