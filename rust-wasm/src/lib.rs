mod config;
mod snapshot;
mod metrics;
mod ffi;
mod memory;
mod bus;
mod cpu;
mod uart;
mod virtio;
mod loader;

use wasm_bindgen::prelude::*;
use web_sys::console;

use config::ConfigManager;
use snapshot::SnapshotManager;
use metrics::MetricsCollector;
use cpu::Cpu;

#[wasm_bindgen]
pub struct SystemManager {
    config: ConfigManager,
    snapshots: SnapshotManager,
    metrics: MetricsCollector,
    cpu: Cpu, // The RISC-V Core
}

#[wasm_bindgen]
impl SystemManager {
    #[wasm_bindgen(constructor)]
    pub fn new() -> Self {
        #[cfg(feature = "console_error_panic_hook")]
        console_error_panic_hook::set_once();

        let session_id = generate_session_id();
        
        console::log_1(&format!("Rust RISC-V Emulator initialized (session: {})", session_id).into());
        
        Self {
            config: ConfigManager::new(),
            snapshots: SnapshotManager::new(),
            metrics: MetricsCollector::new(session_id),
            cpu: Cpu::new(),
        }
    }

    // Emulator Control
    pub fn step(&mut self) -> Result<(), JsValue> {
        match self.cpu.step() {
            Ok(_) => Ok(()),
            Err(e) => Err(JsValue::from_str(&e)),
        }
    }

    pub fn load_binary(&mut self, data: &[u8], addr: u64) -> Result<(), JsValue> {
        match self.cpu.bus.memory.load_binary(addr, data) {
            Ok(_) => Ok(()),
            Err(e) => Err(JsValue::from_str(&e)),
        }
    }

    // Helper to load kernel specifically
    pub fn load_linux(&mut self, kernel: &[u8], dtb: &[u8]) -> Result<(), JsValue> {
        use crate::loader::Loader;
        
        // Load Kernel
        let kernel_entry = Loader::load_kernel(&mut self.cpu.bus.memory, kernel)
            .map_err(|e| JsValue::from_str(&e))?;
            
        // Load DTB
        let dtb_addr = Loader::load_dtb(&mut self.cpu.bus.memory, dtb)
            .map_err(|e| JsValue::from_str(&e))?;
            
        // Set PC to kernel entry
        self.cpu.pc = kernel_entry;
        
        // Set A1 (x11) to DTB address (Linux boot convention)
        self.cpu.regs[11] = dtb_addr;
        
        Ok(())
    }

    pub fn get_pc(&self) -> u64 {
        self.cpu.pc
    }

    pub fn get_reg(&self, reg: usize) -> u64 {
        if reg < 32 {
            self.cpu.regs[reg]
        } else {
            0
        }
    }

    // ... Existing methods (Config, Snapshots, Metrics) ...

    #[wasm_bindgen(js_name = saveConfig)]
    pub fn save_config(&mut self, key: String, value: String) -> bool {
        self.config.save(key, value)
    }

    #[wasm_bindgen(js_name = loadConfig)]
    pub fn load_config(&self, key: &str) -> String {
        self.config.load(key)
    }

    #[wasm_bindgen(js_name = validateConfig)]
    pub fn validate_config(&self, config_json: &str) -> JsValue {
        self.config.validate(config_json)
    }

    #[wasm_bindgen(js_name = createSnapshot)]
    pub fn create_snapshot(&mut self, name: String, data: Option<js_sys::Uint8Array>) -> JsValue {
        self.snapshots.create(name, data)
    }

    #[wasm_bindgen(js_name = listSnapshots)]
    pub fn list_snapshots(&self) -> JsValue {
        self.snapshots.list()
    }

    #[wasm_bindgen(js_name = deleteSnapshot)]
    pub fn delete_snapshot(&mut self, id: &str) -> bool {
        self.snapshots.delete(id)
    }

    pub fn log(&self, level: &str, message: &str, data: &str) {
        let log_msg = if data.is_empty() {
            format!("[{}] {}", level, message)
        } else {
            format!("[{}] {} - {}", level, message, data)
        };
        console::log_1(&log_msg.into());
    }

    #[wasm_bindgen(js_name = getMetrics)]
    pub fn get_metrics(&self) -> JsValue {
        let snapshots_json = self.snapshots.list();
        let snapshots_count = js_sys::Array::from(&snapshots_json).length();
        self.metrics.get_metrics(snapshots_count)
    }

    #[wasm_bindgen(js_name = resetMetrics)]
    pub fn reset_metrics(&mut self) {
        self.metrics.reset();
    }

    #[wasm_bindgen(js_name = getVersion)]
    pub fn get_version(&self) -> String {
        String::from("2.0.0-riscv-rust")
    }
}

fn generate_session_id() -> String {
    use getrandom::getrandom;
    let mut buf = [0u8; 8];
    getrandom(&mut buf).unwrap();
    buf.iter().map(|b| format!("{:02x}", b)).collect::<String>()
}
