// +build js,wasm

package config

import (
	"encoding/json"

	"github.com/linux-web-emulator/go-wasm/internal/storage"
)

// EmulatorConfig representa a configuração do emulador
type EmulatorConfig struct {
	MemorySize    int64  `json:"memory_size"`
	VGAMemorySize int64  `json:"vga_memory_size"`
	ACPI          bool   `json:"acpi"`
	BzImageURL    string `json:"bzimage_url,omitempty"`
	InitrdURL     string `json:"initrd_url,omitempty"`
	RootFSURL     string `json:"rootfs_url,omitempty"`
	CmdLine       string `json:"cmdline,omitempty"`
	Autostart     bool   `json:"autostart"`
}

// DefaultConfig retorna a configuração padrão
func DefaultConfig() EmulatorConfig {
	return EmulatorConfig{
		MemorySize:    256 * 1024 * 1024, // 256MB
		VGAMemorySize: 8 * 1024 * 1024,   // 8MB
		ACPI:          true,
		Autostart:     true,
		CmdLine:       "rw init=/sbin/init console=ttyS0",
	}
}

// ValidationResult resultado da validação
type ValidationResult struct {
	Valid    bool     `json:"valid"`
	Errors   []string `json:"errors"`
	Warnings []string `json:"warnings"`
}

// Manager gerencia configurações
type Manager struct {
	storage storage.Adapter
	cache   map[string]string
}

// NewManager cria um novo gerenciador de configuração
func NewManager(storage storage.Adapter) *Manager {
	return &Manager{
		storage: storage,
		cache:   make(map[string]string),
	}
}

// Save salva uma configuração
func (m *Manager) Save(key, value string) error {
	m.cache[key] = value
	return m.storage.Set(key, value)
}

// Load carrega uma configuração
func (m *Manager) Load(key string) (string, error) {
	// Tenta cache primeiro
	if v, ok := m.cache[key]; ok {
		return v, nil
	}

	value, err := m.storage.Get(key)
	if err != nil {
		return "", err
	}

	m.cache[key] = value
	return value, nil
}

// Delete remove uma configuração
func (m *Manager) Delete(key string) error {
	delete(m.cache, key)
	return m.storage.Delete(key)
}

// Validate valida uma configuração JSON
func (m *Manager) Validate(configJSON string) ValidationResult {
	result := ValidationResult{
		Valid:    true,
		Errors:   []string{},
		Warnings: []string{},
	}

	if configJSON == "" {
		result.Valid = false
		result.Errors = append(result.Errors, "Configuration is empty")
		return result
	}

	var config EmulatorConfig
	if err := json.Unmarshal([]byte(configJSON), &config); err != nil {
		result.Valid = false
		result.Errors = append(result.Errors, "Invalid JSON format: "+err.Error())
		return result
	}

	// Validações de memória
	if config.MemorySize < 16*1024*1024 {
		result.Valid = false
		result.Errors = append(result.Errors, "Memory size must be at least 16MB")
	} else if config.MemorySize < 64*1024*1024 {
		result.Warnings = append(result.Warnings, "Memory size below 64MB may cause performance issues")
	}

	if config.MemorySize > 4*1024*1024*1024 {
		result.Warnings = append(result.Warnings, "Memory size above 4GB may cause browser instability")
	}

	// Validações de VGA
	if config.VGAMemorySize < 2*1024*1024 {
		result.Valid = false
		result.Errors = append(result.Errors, "VGA memory must be at least 2MB")
	}

	// Validações de imagem
	if config.BzImageURL == "" && config.InitrdURL == "" {
		result.Warnings = append(result.Warnings, "No kernel image specified")
	}

	return result
}

// SaveEmulatorConfig salva configuração do emulador
func (m *Manager) SaveEmulatorConfig(config EmulatorConfig) error {
	bytes, err := json.Marshal(config)
	if err != nil {
		return err
	}
	return m.Save("emulator_config", string(bytes))
}

// LoadEmulatorConfig carrega configuração do emulador
func (m *Manager) LoadEmulatorConfig() (EmulatorConfig, error) {
	str, err := m.Load("emulator_config")
	if err != nil || str == "" {
		return DefaultConfig(), nil
	}

	var config EmulatorConfig
	if err := json.Unmarshal([]byte(str), &config); err != nil {
		return DefaultConfig(), err
	}

	return config, nil
}

