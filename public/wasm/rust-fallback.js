// JavaScript fallback for Rust Wasm module
// This allows the app to run without building the Rust module

class SystemManager {
    constructor() {
        this.config = new Map();
        this.snapshots = [];
        this.metrics = {
            session_id: this.generateSessionId(),
            started_at: Date.now(),
            total_commands: 0,
            total_bytes_in: 0,
            total_bytes_out: 0,
            errors_count: 0,
            snapshots_count: 0,
            last_activity: Date.now()
        };
        console.log('[JS Fallback] SystemManager initialized');
    }

    saveConfig(key, value) {
        this.config.set(key, value);
        return true;
    }

    loadConfig(key) {
        return this.config.get(key) || '';
    }

    validateConfig(configJson) {
        const result = {
            valid: true,
            errors: [],
            warnings: []
        };

        if (!configJson || configJson.trim() === '') {
            result.valid = false;
            result.errors.push('Empty configuration');
        }

        return result;
    }

    createSnapshot(name, data) {
        const snapshot = {
            id: this.generateSessionId(),
            name: name,
            created_at: Date.now(),
            size_bytes: data ? data.length : 0,
            checksum: this.calculateChecksum(data)
        };

        this.snapshots.push(snapshot);
        this.metrics.snapshots_count = this.snapshots.length;

        return snapshot;
    }

    listSnapshots() {
        return this.snapshots;
    }

    deleteSnapshot(id) {
        const index = this.snapshots.findIndex(s => s.id === id);
        if (index !== -1) {
            this.snapshots.splice(index, 1);
            this.metrics.snapshots_count = this.snapshots.length;
            return true;
        }
        return false;
    }

    log(level, message, data) {
        const logMsg = data ? `[${level}] ${message} - ${data}` : `[${level}] ${message}`;
        console.log(logMsg);
    }

    getMetrics() {
        return {
            ...this.metrics,
            snapshots_count: this.snapshots.length,
            last_activity: Date.now()
        };
    }

    resetMetrics() {
        this.metrics.total_commands = 0;
        this.metrics.total_bytes_in = 0;
        this.metrics.total_bytes_out = 0;
        this.metrics.errors_count = 0;
        this.metrics.last_activity = Date.now();
    }

    getVersion() {
        return '2.0.0-js-fallback';
    }

    free() {
        // No-op for JS
    }

    generateSessionId() {
        return Array.from({ length: 16 }, () =>
            Math.floor(Math.random() * 16).toString(16)
        ).join('');
    }

    calculateChecksum(data) {
        if (!data) return '0';

        // Simple Adler-32
        let a = 1, b = 0;
        const arr = data instanceof Uint8Array ? data : new Uint8Array(data);

        for (let i = 0; i < arr.length; i++) {
            a = (a + arr[i]) % 65521;
            b = (b + a) % 65521;
        }

        return ((b << 16) | a).toString(16);
    }

    // Emulator Control Mocks
    step() {
        // Mock CPU step
    }

    load_binary(data, addr) {
        console.log(`[JS Fallback] Loaded binary of size ${data.length} at 0x${addr.toString(16)}`);
    }

    load_linux(kernel, dtb) {
        console.log(`[JS Fallback] Loaded Linux Kernel (${kernel.length} bytes) and DTB (${dtb.length} bytes)`);
    }

    get_pc() {
        return BigInt(0x80200000); // Mock PC
    }

    get_reg(reg) {
        return BigInt(0);
    }
}

// Export as a module that mimics wasm-bindgen
export default function () {
    return Promise.resolve({
        SystemManager: SystemManager
    });
}

// Also export for direct import
export { SystemManager };
