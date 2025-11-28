// FFI module for C/C++ extensions
// This demonstrates how to call C code from Rust

// Declare the C function
extern "C" {
    pub fn calculate_checksum_c(data: *const u8, len: usize) -> u32;
}

// Safe Rust wrapper
pub fn calculate_checksum_ffi(data: &[u8]) -> String {
    unsafe {
        let checksum = calculate_checksum_c(data.as_ptr(), data.len());
        format!("{:x}", checksum)
    }
}

// To use this, you would:
// 1. Compile checksum.c to a static library
// 2. Link it in build.rs
// 3. Call calculate_checksum_ffi from Rust code
