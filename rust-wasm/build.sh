#!/bin/bash

# Build script for Rust Wasm module

# Check if wasm-pack is installed
if ! command -v wasm-pack &> /dev/null; then
    echo "Error: wasm-pack not found. Install it with:"
    echo "  cargo install wasm-pack"
    exit 1
fi

# Build the Wasm module
echo "Building Rust Wasm module..."
wasm-pack build --target web --out-dir ../public/wasm/rust --release

# Rename files for consistency
cd ../public/wasm/rust
mv linux_emulator_rust_bg.wasm rust-wasm.wasm 2>/dev/null || true
mv linux_emulator_rust.js rust-wasm.js 2>/dev/null || true

echo "Build complete! Files are in public/wasm/rust/"
