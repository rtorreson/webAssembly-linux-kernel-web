/**
 * Interface para funções expostas pelo módulo Go WASM
 */
export interface GoWasmBridge {
    /** Inicializa o módulo Go WASM */
    init(): Promise<void>;

    /** Retorna a versão do módulo */
    getVersion(): string;

    /** Salva configuração no storage */
    saveConfig(key: string, value: string): boolean;

    /** Carrega configuração do storage */
    loadConfig(key: string): string;

    /** Valida configuração do emulador */
    validateConfig(config: string): ValidationResult;

    /** Cria snapshot do estado */
    createSnapshot(name: string): SnapshotInfo;

    /** Lista snapshots disponíveis */
    listSnapshots(): SnapshotInfo[];

    /** Remove snapshot */
    deleteSnapshot(id: string): boolean;

    /** Registra evento de log */
    log(level: string, message: string, data?: string): void;

    /** Obtém métricas coletadas */
    getMetrics(): MetricsData;

    /** Reseta métricas */
    resetMetrics(): void;
}

/**
 * Resultado de validação
 */
export interface ValidationResult {
    valid: boolean;
    errors: string[];
    warnings: string[];
}

/**
 * Informações de snapshot
 */
export interface SnapshotInfo {
    id: string;
    name: string;
    created_at: number;
    size_bytes: number;
    checksum: string;
}

/**
 * Dados de métricas
 */
export interface MetricsData {
    session_id: string;
    started_at: number;
    total_commands: number;
    total_bytes_in: number;
    total_bytes_out: number;
    errors_count: number;
    snapshots_count: number;
    last_activity: number;
}

/**
 * Evento de log
 */
export interface LogEvent {
    timestamp: number;
    level: LogLevel;
    message: string;
    data?: Record<string, unknown>;
}

export enum LogLevel {
    DEBUG = 'debug',
    INFO = 'info',
    WARN = 'warn',
    ERROR = 'error',
}

/**
 * Estado do módulo Go WASM
 */
export enum GoWasmState {
    UNLOADED = 'unloaded',
    LOADING = 'loading',
    READY = 'ready',
    ERROR = 'error',
}

/**
 * Configuração de storage
 */
export interface StorageConfig {
    type: 'localStorage' | 'indexedDB';
    prefix: string;
    maxSnapshots: number;
    maxSnapshotSize: number;
}

export const DEFAULT_STORAGE_CONFIG: StorageConfig = {
    type: 'indexedDB',
    prefix: 'linux-emulator',
    maxSnapshots: 10,
    maxSnapshotSize: 100 * 1024 * 1024, // 100MB
};
