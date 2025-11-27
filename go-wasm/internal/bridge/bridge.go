// +build js,wasm

package bridge

import (
	"encoding/json"
	"syscall/js"
	"time"

	"github.com/google/uuid"
)

// ConsoleLog envia log para o console JavaScript
func ConsoleLog(level string, message string, data map[string]interface{}) {
	console := js.Global().Get("console")

	logData := map[string]interface{}{
		"timestamp": time.Now().UnixMilli(),
		"level":     level,
		"message":   message,
		"source":    "go-wasm",
	}

	if data != nil {
		logData["data"] = data
	}

	jsonStr, _ := json.Marshal(logData)

	switch level {
	case "debug":
		console.Call("debug", "[GoWasm]", message, string(jsonStr))
	case "info":
		console.Call("info", "[GoWasm]", message, string(jsonStr))
	case "warn":
		console.Call("warn", "[GoWasm]", message, string(jsonStr))
	case "error":
		console.Call("error", "[GoWasm]", message, string(jsonStr))
	default:
		console.Call("log", "[GoWasm]", message, string(jsonStr))
	}
}

// DispatchEvent dispara um evento customizado no DOM
func DispatchEvent(eventName string, detail map[string]interface{}) {
	document := js.Global().Get("document")

	detailJSON, _ := json.Marshal(detail)

	eventInit := js.ValueOf(map[string]interface{}{
		"detail": js.Global().Get("JSON").Call("parse", string(detailJSON)),
	})

	customEvent := js.Global().Get("CustomEvent").New(eventName, eventInit)
	document.Call("dispatchEvent", customEvent)
}

// GenerateUUID gera um UUID v4
func GenerateUUID() string {
	return uuid.New().String()
}

// GetTimestamp retorna timestamp atual em milissegundos
func GetTimestamp() int64 {
	return time.Now().UnixMilli()
}

// CallJSFunction chama uma função JavaScript global
func CallJSFunction(name string, args ...interface{}) js.Value {
	fn := js.Global().Get(name)
	if fn.IsUndefined() {
		ConsoleLog("warn", "JavaScript function not found", map[string]interface{}{
			"function": name,
		})
		return js.Undefined()
	}

	jsArgs := make([]interface{}, len(args))
	for i, arg := range args {
		jsArgs[i] = arg
	}

	return fn.Invoke(jsArgs...)
}

// SetGlobalValue define um valor no objeto global JavaScript
func SetGlobalValue(name string, value interface{}) {
	js.Global().Set(name, value)
}

// GetGlobalValue obtém um valor do objeto global JavaScript
func GetGlobalValue(name string) js.Value {
	return js.Global().Get(name)
}

// NewPromise cria uma Promise JavaScript
func NewPromise(executor func(resolve, reject js.Value)) js.Value {
	handler := js.FuncOf(func(this js.Value, args []js.Value) interface{} {
		resolve := args[0]
		reject := args[1]

		go func() {
			executor(resolve, reject)
		}()

		return nil
	})

	return js.Global().Get("Promise").New(handler)
}

// FromJSON converte JSON string para js.Value
func FromJSON(jsonStr string) js.Value {
	return js.Global().Get("JSON").Call("parse", jsonStr)
}

// ToJSON converte interface{} para JSON string
func ToJSON(v interface{}) string {
	bytes, err := json.Marshal(v)
	if err != nil {
		return "{}"
	}
	return string(bytes)
}

