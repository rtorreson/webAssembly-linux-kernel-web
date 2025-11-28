use std::sync::atomic::{AtomicU32, AtomicU64, Ordering};
use wasm_bindgen::prelude::*;
use js_sys::Object;

#[wasm_bindgen]
pub struct MetricsCollector {
    session_id: String,
    started_at: f64,
    total_commands: AtomicU64,
    total_bytes_in: AtomicU64,
    total_bytes_out: AtomicU64,
    errors_count: AtomicU32,
    last_activity: AtomicU64,
}

#[wasm_bindgen]
impl MetricsCollector {
    #[wasm_bindgen(constructor)]
    pub fn new(session_id: String) -> Self {
        let now = js_sys::Date::now();
        Self {
            session_id,
            started_at: now,
            total_commands: AtomicU64::new(0),
            total_bytes_in: AtomicU64::new(0),
            total_bytes_out: AtomicU64::new(0),
            errors_count: AtomicU32::new(0),
            last_activity: AtomicU64::new(now as u64),
        }
    }

    pub fn increment_commands(&self) {
        self.total_commands.fetch_add(1, Ordering::Relaxed);
        self.update_activity();
    }

    pub fn add_bytes_in(&self, bytes: u64) {
        self.total_bytes_in.fetch_add(bytes, Ordering::Relaxed);
        self.update_activity();
    }

    pub fn add_bytes_out(&self, bytes: u64) {
        self.total_bytes_out.fetch_add(bytes, Ordering::Relaxed);
        self.update_activity();
    }

    pub fn increment_errors(&self) {
        self.errors_count.fetch_add(1, Ordering::Relaxed);
    }

    pub fn get_metrics(&self, snapshots_count: u32) -> JsValue {
        let obj = Object::new();
        
        js_sys::Reflect::set(&obj, &"session_id".into(), &self.session_id.clone().into()).unwrap();
        js_sys::Reflect::set(&obj, &"started_at".into(), &self.started_at.into()).unwrap();
        js_sys::Reflect::set(&obj, &"total_commands".into(), &(self.total_commands.load(Ordering::Relaxed) as f64).into()).unwrap();
        js_sys::Reflect::set(&obj, &"total_bytes_in".into(), &(self.total_bytes_in.load(Ordering::Relaxed) as f64).into()).unwrap();
        js_sys::Reflect::set(&obj, &"total_bytes_out".into(), &(self.total_bytes_out.load(Ordering::Relaxed) as f64).into()).unwrap();
        js_sys::Reflect::set(&obj, &"errors_count".into(), &(self.errors_count.load(Ordering::Relaxed) as f64).into()).unwrap();
        js_sys::Reflect::set(&obj, &"snapshots_count".into(), &(snapshots_count as f64).into()).unwrap();
        js_sys::Reflect::set(&obj, &"last_activity".into(), &(self.last_activity.load(Ordering::Relaxed) as f64).into()).unwrap();
        
        obj.into()
    }

    pub fn reset(&mut self) {
        self.total_commands.store(0, Ordering::Relaxed);
        self.total_bytes_in.store(0, Ordering::Relaxed);
        self.total_bytes_out.store(0, Ordering::Relaxed);
        self.errors_count.store(0, Ordering::Relaxed);
        self.update_activity();
    }

    fn update_activity(&self) {
        let now = js_sys::Date::now() as u64;
        self.last_activity.store(now, Ordering::Relaxed);
    }
}
