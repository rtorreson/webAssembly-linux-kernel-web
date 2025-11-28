use crate::bus::Bus;
use crate::memory::DRAM_BASE;

pub struct Cpu {
    pub regs: [u64; 32],
    pub pc: u64,
    pub bus: Bus,
}

impl Cpu {
    pub fn new() -> Self {
        let mut cpu = Self {
            regs: [0; 32],
            pc: DRAM_BASE, // Start execution at RAM base
            bus: Bus::new(),
        };
        // Stack pointer usually starts at the end of memory
        cpu.regs[2] = DRAM_BASE + crate::memory::DRAM_SIZE; 
        cpu
    }

    pub fn fetch(&mut self) -> Result<u32, String> {
        self.bus.load32(self.pc)
    }

    pub fn execute(&mut self, inst: u32) -> Result<(), String> {
        // Basic instruction decoding (placeholder)
        // In a real implementation, this would be a massive match statement
        // handling RV64I, M, A, F, D, C extensions.
        
        let opcode = inst & 0x7f;
        let rd = (inst >> 7) & 0x1f;
        let funct3 = (inst >> 12) & 0x7;
        let rs1 = (inst >> 15) & 0x1f;
        let rs2 = (inst >> 20) & 0x1f;
        let funct7 = (inst >> 25) & 0x7f;

        // x0 is always 0
        self.regs[0] = 0;

        match opcode {
            0x13 => { // ADDI (I-type)
                let imm = ((inst as i32) >> 20) as i64;
                self.regs[rd as usize] = self.regs[rs1 as usize].wrapping_add(imm as u64);
            }
            0x33 => { // ADD (R-type)
                if funct3 == 0 && funct7 == 0 {
                    self.regs[rd as usize] = self.regs[rs1 as usize].wrapping_add(self.regs[rs2 as usize]);
                }
            }
            // ... implement thousands of instructions here
            _ => return Err(format!("Unknown instruction: {:#x} at pc {:#x}", inst, self.pc)),
        }
        
        // Next instruction
        self.pc = self.pc.wrapping_add(4);
        Ok(())
    }

    pub fn step(&mut self) -> Result<(), String> {
        let inst = self.fetch()?;
        self.execute(inst)?;
        Ok(())
    }
}
