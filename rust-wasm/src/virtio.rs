use wasm_bindgen::prelude::*;

// VirtIO MMIO
pub const VIRTIO_BASE: u64 = 0x1000_1000;
pub const VIRTIO_SIZE: u64 = 0x1000;

pub struct VirtioBlock {
    pub id: u64,
    pub status: u32,
    pub queue_sel: u32,
    pub queue_num: u32,
    pub queue_desc: u64,
    pub queue_avail: u64,
    pub queue_used: u64,
}

impl VirtioBlock {
    pub fn new() -> Self {
        Self {
            id: 0,
            status: 0,
            queue_sel: 0,
            queue_num: 0,
            queue_desc: 0,
            queue_avail: 0,
            queue_used: 0,
        }
    }

    pub fn load(&self, addr: u64) -> u32 {
        let offset = addr - VIRTIO_BASE;
        match offset {
            0x00 => 0x74726976, // Magic "virt"
            0x04 => 2,          // Version 2
            0x08 => 2,          // Device ID (Block)
            0x0c => 0,          // Vendor ID
            0x10 => 0,          // Host Features
            0x34 => self.queue_num, // Queue Num Max
            0x70 => self.status,    // Status
            _ => 0,
        }
    }

    pub fn store(&mut self, addr: u64, val: u32) {
        let offset = addr - VIRTIO_BASE;
        match offset {
            0x30 => self.queue_sel = val,
            0x38 => self.queue_num = val,
            0x40 => self.queue_desc = val as u64, // Low 32 bits
            0x44 => self.queue_desc |= (val as u64) << 32, // High 32 bits
            0x70 => self.status = val,
            _ => {}
        }
    }
}
