use wasm_bindgen::prelude::*;
use js_sys::Uint8Array;

pub const DRAM_BASE: u64 = 0x8000_0000;
pub const DRAM_SIZE: u64 = 128 * 1024 * 1024; // 128 MiB
pub const DRAM_END: u64 = DRAM_BASE + DRAM_SIZE;

#[wasm_bindgen]
pub struct Memory {
    data: Vec<u8>,
}

impl Memory {
    pub fn new() -> Self {
        Self {
            data: vec![0; DRAM_SIZE as usize],
        }
    }

    pub fn load8(&self, addr: u64) -> Result<u8, String> {
        if addr >= DRAM_BASE && addr < DRAM_END {
            Ok(self.data[(addr - DRAM_BASE) as usize])
        } else {
            Err(format!("Load8 fault: {:#x}", addr))
        }
    }

    pub fn load16(&self, addr: u64) -> Result<u16, String> {
        if addr >= DRAM_BASE && addr < DRAM_END - 1 {
            let index = (addr - DRAM_BASE) as usize;
            Ok(u16::from_le_bytes([
                self.data[index],
                self.data[index + 1],
            ]))
        } else {
            Err(format!("Load16 fault: {:#x}", addr))
        }
    }

    pub fn load32(&self, addr: u64) -> Result<u32, String> {
        if addr >= DRAM_BASE && addr < DRAM_END - 3 {
            let index = (addr - DRAM_BASE) as usize;
            Ok(u32::from_le_bytes([
                self.data[index],
                self.data[index + 1],
                self.data[index + 2],
                self.data[index + 3],
            ]))
        } else {
            Err(format!("Load32 fault: {:#x}", addr))
        }
    }

    pub fn load64(&self, addr: u64) -> Result<u64, String> {
        if addr >= DRAM_BASE && addr < DRAM_END - 7 {
            let index = (addr - DRAM_BASE) as usize;
            Ok(u64::from_le_bytes([
                self.data[index],
                self.data[index + 1],
                self.data[index + 2],
                self.data[index + 3],
                self.data[index + 4],
                self.data[index + 5],
                self.data[index + 6],
                self.data[index + 7],
            ]))
        } else {
            Err(format!("Load64 fault: {:#x}", addr))
        }
    }

    pub fn store8(&mut self, addr: u64, val: u8) -> Result<(), String> {
        if addr >= DRAM_BASE && addr < DRAM_END {
            self.data[(addr - DRAM_BASE) as usize] = val;
            Ok(())
        } else {
            Err(format!("Store8 fault: {:#x}", addr))
        }
    }

    pub fn store16(&mut self, addr: u64, val: u16) -> Result<(), String> {
        if addr >= DRAM_BASE && addr < DRAM_END - 1 {
            let index = (addr - DRAM_BASE) as usize;
            let bytes = val.to_le_bytes();
            self.data[index] = bytes[0];
            self.data[index + 1] = bytes[1];
            Ok(())
        } else {
            Err(format!("Store16 fault: {:#x}", addr))
        }
    }

    pub fn store32(&mut self, addr: u64, val: u32) -> Result<(), String> {
        if addr >= DRAM_BASE && addr < DRAM_END - 3 {
            let index = (addr - DRAM_BASE) as usize;
            let bytes = val.to_le_bytes();
            self.data[index] = bytes[0];
            self.data[index + 1] = bytes[1];
            self.data[index + 2] = bytes[2];
            self.data[index + 3] = bytes[3];
            Ok(())
        } else {
            Err(format!("Store32 fault: {:#x}", addr))
        }
    }

    pub fn store64(&mut self, addr: u64, val: u64) -> Result<(), String> {
        if addr >= DRAM_BASE && addr < DRAM_END - 7 {
            let index = (addr - DRAM_BASE) as usize;
            let bytes = val.to_le_bytes();
            self.data[index] = bytes[0];
            self.data[index + 1] = bytes[1];
            self.data[index + 2] = bytes[2];
            self.data[index + 3] = bytes[3];
            self.data[index + 4] = bytes[4];
            self.data[index + 5] = bytes[5];
            self.data[index + 6] = bytes[6];
            self.data[index + 7] = bytes[7];
            Ok(())
        } else {
            Err(format!("Store64 fault: {:#x}", addr))
        }
    }
    
    // For loading binary data (kernel, dtb)
    pub fn load_binary(&mut self, addr: u64, data: &[u8]) -> Result<(), String> {
        if addr >= DRAM_BASE && addr + data.len() as u64 <= DRAM_END {
            let index = (addr - DRAM_BASE) as usize;
            self.data[index..index + data.len()].copy_from_slice(data);
            Ok(())
        } else {
            Err(format!("Load binary fault: {:#x}", addr))
        }
    }
}
