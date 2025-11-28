use crate::memory::{Memory, DRAM_BASE};

pub struct Loader;

impl Loader {
    pub fn load_kernel(memory: &mut Memory, kernel_data: &[u8]) -> Result<u64, String> {
        // Load kernel at DRAM_BASE + 2MB (standard RISC-V boot convention)
        let kernel_addr = DRAM_BASE + 0x200000;
        memory.load_binary(kernel_addr, kernel_data)?;
        Ok(kernel_addr)
    }

    pub fn load_dtb(memory: &mut Memory, dtb_data: &[u8]) -> Result<u64, String> {
        // Load DTB at the end of DRAM (simplified)
        // In a real scenario, we'd calculate this based on memory size
        let dtb_addr = DRAM_BASE + 0x100000; // 1MB offset
        memory.load_binary(dtb_addr, dtb_data)?;
        Ok(dtb_addr)
    }
}
