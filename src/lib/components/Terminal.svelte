<script lang="ts">
  import { onMount, onDestroy, createEventDispatcher } from 'svelte';
  import { Terminal } from 'xterm';
  import { FitAddon } from 'xterm-addon-fit';
  import { WebLinksAddon } from 'xterm-addon-web-links';
  import 'xterm/css/xterm.css';

  // Props
  export let fontSize = 14;
  export let fontFamily = "'JetBrains Mono', 'Fira Code', 'Cascadia Code', monospace";
  export let cursorBlink = true;
  export let cursorStyle: 'block' | 'underline' | 'bar' = 'bar';
  export let theme = {
    background: '#0a0e14',
    foreground: '#e6edf3',
    cursor: '#58a6ff',
    cursorAccent: '#0a0e14',
    selectionBackground: 'rgba(88, 166, 255, 0.3)',
    black: '#0d1117',
    red: '#f85149',
    green: '#3fb950',
    yellow: '#d29922',
    blue: '#58a6ff',
    magenta: '#a371f7',
    cyan: '#39c5cf',
    white: '#e6edf3',
    brightBlack: '#6e7681',
    brightRed: '#ff7b72',
    brightGreen: '#56d364',
    brightYellow: '#e3b341',
    brightBlue: '#79c0ff',
    brightMagenta: '#bc8cff',
    brightCyan: '#56d4dd',
    brightWhite: '#ffffff',
  };

  const dispatch = createEventDispatcher();

  let terminalElement: HTMLDivElement;
  let terminalContainer: HTMLDivElement;
  let terminal: Terminal;
  let fitAddon: FitAddon;
  let webLinksAddon: WebLinksAddon;
  let resizeObserver: ResizeObserver;

  onMount(() => {
    initTerminal();
  });

  onDestroy(() => {
    dispose();
  });

  function initTerminal() {
    terminal = new Terminal({
      fontSize,
      fontFamily,
      cursorBlink,
      cursorStyle,
      theme,
      allowTransparency: true,
      scrollback: 10000,
      convertEol: true,
      disableStdin: false,
      windowsMode: false,
      drawBoldTextInBrightColors: true,
    });

    // Addons
    fitAddon = new FitAddon();
    webLinksAddon = new WebLinksAddon();

    terminal.loadAddon(fitAddon);
    terminal.loadAddon(webLinksAddon);

    // Abre no elemento DOM
    terminal.open(terminalElement);

    // Ajusta tamanho
    requestAnimationFrame(() => {
      fit();
    });

    // Observador de redimensionamento
    resizeObserver = new ResizeObserver(() => {
      fit();
    });
    resizeObserver.observe(terminalContainer);

    // Event listeners
    terminal.onData((data) => {
      dispatch('dataOutput', data);
    });

    // Emite evento ready
    dispatch('ready', terminal);
  }

  export function write(data: string | Uint8Array) {
    terminal?.write(data);
  }

  export function writeln(data: string | Uint8Array) {
    terminal?.writeln(data);
  }

  export function clear() {
    terminal?.clear();
  }

  export function reset() {
    terminal?.reset();
  }

  export function focus() {
    terminal?.focus();
  }

  export function fit() {
    try {
      fitAddon?.fit();
    } catch {
      // Ignora erros de fit quando elemento não está visível
    }
  }

  export function getTerminal() {
    return terminal;
  }

  export function scrollToBottom() {
    terminal?.scrollToBottom();
  }

  function dispose() {
    resizeObserver?.disconnect();
    terminal?.dispose();
  }
</script>

<div class="terminal-wrapper" bind:this={terminalContainer}>
  <div class="terminal-inner" bind:this={terminalElement}></div>
</div>

<style>
  .terminal-wrapper {
    width: 100%;
    height: 100%;
    background: var(--bg-terminal, #0a0e14);
    border-radius: var(--radius-md, 8px);
    overflow: hidden;
    position: relative;
  }

  .terminal-inner {
    width: 100%;
    height: 100%;
    padding: 12px;
  }

  /* xterm.js styles override */
  :global(.xterm) {
    height: 100%;
    padding: 0;
  }

  :global(.xterm-viewport) {
    overflow-y: auto !important;
  }

  :global(.xterm-viewport::-webkit-scrollbar) {
    width: 8px;
  }

  :global(.xterm-viewport::-webkit-scrollbar-track) {
    background: transparent;
  }

  :global(.xterm-viewport::-webkit-scrollbar-thumb) {
    background: rgba(255, 255, 255, 0.15);
    border-radius: 4px;
  }

  :global(.xterm-viewport::-webkit-scrollbar-thumb:hover) {
    background: rgba(255, 255, 255, 0.25);
  }
</style>
