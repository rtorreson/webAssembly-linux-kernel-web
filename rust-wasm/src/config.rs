use std::collections::HashMap;
use wasm_bindgen::prelude::*;

#[wasm_bindgen]
pub struct ConfigManager {
    store: HashMap<String, String>,
}

#[wasm_bindgen]
impl ConfigManager {
    #[wasm_bindgen(constructor)]
    pub fn new() -> Self {
        Self {
            store: HashMap::new(),
        }
    }

    pub fn save(&mut self, key: String, value: String) -> bool {
        self.store.insert(key, value);
        true
    }

    pub fn load(&self, key: &str) -> String {
        self.store.get(key).cloned().unwrap_or_default()
    }

    pub fn validate(&self, config_json: &str) -> JsValue {
        let result = js_sys::Object::new();
        
        // Basic validation
        if config_json.is_empty() {
            js_sys::Reflect::set(&result, &"valid".into(), &false.into()).unwrap();
            let errors = js_sys::Array::new();
            errors.push(&"Empty configuration".into());
            js_sys::Reflect::set(&result, &"errors".into(), &errors).unwrap();
        } else {
            js_sys::Reflect::set(&result, &"valid".into(), &true.into()).unwrap();
            js_sys::Reflect::set(&result, &"errors".into(), &js_sys::Array::new()).unwrap();
        }
        
        js_sys::Reflect::set(&result, &"warnings".into(), &js_sys::Array::new()).unwrap();
        result.into()
    }
}
