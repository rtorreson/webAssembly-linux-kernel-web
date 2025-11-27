// +build js,wasm

package main

import (
	"encoding/json"
	"syscall/js"
	"time"

	"github.com/linux-web-emulator/go-wasm/internal/bridge"
	"github.com/linux-web-emulator/go-wasm/internal/config"
	"github.com/linux-web-emulator/go-wasm/internal/metrics"
	"github.com/linux-web-emulator/go-wasm/internal/snapshot"
	"github.com/linux-web-emulator/go-wasm/internal/storage"
)

const Version = "1.0.0"

var (
	configManager   *config.Manager
	snapshotManager *snapshot.Manager
	metricsCollector *metrics.Collector
	storageAdapter  storage.Adapter
)

func main() {
	// Canal para manter o programa Go rodando
	done := make(chan struct{})

	// Inicializa componentes
	storageAdapter = storage.NewLocalStorageAdapter("linux-emulator")
	configManager = config.NewManager(storageAdapter)
	snapshotManager = snapshot.NewManager(storageAdapter)
	metricsCollector = metrics.NewCollector()

	// Registra funções JavaScript
	registerFunctions()

	// Log de inicialização
	bridge.ConsoleLog("info", "Go WASM module initialized", map[string]interface{}{
		"version": Version,
		"time":    time.Now().Unix(),
	})

	// Dispara evento de ready
	bridge.DispatchEvent("go-wasm-ready", map[string]interface{}{
		"version": Version,
	})

	// Mantém o programa rodando
	<-done
}

func registerFunctions() {
	global := js.Global()

	// Cria namespace para as funções Go
	goWasm := js.ValueOf(map[string]interface{}{})

	// Registra cada função
	goWasm.Set("getVersion", js.FuncOf(getVersion))
	goWasm.Set("init", js.FuncOf(initModule))
	goWasm.Set("saveConfig", js.FuncOf(saveConfig))
	goWasm.Set("loadConfig", js.FuncOf(loadConfig))
	goWasm.Set("validateConfig", js.FuncOf(validateConfig))
	goWasm.Set("createSnapshot", js.FuncOf(createSnapshot))
	goWasm.Set("listSnapshots", js.FuncOf(listSnapshots))
	goWasm.Set("deleteSnapshot", js.FuncOf(deleteSnapshot))
	goWasm.Set("log", js.FuncOf(logEvent))
	goWasm.Set("getMetrics", js.FuncOf(getMetrics))
	goWasm.Set("resetMetrics", js.FuncOf(resetMetrics))
	goWasm.Set("generateSessionId", js.FuncOf(generateSessionId))

	// Expõe no objeto global
	global.Set("GoWasm", goWasm)
}

// getVersion retorna a versão do módulo
func getVersion(this js.Value, args []js.Value) interface{} {
	return Version
}

// initModule inicializa o módulo com configurações
func initModule(this js.Value, args []js.Value) interface{} {
	metricsCollector.Start()

	return js.ValueOf(map[string]interface{}{
		"success": true,
		"version": Version,
	})
}

// saveConfig salva uma configuração
func saveConfig(this js.Value, args []js.Value) interface{} {
	if len(args) < 2 {
		return js.ValueOf(false)
	}

	key := args[0].String()
	value := args[1].String()

	err := configManager.Save(key, value)
	if err != nil {
		bridge.ConsoleLog("error", "Failed to save config", map[string]interface{}{
			"key":   key,
			"error": err.Error(),
		})
		return js.ValueOf(false)
	}

	metricsCollector.IncrementConfigChanges()
	return js.ValueOf(true)
}

// loadConfig carrega uma configuração
func loadConfig(this js.Value, args []js.Value) interface{} {
	if len(args) < 1 {
		return js.ValueOf("")
	}

	key := args[0].String()
	value, err := configManager.Load(key)
	if err != nil {
		return js.ValueOf("")
	}

	return js.ValueOf(value)
}

// validateConfig valida uma configuração JSON
func validateConfig(this js.Value, args []js.Value) interface{} {
	if len(args) < 1 {
		return toJSValue(config.ValidationResult{
			Valid:    false,
			Errors:   []string{"No configuration provided"},
			Warnings: []string{},
		})
	}

	configJSON := args[0].String()
	result := configManager.Validate(configJSON)

	return toJSValue(result)
}

// createSnapshot cria um snapshot
func createSnapshot(this js.Value, args []js.Value) interface{} {
	if len(args) < 1 {
		return toJSValue(snapshot.Info{})
	}

	name := args[0].String()
	var data []byte
	if len(args) > 1 {
		data = jsArrayToBytes(args[1])
	}

	info, err := snapshotManager.Create(name, data)
	if err != nil {
		bridge.ConsoleLog("error", "Failed to create snapshot", map[string]interface{}{
			"name":  name,
			"error": err.Error(),
		})
		return toJSValue(snapshot.Info{})
	}

	metricsCollector.IncrementSnapshots()
	return toJSValue(info)
}

// listSnapshots lista todos os snapshots
func listSnapshots(this js.Value, args []js.Value) interface{} {
	snapshots := snapshotManager.List()
	return toJSValue(snapshots)
}

// deleteSnapshot remove um snapshot
func deleteSnapshot(this js.Value, args []js.Value) interface{} {
	if len(args) < 1 {
		return js.ValueOf(false)
	}

	id := args[0].String()
	err := snapshotManager.Delete(id)
	if err != nil {
		bridge.ConsoleLog("error", "Failed to delete snapshot", map[string]interface{}{
			"id":    id,
			"error": err.Error(),
		})
		return js.ValueOf(false)
	}

	return js.ValueOf(true)
}

// logEvent registra um evento de log
func logEvent(this js.Value, args []js.Value) interface{} {
	if len(args) < 2 {
		return js.Undefined()
	}

	level := args[0].String()
	message := args[1].String()

	var data map[string]interface{}
	if len(args) > 2 && !args[2].IsUndefined() {
		json.Unmarshal([]byte(args[2].String()), &data)
	}

	bridge.ConsoleLog(level, message, data)
	metricsCollector.IncrementLogs()

	return js.Undefined()
}

// getMetrics retorna as métricas coletadas
func getMetrics(this js.Value, args []js.Value) interface{} {
	data := metricsCollector.GetData()
	return toJSValue(data)
}

// resetMetrics reseta as métricas
func resetMetrics(this js.Value, args []js.Value) interface{} {
	metricsCollector.Reset()
	return js.Undefined()
}

// generateSessionId gera um ID de sessão único
func generateSessionId(this js.Value, args []js.Value) interface{} {
	return js.ValueOf(bridge.GenerateUUID())
}

// Helpers

func toJSValue(v interface{}) js.Value {
	jsonBytes, err := json.Marshal(v)
	if err != nil {
		return js.Null()
	}

	return js.Global().Get("JSON").Call("parse", string(jsonBytes))
}

func jsArrayToBytes(jsArray js.Value) []byte {
	length := jsArray.Get("length").Int()
	bytes := make([]byte, length)
	for i := 0; i < length; i++ {
		bytes[i] = byte(jsArray.Index(i).Int())
	}
	return bytes
}

