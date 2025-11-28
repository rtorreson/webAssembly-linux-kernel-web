use wasm_bindgen::prelude::*;
use web_sys::console;

// 16550A UART
pub const UART_BASE: u64 = 0x1000_0000;
pub const UART_SIZE: u64 = 0x100;

pub struct Uart {
    pub data: [u8; UART_SIZE as usize],
    pub interrupting: bool,
}

impl Uart {
    pub fn new() -> Self {
        Self {
            data: [0; UART_SIZE as usize],
            interrupting: false,
        }
    }

    pub fn load(&mut self, addr: u64) -> u8 {
        let offset = addr - UART_BASE;
        match offset {
            0 => 0, // RBR (Receiver Buffer Register) - TODO: Implement input
            5 => 0x60, // LSR (Line Status Register) - TX empty
            _ => 0,
        }
    }

    pub fn store(&mut self, addr: u64, val: u8) {
        let offset = addr - UART_BASE;
        match offset {
            0 => {
                // THR (Transmitter Holding Register) - Output char
                // In a real emulator, we would buffer this or trigger an event
                // For now, we just log it to console for debug
                let c = val as char;
                console::log_1(&format!("UART Output: {}", c).into());
            }
            _ => {}
        }
    }
}
