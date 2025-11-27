# Linux Web Emulator

Execute Linux no navegador usando WebAssembly. Este projeto combina o emulador [v86](https://github.com/copy/v86) com uma interface moderna em Angular e um módulo auxiliar em Go WASM.

## 🚀 Características

- **Emulação x86 completa** no navegador via WebAssembly
- **Terminal interativo** com xterm.js
- **Múltiplas imagens Linux** suportadas (Alpine, Buildroot)
- **Módulo Go WASM** para persistência e configuração
- **Interface moderna** com tema escuro e responsiva
- **Snapshots** para salvar e restaurar estados

## 📋 Pré-requisitos

- [Node.js](https://nodejs.org/) 18+
- [Go](https://golang.org/dl/) 1.21+ (para compilar módulo WASM)
- Navegador moderno com suporte a WebAssembly

## 🛠️ Instalação

```bash
# Clone o repositório
cd linux-web-emulator

# Execute o script de setup (Windows PowerShell)
npm run setup

# Ou instale manualmente
npm install
npm run build:wasm
```

## 🎮 Uso

### Desenvolvimento

```bash
# Inicia servidor de desenvolvimento Angular
npm start

# Acesse http://localhost:4200
```

### Build de Produção

```bash
# Build Angular
npm run build:prod

# Serve com Go server (headers CORS/COOP/COEP)
npm run serve
```

### Compilar Go WASM

```bash
npm run build:wasm

# Ou diretamente
cd go-wasm
make build
```

## 📁 Estrutura do Projeto

```
linux-web-emulator/
├── src/                      # Código Angular
│   ├── app/
│   │   ├── components/       # Componentes UI
│   │   │   ├── terminal/     # Terminal xterm.js
│   │   │   └── emulator/     # Container principal
│   │   ├── services/         # Serviços Angular
│   │   │   ├── emulator.service.ts
│   │   │   ├── go-wasm.service.ts
│   │   │   └── storage.service.ts
│   │   ├── models/           # Interfaces TypeScript
│   │   └── types/            # Type definitions
│   └── assets/
│       ├── v86/              # Emulador v86
│       ├── wasm/             # Go WASM module
│       └── images/           # Imagens Linux
├── go-wasm/                  # Módulo Go WASM
│   ├── cmd/wasm/             # Entry point
│   └── internal/             # Packages internos
│       ├── bridge/           # Bridge JS<->Go
│       ├── config/           # Configuração
│       ├── metrics/          # Métricas
│       ├── snapshot/         # Snapshots
│       └── storage/          # Storage adapter
├── server/                   # Servidor Go
├── scripts/                  # Scripts de build
└── package.json
```

## 🐧 Imagens Linux

O projeto suporta imagens Linux customizadas. Coloque os arquivos em `src/assets/images/`:

### Alpine Linux (recomendado)
```
images/alpine/
├── bzImage        # Kernel
└── rootfs.ext4    # Sistema de arquivos
```

### Buildroot (mínimo)
```
images/buildroot/
├── bzImage           # Kernel
└── rootfs.cpio.gz    # initramfs
```

### Baixar arquivos necessários

#### 1. Emulador v86 (src/assets/v86/)
Baixe do GitHub Releases: https://github.com/copy/v86/releases
- `libv86.js`
- `v86.wasm`

#### 2. BIOS (src/assets/v86/)
Baixe do repositório v86:
- SeaBIOS: https://raw.githubusercontent.com/nickvergessen/nickvergessen.github.io/master/v86/seabios.bin
- VGA BIOS: https://raw.githubusercontent.com/nickvergessen/nickvergessen.github.io/master/v86/vgabios.bin

Ou compile do código-fonte: https://github.com/nickvergessen/nickvergessen.github.io/tree/master/v86

#### 3. Imagem Linux ISO (src/assets/images/)
Escolha uma:
- **Alpine Linux (recomendado)**: https://dl-cdn.alpinelinux.org/alpine/v3.19/releases/x86/alpine-virt-3.19.1-x86.iso
- **Tiny Core Linux**: http://tinycorelinux.net/15.x/x86/release/Core-current.iso
- **Internet Archive**: https://archive.org/download/linux-4.15-buildroot/linux4.iso

Renomeie para `alpine.iso`, `tinycore.iso` ou `linux.iso` conforme a opção.

## ⚙️ Configuração

### Opções do Emulador

Edite as configurações em `src/app/models/emulator.models.ts`:

```typescript
const config: EmulatorConfig = {
  memory_size: 256 * 1024 * 1024,  // 256MB RAM
  vga_memory_size: 8 * 1024 * 1024, // 8MB VRAM
  acpi: true,
  autostart: true,
};
```

### Linha de Comando do Kernel

```typescript
cmdline: 'rw root=/dev/sda init=/sbin/init console=ttyS0'
```

## 🔧 Arquitetura

```
┌─────────────────────────────────────────────┐
│             Angular Frontend                │
│  ┌──────────┐    ┌──────────┐              │
│  │ Terminal │◄──►│ Emulator │              │
│  │(xterm.js)│    │Container │              │
│  └──────────┘    └────┬─────┘              │
│                       │                     │
│  ┌────────────────────┴──────────────────┐ │
│  │         Services Layer                 │ │
│  │ EmulatorService │ GoWasmService       │ │
│  └────────────────────┬──────────────────┘ │
└───────────────────────┼─────────────────────┘
                        │
       ┌────────────────┴────────────────┐
       │                                 │
┌──────▼──────┐                  ┌──────▼──────┐
│  v86 WASM   │                  │  Go WASM    │
│ (Emulador)  │◄────────────────►│ (Auxiliar)  │
└──────┬──────┘                  └─────────────┘
       │
┌──────▼──────┐
│ Linux Image │
│  (Alpine)   │
└─────────────┘
```

## 📝 API do Go WASM

O módulo Go expõe funções via `window.GoWasm`:

```typescript
// Versão
GoWasm.getVersion(): string

// Configuração
GoWasm.saveConfig(key: string, value: string): boolean
GoWasm.loadConfig(key: string): string
GoWasm.validateConfig(configJson: string): ValidationResult

// Snapshots
GoWasm.createSnapshot(name: string): SnapshotInfo
GoWasm.listSnapshots(): SnapshotInfo[]
GoWasm.deleteSnapshot(id: string): boolean

// Métricas
GoWasm.getMetrics(): MetricsData
GoWasm.resetMetrics(): void

// Logging
GoWasm.log(level: string, message: string, data?: string): void
```

## 🤝 Contribuindo

1. Fork o projeto
2. Crie sua feature branch (`git checkout -b feature/AmazingFeature`)
3. Commit suas mudanças (`git commit -m 'Add some AmazingFeature'`)
4. Push para a branch (`git push origin feature/AmazingFeature`)
5. Abra um Pull Request

## 📄 Licença

Este projeto está sob a licença MIT. Veja o arquivo [LICENSE](LICENSE) para detalhes.

## 🙏 Créditos

- [v86](https://github.com/copy/v86) - Emulador x86 em JavaScript/WebAssembly
- [xterm.js](https://xtermjs.org/) - Terminal web
- [Angular](https://angular.io/) - Framework frontend

## 🐛 Problemas Conhecidos

1. **SharedArrayBuffer**: Requer headers COOP/COEP. Use o servidor Go incluso.
2. **Memória**: Imagens grandes podem causar lentidão em dispositivos com pouca RAM.
3. **Mobile**: Desempenho limitado em dispositivos móveis.

