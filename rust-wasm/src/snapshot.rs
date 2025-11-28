use wasm_bindgen::prelude::*;
use js_sys::{Array, Object, Uint8Array};
use serde::{Deserialize, Serialize};

#[derive(Serialize, Deserialize, Clone)]
pub struct SnapshotInfo {
    pub id: String,
    pub name: String,
    pub created_at: f64,
    pub size_bytes: usize,
    pub checksum: String,
}

#[wasm_bindgen]
pub struct SnapshotManager {
    snapshots: Vec<SnapshotInfo>,
}

#[wasm_bindgen]
impl SnapshotManager {
    #[wasm_bindgen(constructor)]
    pub fn new() -> Self {
        Self {
            snapshots: Vec::new(),
        }
    }

    pub fn create(&mut self, name: String, data: Option<Uint8Array>) -> JsValue {
        let size = if let Some(ref arr) = data {
            arr.length() as usize
        } else {
            0
        };

        let checksum = if let Some(arr) = data {
            let vec = arr.to_vec();
            calculate_checksum(&vec)
        } else {
            String::from("0")
        };

        let info = SnapshotInfo {
            id: generate_id(),
            name,
            created_at: js_sys::Date::now(),
            size_bytes: size,
            checksum,
        };

        self.snapshots.push(info.clone());

        // Convert to JS object
        let obj = Object::new();
        js_sys::Reflect::set(&obj, &"id".into(), &info.id.into()).unwrap();
        js_sys::Reflect::set(&obj, &"name".into(), &info.name.into()).unwrap();
        js_sys::Reflect::set(&obj, &"created_at".into(), &info.created_at.into()).unwrap();
        js_sys::Reflect::set(&obj, &"size_bytes".into(), &(info.size_bytes as f64).into()).unwrap();
        js_sys::Reflect::set(&obj, &"checksum".into(), &info.checksum.into()).unwrap();
        
        obj.into()
    }

    pub fn list(&self) -> JsValue {
        let arr = Array::new();
        
        for snapshot in &self.snapshots {
            let obj = Object::new();
            js_sys::Reflect::set(&obj, &"id".into(), &snapshot.id.clone().into()).unwrap();
            js_sys::Reflect::set(&obj, &"name".into(), &snapshot.name.clone().into()).unwrap();
            js_sys::Reflect::set(&obj, &"created_at".into(), &snapshot.created_at.into()).unwrap();
            js_sys::Reflect::set(&obj, &"size_bytes".into(), &(snapshot.size_bytes as f64).into()).unwrap();
            js_sys::Reflect::set(&obj, &"checksum".into(), &snapshot.checksum.clone().into()).unwrap();
            arr.push(&obj);
        }
        
        arr.into()
    }

    pub fn delete(&mut self, id: &str) -> bool {
        if let Some(pos) = self.snapshots.iter().position(|s| s.id == id) {
            self.snapshots.remove(pos);
            true
        } else {
            false
        }
    }
}

// FFI: This can be replaced with a C/C++ implementation
fn calculate_checksum(data: &[u8]) -> String {
    // Adler-32 checksum
    let mut a: u32 = 1;
    let mut b: u32 = 0;
    
    for &byte in data {
        a = (a + byte as u32) % 65521;
        b = (b + a) % 65521;
    }
    
    format!("{:x}", (b << 16) | a)
}

fn generate_id() -> String {
    use getrandom::getrandom;
    
    let mut buf = [0u8; 16];
    getrandom(&mut buf).unwrap();
    
    buf.iter()
        .map(|b| format!("{:02x}", b))
        .collect::<String>()
}
