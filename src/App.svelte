<script lang="ts">
  import Emulator from './lib/components/Emulator.svelte';
</script>

<Emulator />

<style global>
  :root {
    --bg-primary: #0d1117;
    --bg-secondary: #161b22;
    --bg-tertiary: #21262d;
    --bg-terminal: #0a0e14;
    
    --text-primary: #e6edf3;
    --text-secondary: #8b949e;
    --text-muted: #6e7681;
    
    --border-primary: #30363d;
    --border-secondary: #21262d;
    
    --accent-cyan: #39c5cf;
    --accent-purple: #a371f7;
    --accent-blue: #58a6ff;
    --accent-green: #3fb950;
    --accent-orange: #d29922;
    --accent-red: #f85149;
    
    --radius-sm: 4px;
    --radius-md: 8px;
    --radius-lg: 12px;
  }

  body {
    margin: 0;
    padding: 0;
    font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Oxygen,
      Ubuntu, Cantarell, 'Open Sans', 'Helvetica Neue', sans-serif;
    background: var(--bg-primary);
    color: var(--text-primary);
    overflow: hidden;
  }

  * {
    box-sizing: border-box;
  }
</style>
