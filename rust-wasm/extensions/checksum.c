#include <stdint.h>
#include <stddef.h>

// High-performance Adler-32 checksum implementation
// This can be called from Rust via FFI
uint32_t calculate_checksum_c(const uint8_t* data, size_t len) {
    uint32_t a = 1;
    uint32_t b = 0;
    
    for (size_t i = 0; i < len; i++) {
        a = (a + data[i]) % 65521;
        b = (b + a) % 65521;
    }
    
    return (b << 16) | a;
}
