use crate::memory::{Memory, DRAM_BASE, DRAM_END};
use crate::uart::{Uart, UART_BASE, UART_SIZE};
use crate::virtio::{VirtioBlock, VIRTIO_BASE, VIRTIO_SIZE};

pub struct Bus {
    pub memory: Memory,
    pub uart: Uart,
    pub virtio: VirtioBlock,
}

impl Bus {
    pub fn new() -> Self {
        Self {
            memory: Memory::new(),
            uart: Uart::new(),
            virtio: VirtioBlock::new(),
        }
    }

    pub fn load8(&mut self, addr: u64) -> Result<u8, String> {
        if addr >= DRAM_BASE && addr < DRAM_END {
            self.memory.load8(addr)
        } else if addr >= UART_BASE && addr < UART_BASE + UART_SIZE {
            Ok(self.uart.load(addr))
        } else {
            Err(format!("Bus Load8 fault: {:#x}", addr))
        }
    }

    pub fn load16(&mut self, addr: u64) -> Result<u16, String> {
        if addr >= DRAM_BASE && addr < DRAM_END {
            self.memory.load16(addr)
        } else {
            Err(format!("Bus Load16 fault: {:#x}", addr))
        }
    }

    pub fn load32(&mut self, addr: u64) -> Result<u32, String> {
        if addr >= DRAM_BASE && addr < DRAM_END {
            self.memory.load32(addr)
        } else if addr >= VIRTIO_BASE && addr < VIRTIO_BASE + VIRTIO_SIZE {
            Ok(self.virtio.load(addr))
        } else {
            Err(format!("Bus Load32 fault: {:#x}", addr))
        }
    }

    pub fn load64(&mut self, addr: u64) -> Result<u64, String> {
        if addr >= DRAM_BASE && addr < DRAM_END {
            self.memory.load64(addr)
        } else {
            Err(format!("Bus Load64 fault: {:#x}", addr))
        }
    }

    pub fn store8(&mut self, addr: u64, val: u8) -> Result<(), String> {
        if addr >= DRAM_BASE && addr < DRAM_END {
            self.memory.store8(addr, val)
        } else if addr >= UART_BASE && addr < UART_BASE + UART_SIZE {
            self.uart.store(addr, val);
            Ok(())
        } else {
            Err(format!("Bus Store8 fault: {:#x}", addr))
        }
    }

    pub fn store16(&mut self, addr: u64, val: u16) -> Result<(), String> {
        if addr >= DRAM_BASE && addr < DRAM_END {
            self.memory.store16(addr, val)
        } else {
            Err(format!("Bus Store16 fault: {:#x}", addr))
        }
    }

    pub fn store32(&mut self, addr: u64, val: u32) -> Result<(), String> {
        if addr >= DRAM_BASE && addr < DRAM_END {
            self.memory.store32(addr, val)
        } else if addr >= VIRTIO_BASE && addr < VIRTIO_BASE + VIRTIO_SIZE {
            self.virtio.store(addr, val);
            Ok(())
        } else {
            Err(format!("Bus Store32 fault: {:#x}", addr))
        }
    }

    pub fn store64(&mut self, addr: u64, val: u64) -> Result<(), String> {
        if addr >= DRAM_BASE && addr < DRAM_END {
            self.memory.store64(addr, val)
        } else {
            Err(format!("Bus Store64 fault: {:#x}", addr))
        }
    }
}
