.PHONY: build clean test

GOOS := js
GOARCH := wasm
OUTPUT := ../src/assets/wasm/main.wasm
WASM_EXEC := $(shell go env GOROOT)/misc/wasm/wasm_exec.js

build:
	@echo "Building Go WASM module..."
	@mkdir -p ../src/assets/wasm
	GOOS=$(GOOS) GOARCH=$(GOARCH) go build -o $(OUTPUT) ./cmd/wasm/main.go
	@cp $(WASM_EXEC) ../src/assets/wasm/
	@echo "Build complete: $(OUTPUT)"

clean:
	@echo "Cleaning..."
	@rm -f $(OUTPUT)
	@rm -f ../src/assets/wasm/wasm_exec.js
	@echo "Clean complete"

test:
	@echo "Running tests..."
	go test ./...
	@echo "Tests complete"

deps:
	@echo "Installing dependencies..."
	go mod download
	go mod tidy
	@echo "Dependencies installed"

size:
	@echo "WASM file size:"
	@ls -lh $(OUTPUT) 2>/dev/null || echo "Build the module first"

