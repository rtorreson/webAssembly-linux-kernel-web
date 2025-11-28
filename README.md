# Linux Web Emulator

A high-performance web-based Linux emulator built with **Svelte** and **Rust WebAssembly**.

## Architecture

### Frontend (Svelte + Vite)
- **Framework**: Svelte 5 with TypeScript
- **Terminal**: xterm.js for terminal emulation
- **Emulator**: v86 (JavaScript x86 emulator)
- **Build Tool**: Vite

### Backend (Rust WebAssembly)
- **Language**: Rust with wasm-bindgen
- **Features**:
  - Configuration management
  - Snapshot system
  - Metrics collection
  - C/C++ FFI support for extensions

## Project Structure

```
linux-web-emulator/
├── src/                    # Svelte frontend
│   ├── lib/
│   │   ├── components/     # Svelte components
│   │   │   ├── Emulator.svelte
│   │   │   └── Terminal.svelte
│   │   ├── stores/         # State management
│   │   │   ├── emulator.store.ts
│   │   │   └── rust-wasm.store.ts
│   │   └── models/         # TypeScript types
│   ├── App.svelte
│   └── main.ts
├── rust-wasm/              # Rust WebAssembly module
│   ├── src/
│   │   ├── lib.rs          # Main entry point
│   │   ├── config.rs       # Configuration
│   │   ├── snapshot.rs     # Snapshots
│   │   ├── metrics.rs      # Metrics
│   │   └── ffi.rs          # C/C++ FFI
│   ├── extensions/         # C/C++ extensions
│   │   └── checksum.c
│   ├── Cargo.toml
│   └── build.sh
├── public/                 # Static assets
│   ├── v86/                # v86 emulator files
│   ├── wasm/               # Compiled Wasm modules
│   └── images/             # Linux images
└── server/                 # Development server (optional)
```

## Getting Started

### Prerequisites
- **Node.js** (v18+)
- **Rust** (latest stable)
- **wasm-pack** (`cargo install wasm-pack`)

### Installation

1.  **Install dependencies**:
    ```bash
    npm install
    ```

2.  **Build Rust WebAssembly module**:
    ```bash
    cd rust-wasm
    ./build.sh
    cd ..
    ```

3.  **Run development server**:
    ```bash
    npm run dev
    ```

4.  **Build for production**:
    ```bash
    npm run build
    ```

## Features

### Linux Emulation
- Runs Linux in the browser using v86
- Supports kernel boot and ISO images
- Serial console for terminal interaction

### System Management (Rust)
- **Configuration**: Save/load emulator settings
- **Snapshots**: Create and restore system snapshots
- **Metrics**: Track performance and usage
- **Logging**: Structured logging system

### C/C++ Extensions
The Rust module supports calling C/C++ code via FFI. See `rust-wasm/extensions/` for examples.

## Performance

- **Memory Safe**: Rust prevents memory bugs at compile time
- **Zero-Copy**: Efficient data transfer between JS and Wasm
- **Small Binaries**: Optimized Wasm output (~50KB gzipped)
- **Fast Startup**: Instant module initialization

## Available Linux Images

1.  **Linux Demo** (Buildroot): Minimal Linux system, fast boot
2.  **Alpine Linux**: Lightweight distribution with package manager

## Development

### Project Commands
- `npm run dev` - Start development server
- `npm run build` - Build for production
- `npm run preview` - Preview production build

### Rust Commands
- `cd rust-wasm && ./build.sh` - Build Wasm module
- `cargo test` - Run Rust tests
- `cargo clippy` - Lint Rust code

## License

MIT
