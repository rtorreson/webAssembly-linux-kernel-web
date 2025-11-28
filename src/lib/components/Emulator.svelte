<script lang="ts">
  import { onMount, onDestroy } from 'svelte';
  import Terminal from './Terminal.svelte';
  import {
    emulatorState,
    emulatorMetrics,
    loadingProgress,
    EmulatorState,
  } from '../stores/emulator.store';
  import {
    rustWasmState,
    isRustWasmReady,
    initializeRustWasm,
    loadLinux,
    step,
    getMetrics,
  } from '../stores/rust-wasm.store';
  import {
    AVAILABLE_IMAGES,
    type LinuxImage,
  } from '../models/emulator.models';
  import { GoWasmState } from '../models/go-wasm.models';

  let terminalComponent: Terminal;
  let selectedImageId = AVAILABLE_IMAGES[0].id;
  let animationFrameId: number;
  let isRunning = false;

  $: state = $emulatorState;
  $: metrics = $emulatorMetrics;
  $: progress = $loadingProgress;
  $: rustReady = $isRustWasmReady;

  $: stateLabel = {
    [EmulatorState.IDLE]: 'Ocioso',
    [EmulatorState.LOADING]: 'Carregando...',
    [EmulatorState.BOOTING]: 'Iniciando',
    [EmulatorState.RUNNING]: 'Executando',
    [EmulatorState.PAUSED]: 'Pausado',
    [EmulatorState.STOPPED]: 'Parado',
    [EmulatorState.ERROR]: 'Erro',
  }[state];

  onMount(async () => {
    try {
      await initializeRustWasm();
    } catch (error) {
      console.error('Failed to initialize Rust WASM:', error);
    }
  });

  onDestroy(() => {
    stopEmulator();
  });

  async function handleStart() {
    if (!rustReady) return;
    
    emulatorState.set(EmulatorState.LOADING);
    loadingProgress.set(0);

    try {
      const image = AVAILABLE_IMAGES.find(i => i.id === selectedImageId);
      if (terminalComponent) {
        terminalComponent.clear();
        terminalComponent.writeln(`\x1b[32m[INFO]\x1b[0m Iniciando ${image?.name}...`);
      }

      // 1. Download Kernel and DTB
      // For demo purposes, we'll assume we have these files or mock them
      console.log('Loading Linux Kernel...');
      
      // Mock loading (replace with actual fetch)
      const kernel = new Uint8Array(1024); // Placeholder
      const dtb = new Uint8Array(1024);    // Placeholder
      
      loadingProgress.set(50);
      
      // 2. Load into Emulator
      loadLinux(kernel, dtb);
      
      loadingProgress.set(100);
      emulatorState.set(EmulatorState.RUNNING);
      isRunning = true;
      
      // 3. Start Execution Loop
      runLoop();
      
      if (terminalComponent) {
        terminalComponent.writeln('Rust RISC-V Emulator Started');
        terminalComponent.writeln('Booting Linux...');
      }
      
    } catch (error) {
      console.error('Failed to start emulator:', error);
      emulatorState.set(EmulatorState.ERROR);
      if (terminalComponent) {
        terminalComponent.writeln(`\x1b[31m[ERRO]\x1b[0m ${error}`);
      }
    }
  }

  function stopEmulator() {
    isRunning = false;
    if (animationFrameId) {
      cancelAnimationFrame(animationFrameId);
    }
    emulatorState.set(EmulatorState.STOPPED);
  }

  function handlePause() {
    isRunning = false;
    emulatorState.set(EmulatorState.PAUSED);
    if (terminalComponent) terminalComponent.writeln('\x1b[33m[INFO]\x1b[0m Emulador pausado');
  }

  function handleResume() {
    isRunning = true;
    emulatorState.set(EmulatorState.RUNNING);
    runLoop();
    if (terminalComponent) terminalComponent.writeln('\x1b[32m[INFO]\x1b[0m Emulador retomado');
  }

  function handleStop() {
    stopEmulator();
    if (terminalComponent) terminalComponent.writeln('\x1b[31m[INFO]\x1b[0m Emulador parado');
  }

  function handleRestart() {
    stopEmulator();
    if (terminalComponent) terminalComponent.clear();
    handleStart();
  }

  function runLoop() {
    if (!isRunning) return;

    // Execute a batch of instructions per frame
    const instructionsPerFrame = 10000;
    
    try {
      for (let i = 0; i < instructionsPerFrame; i++) {
        step();
      }
      
      // Update metrics occasionally
      if (Math.random() < 0.01) {
        emulatorMetrics.set(getMetrics());
      }
      
      animationFrameId = requestAnimationFrame(runLoop);
    } catch (e) {
      console.error('Emulator Runtime Error:', e);
      if (terminalComponent) terminalComponent.writeln(`\r\nRuntime Error: ${e}`);
      stopEmulator();
    }
  }

  function onTerminalInput(event: CustomEvent<string>) {
    if (state === EmulatorState.RUNNING) {
      // Send input to Rust UART
      // TODO: Implement input in Rust UART and expose via store
      if (terminalComponent) terminalComponent.write(event.detail);
    }
  }

  function onTerminalReady(event: CustomEvent<any>) {
    // Terminal ready
    event.detail.writeln('\x1b[36mRust RISC-V Emulator Ready\x1b[0m');
  }

  function formatBytes(bytes: number): string {
    if (bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + ' ' + sizes[i];
  }

  function formatUptime(ms: number): string {
    if (ms === 0) return '00:00:00';
    const seconds = Math.floor(ms / 1000) % 60;
    const minutes = Math.floor(ms / 60000) % 60;
    const hours = Math.floor(ms / 3600000);
    return `${hours.toString().padStart(2, '0')}:${minutes
      .toString()
      .padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
  }
</script>

<div class="emulator-container">
  <!-- Header -->
  <header class="emulator-header">
    <div class="header-brand">
      <div class="logo">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <rect x="2" y="3" width="20" height="14" rx="2" ry="2"></rect>
          <line x1="8" y1="21" x2="16" y2="21"></line>
          <line x1="12" y1="17" x2="12" y2="21"></line>
        </svg>
      </div>
      <div class="brand-text">
        <h1>Linux Web Emulator</h1>
        <span class="version">v2.0.0 (Rust)</span>
      </div>
    </div>

    <div class="header-controls">
      <!-- Status Indicator -->
      <div class="status-indicator status-{state}">
        <span class="status-dot"></span>
        <span class="status-text">{stateLabel}</span>
      </div>

      <!-- Image Selector -->
      <select
        class="image-selector"
        bind:value={selectedImageId}
        disabled={state === EmulatorState.RUNNING || state === EmulatorState.BOOTING}
      >
        {#each AVAILABLE_IMAGES as image (image.id)}
          <option value={image.id}>{image.name} {image.version}</option>
        {/each}
      </select>

      <!-- Control Buttons -->
      <div class="control-buttons">
        {#if state === EmulatorState.IDLE || state === EmulatorState.STOPPED || state === EmulatorState.ERROR}
          <button class="btn btn-primary" on:click={handleStart}>
            <svg viewBox="0 0 24 24" fill="currentColor">
              <polygon points="5,3 19,12 5,21"></polygon>
            </svg>
            Iniciar
          </button>
        {/if}
        {#if state === EmulatorState.RUNNING}
          <button class="btn btn-warning" on:click={handlePause}>
            <svg viewBox="0 0 24 24" fill="currentColor">
              <rect x="6" y="4" width="4" height="16"></rect>
              <rect x="14" y="4" width="4" height="16"></rect>
            </svg>
            Pausar
          </button>
        {/if}
        {#if state === EmulatorState.PAUSED}
          <button class="btn btn-success" on:click={handleResume}>
            <svg viewBox="0 0 24 24" fill="currentColor">
              <polygon points="5,3 19,12 5,21"></polygon>
            </svg>
            Continuar
          </button>
        {/if}
        {#if state !== EmulatorState.IDLE && state !== EmulatorState.LOADING}
          <button class="btn btn-danger" on:click={handleStop}>
            <svg viewBox="0 0 24 24" fill="currentColor">
              <rect x="4" y="4" width="16" height="16" rx="2"></rect>
            </svg>
            Parar
          </button>
        {/if}
        <button
          class="btn btn-secondary"
          on:click={handleRestart}
          disabled={state === EmulatorState.IDLE || state === EmulatorState.LOADING}
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <path d="M23 4v6h-6"></path>
            <path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10"></path>
          </svg>
          Reiniciar
        </button>
      </div>
    </div>
  </header>

  <!-- Main Content -->
  <main class="emulator-main">
    <!-- Loading Overlay -->
    {#if state === EmulatorState.LOADING || state === EmulatorState.BOOTING}
      <div class="loading-overlay">
        <div class="loading-content">
          <div class="spinner"></div>
          <p class="loading-text">
            {#if state === EmulatorState.LOADING}
              Carregando emulador...
            {:else}
              Inicializando Linux...
            {/if}
          </p>
          <div class="loading-progress">
            <div class="progress-bar" style="width: {progress}%"></div>
          </div>
        </div>
      </div>
    {/if}

    <!-- Terminal -->
    <Terminal
      bind:this={terminalComponent}
      on:ready={onTerminalReady}
      on:dataOutput={onTerminalInput}
    />
  </main>

  <!-- Footer -->
  <footer class="emulator-footer">
    <div class="footer-left">
      <span class="metric">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <path d="M22 12h-4l-3 9L9 3l-3 9H2"></path>
        </svg>
        {metrics.ips.toLocaleString()} IPS
      </span>
      <span class="metric">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <rect x="2" y="2" width="20" height="8" rx="2" ry="2"></rect>
          <rect x="2" y="14" width="20" height="8" rx="2" ry="2"></rect>
          <line x1="6" y1="6" x2="6.01" y2="6"></line>
          <line x1="6" y1="18" x2="6.01" y2="18"></line>
        </svg>
        {formatBytes(metrics.memoryUsage)}
      </span>
      <span class="metric">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <circle cx="12" cy="12" r="10"></circle>
          <polyline points="12 6 12 12 16 14"></polyline>
        </svg>
        {formatUptime(metrics.uptime)}
      </span>
    </div>
    <div class="footer-right">
      <span class="go-wasm-status" class:ready={rustReady}>
        Rust WASM: {rustReady ? 'Ready' : 'Loading...'}
      </span>
    </div>
  </footer>
</div>

<style>
  .emulator-container {
    display: flex;
    flex-direction: column;
    height: 100vh;
    width: 100vw;
    background: linear-gradient(135deg, #0d1117 0%, #161b22 100%);
    color: var(--text-primary, #e6edf3);
  }

  /* Header */
  .emulator-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding: 16px 24px;
    background: rgba(22, 27, 34, 0.8);
    backdrop-filter: blur(10px);
    border-bottom: 1px solid var(--border-primary, #30363d);
    z-index: 10;
  }

  .header-brand {
    display: flex;
    align-items: center;
    gap: 12px;
  }

  .logo {
    width: 40px;
    height: 40px;
    background: linear-gradient(135deg, var(--accent-cyan, #39c5cf), var(--accent-purple, #a371f7));
    border-radius: 8px;
    display: flex;
    align-items: center;
    justify-content: center;
    color: white;
  }

  .logo svg {
    width: 24px;
    height: 24px;
  }

  .brand-text h1 {
    font-family: system-ui, -apple-system, sans-serif;
    font-size: 1.25rem;
    font-weight: 600;
    color: var(--text-primary, #e6edf3);
    margin: 0;
  }

  .version {
    font-size: 0.75rem;
    color: var(--text-muted, #8b949e);
    font-family: monospace;
  }

  .header-controls {
    display: flex;
    align-items: center;
    gap: 16px;
  }

  /* Status Indicator */
  .status-indicator {
    display: flex;
    align-items: center;
    gap: 8px;
    padding: 6px 12px;
    border-radius: 4px;
    background: var(--bg-tertiary, #21262d);
    font-size: 0.875rem;
  }

  .status-dot {
    width: 8px;
    height: 8px;
    border-radius: 50%;
    background: var(--text-muted, #8b949e);
  }

  .status-loading .status-dot,
  .status-booting .status-dot {
    background: var(--accent-orange, #d29922);
    animation: pulse 1s infinite;
  }

  .status-running .status-dot {
    background: var(--accent-green, #3fb950);
    box-shadow: 0 0 8px var(--accent-green, #3fb950);
  }

  .status-paused .status-dot {
    background: var(--accent-orange, #d29922);
  }

  .status-error .status-dot {
    background: var(--accent-red, #f85149);
  }

  /* Image Selector */
  .image-selector {
    padding: 8px 12px;
    border-radius: 4px;
    border: 1px solid var(--border-primary, #30363d);
    background: var(--bg-tertiary, #21262d);
    color: var(--text-primary, #e6edf3);
    font-family: system-ui, -apple-system, sans-serif;
    font-size: 0.875rem;
    cursor: pointer;
    outline: none;
    transition: border-color 0.2s ease;
  }

  .image-selector:hover:not(:disabled) {
    border-color: var(--accent-cyan, #39c5cf);
  }

  .image-selector:disabled {
    opacity: 0.5;
    cursor: not-allowed;
  }

  /* Buttons */
  .control-buttons {
    display: flex;
    gap: 8px;
  }

  .btn {
    display: flex;
    align-items: center;
    gap: 6px;
    padding: 8px 16px;
    border-radius: 4px;
    font-family: system-ui, -apple-system, sans-serif;
    font-size: 0.875rem;
    font-weight: 500;
    cursor: pointer;
    transition: all 0.2s ease;
    border: none;
    outline: none;
  }

  .btn svg {
    width: 16px;
    height: 16px;
  }

  .btn-primary {
    background: linear-gradient(135deg, var(--accent-cyan, #39c5cf), var(--accent-blue, #58a6ff));
    color: white;
  }

  .btn-primary:hover {
    box-shadow: 0 0 20px rgba(88, 166, 255, 0.3);
    transform: translateY(-1px);
  }

  .btn-success {
    background: var(--accent-green, #3fb950);
    color: white;
  }

  .btn-warning {
    background: var(--accent-orange, #d29922);
    color: white;
  }

  .btn-danger {
    background: var(--accent-red, #f85149);
    color: white;
  }

  .btn-secondary {
    background: var(--bg-tertiary, #21262d);
    color: var(--text-primary, #e6edf3);
    border: 1px solid var(--border-primary, #30363d);
  }

  .btn-secondary:hover:not(:disabled) {
    background: var(--border-primary, #30363d);
  }

  .btn:disabled {
    opacity: 0.5;
    cursor: not-allowed;
    transform: none;
  }

  /* Main Content */
  .emulator-main {
    flex: 1;
    position: relative;
    padding: 16px 24px;
    overflow: hidden;
  }

  /* Loading Overlay */
  .loading-overlay {
    position: absolute;
    inset: 0;
    background: rgba(13, 17, 23, 0.9);
    backdrop-filter: blur(4px);
    display: flex;
    align-items: center;
    justify-content: center;
    z-index: 20;
    animation: fadeIn 0.3s ease;
  }

  .loading-content {
    text-align: center;
  }

  .spinner {
    width: 48px;
    height: 48px;
    border: 3px solid var(--border-primary, #30363d);
    border-top-color: var(--accent-cyan, #39c5cf);
    border-radius: 50%;
    animation: spin 1s linear infinite;
    margin: 0 auto 16px;
  }

  .loading-text {
    color: var(--text-primary, #e6edf3);
    font-size: 1rem;
    margin-bottom: 16px;
  }

  .loading-progress {
    width: 200px;
    height: 4px;
    background: var(--bg-tertiary, #21262d);
    border-radius: 4px;
    overflow: hidden;
    margin: 0 auto;
  }

  .progress-bar {
    height: 100%;
    background: linear-gradient(90deg, var(--accent-cyan, #39c5cf), var(--accent-purple, #a371f7));
    border-radius: 4px;
    transition: width 0.3s ease;
  }

  /* Footer */
  .emulator-footer {
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding: 12px 24px;
    background: var(--bg-secondary, #0d1117);
    border-top: 1px solid var(--border-primary, #30363d);
    font-size: 0.75rem;
    font-family: monospace;
  }

  .footer-left {
    display: flex;
    gap: 24px;
  }

  .metric {
    display: flex;
    align-items: center;
    gap: 6px;
    color: var(--text-secondary, #8b949e);
  }

  .metric svg {
    width: 14px;
    height: 14px;
    opacity: 0.7;
  }

  .go-wasm-status {
    color: var(--text-muted, #8b949e);
  }

  .go-wasm-status.ready {
    color: var(--accent-green, #3fb950);
  }

  /* Animations */
  @keyframes pulse {
    0%,
    100% {
      opacity: 1;
    }
    50% {
      opacity: 0.5;
    }
  }

  @keyframes spin {
    to {
      transform: rotate(360deg);
    }
  }

  @keyframes fadeIn {
    from {
      opacity: 0;
    }
    to {
      opacity: 1;
    }
  }
</style>
