package main

import (
	"flag"
	"fmt"
	"log"
	"net/http"
	"os"
	"path/filepath"
	"strings"
)

const (
	defaultPort = 8080
	defaultDir  = "../dist/linux-web-emulator/browser"
)

func main() {
	port := flag.Int("port", defaultPort, "Porta do servidor")
	dir := flag.String("dir", defaultDir, "Diretório para servir")
	flag.Parse()

	// Resolve caminho absoluto
	absDir, err := filepath.Abs(*dir)
	if err != nil {
		log.Fatalf("Erro ao resolver caminho: %v", err)
	}

	// Verifica se diretório existe
	if _, err := os.Stat(absDir); os.IsNotExist(err) {
		log.Printf("Diretório não existe: %s", absDir)
		log.Printf("Execute 'npm run build' primeiro")

		// Tenta servir do src para desenvolvimento
		srcDir := filepath.Join(filepath.Dir(absDir), "..", "src")
		if _, err := os.Stat(srcDir); err == nil {
			absDir = srcDir
			log.Printf("Servindo diretório src: %s", absDir)
		} else {
			os.Exit(1)
		}
	}

	// Handler customizado com CORS e headers WASM
	handler := http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		// CORS headers
		w.Header().Set("Access-Control-Allow-Origin", "*")
		w.Header().Set("Access-Control-Allow-Methods", "GET, OPTIONS")
		w.Header().Set("Access-Control-Allow-Headers", "Content-Type")

		// Headers necessários para SharedArrayBuffer (v86)
		w.Header().Set("Cross-Origin-Opener-Policy", "same-origin")
		w.Header().Set("Cross-Origin-Embedder-Policy", "require-corp")

		// Content-Type para arquivos específicos
		path := r.URL.Path
		switch {
		case strings.HasSuffix(path, ".wasm"):
			w.Header().Set("Content-Type", "application/wasm")
		case strings.HasSuffix(path, ".js"):
			w.Header().Set("Content-Type", "application/javascript")
		case strings.HasSuffix(path, ".json"):
			w.Header().Set("Content-Type", "application/json")
		case strings.HasSuffix(path, ".bin"):
			w.Header().Set("Content-Type", "application/octet-stream")
		}

		// Serve arquivos estáticos
		http.FileServer(http.Dir(absDir)).ServeHTTP(w, r)
	})

	// Configura servidor
	addr := fmt.Sprintf(":%d", *port)

	fmt.Println("╔══════════════════════════════════════════════════════╗")
	fmt.Println("║           Linux Web Emulator - Server                ║")
	fmt.Println("╚══════════════════════════════════════════════════════╝")
	fmt.Println()
	fmt.Printf("  📁 Servindo: %s\n", absDir)
	fmt.Printf("  🌐 URL: http://localhost%s\n", addr)
	fmt.Println()
	fmt.Println("  Headers habilitados:")
	fmt.Println("    • CORS")
	fmt.Println("    • Cross-Origin-Opener-Policy: same-origin")
	fmt.Println("    • Cross-Origin-Embedder-Policy: require-corp")
	fmt.Println()
	fmt.Println("  Pressione Ctrl+C para encerrar")
	fmt.Println()

	// Inicia servidor
	if err := http.ListenAndServe(addr, handler); err != nil {
		log.Fatalf("Erro ao iniciar servidor: %v", err)
	}
}

