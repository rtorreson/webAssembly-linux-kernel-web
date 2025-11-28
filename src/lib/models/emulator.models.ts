/**
 * Configuração do emulador v86
 */
export interface EmulatorConfig {
    /** Memória RAM em bytes */
    memory_size: number;
    /** Memória de vídeo em bytes */
    vga_memory_size: number;
    /** Habilitar ACPI */
    acpi: boolean;
    /** URL da BIOS SeaBIOS */
    bios?: BiosConfig;
    /** URL da VGA BIOS */
    vga_bios?: BiosConfig;
    /** Configuração do disco de boot */
    bzimage?: DiskConfig;
    /** Configuração do initramfs */
    initrd?: DiskConfig;
    /** Configuração do disco HDA */
    hda?: DiskConfig;
    /** Configuração do CD-ROM */
    cdrom?: DiskConfig;
    /** Linha de comando do kernel */
    cmdline?: string;
    /** Desabilitar teclado */
    disable_keyboard?: boolean;
    /** Desabilitar mouse */
    disable_mouse?: boolean;
    /** Boot automático */
    autostart?: boolean;
    /** Elemento de tela para output VGA */
    screen_container?: HTMLElement;
    /** Callback para output serial */
    serial_container_xtermjs?: unknown;
}

export interface BiosConfig {
    url: string;
}

export interface DiskConfig {
    url?: string;
    buffer?: ArrayBuffer;
    async?: boolean;
    size?: number;
}

/**
 * Estado do emulador
 */
export enum EmulatorState {
    IDLE = 'idle',
    LOADING = 'loading',
    BOOTING = 'booting',
    RUNNING = 'running',
    PAUSED = 'paused',
    STOPPED = 'stopped',
    ERROR = 'error',
}

/**
 * Evento do emulador
 */
export interface EmulatorEvent {
    type: EmulatorEventType;
    timestamp: number;
    data?: unknown;
}

export enum EmulatorEventType {
    STATE_CHANGE = 'state_change',
    SERIAL_OUTPUT = 'serial_output',
    ERROR = 'error',
    BOOT_COMPLETE = 'boot_complete',
    SNAPSHOT_CREATED = 'snapshot_created',
    SNAPSHOT_RESTORED = 'snapshot_restored',
}

/**
 * Métricas do emulador
 */
export interface EmulatorMetrics {
    /** Instruções por segundo */
    ips: number;
    /** Uso de memória em bytes */
    memoryUsage: number;
    /** Tempo de execução em ms */
    uptime: number;
    /** Estado atual */
    state: EmulatorState;
}

/**
 * Snapshot do estado do emulador
 */
export interface EmulatorSnapshot {
    id: string;
    name: string;
    timestamp: number;
    size: number;
    data?: ArrayBuffer;
}

/**
 * Resultado de operação
 */
export interface OperationResult<T = void> {
    success: boolean;
    data?: T;
    error?: string;
}

/**
 * Configuração de imagem Linux
 */
export interface LinuxImage {
    id: string;
    name: string;
    description: string;
    version: string;
    size: number;
    /** Tipo de boot: cdrom (ISO) ou kernel (bzImage) */
    bootType: 'cdrom' | 'kernel';
    /** URL da ISO (para bootType: cdrom) */
    cdrom?: string;
    /** URL do kernel (para bootType: kernel) */
    bzimage?: string;
    /** URL do initrd (para bootType: kernel) */
    initrd?: string;
    /** URL do rootfs HDA (para bootType: kernel) */
    rootfs?: string;
    /** Linha de comando do kernel */
    cmdline?: string;
}

/**
 * Imagens Linux disponíveis
 */
export const AVAILABLE_IMAGES: LinuxImage[] = [
    {
        id: 'buildroot-demo',
        name: 'Linux Demo',
        description: 'Sistema Linux mínimo com console serial (recomendado)',
        version: '6.1',
        size: 10 * 1024 * 1024,
        bootType: 'kernel',
        bzimage: 'https://i.copy.sh/v86-images/buildroot-bzimage68.bin',
        cmdline: 'tsc=reliable mitigations=off random.trust_cpu=on console=ttyS0,115200',
    },
    {
        id: 'alpine-iso',
        name: 'Alpine Linux (ISO)',
        description: 'Distribuição Linux leve - login: root (sem senha)',
        version: '3.19',
        size: 60 * 1024 * 1024,
        bootType: 'cdrom',
        cdrom: '/images/alpine/alpine-virt-3.19.1-x86.iso',
        cmdline: 'console=ttyS0',
    },
];
