// +build js,wasm

package metrics

import (
	"sync"
	"time"

	"github.com/google/uuid"
)

// Data contém dados de métricas
type Data struct {
	SessionID     string `json:"session_id"`
	StartedAt     int64  `json:"started_at"`
	TotalCommands int64  `json:"total_commands"`
	TotalBytesIn  int64  `json:"total_bytes_in"`
	TotalBytesOut int64  `json:"total_bytes_out"`
	ErrorsCount   int64  `json:"errors_count"`
	SnapshotsCount int64 `json:"snapshots_count"`
	ConfigChanges int64  `json:"config_changes"`
	LogsCount     int64  `json:"logs_count"`
	LastActivity  int64  `json:"last_activity"`
}

// Collector coleta métricas de uso
type Collector struct {
	mu   sync.RWMutex
	data Data
}

// NewCollector cria um novo coletor de métricas
func NewCollector() *Collector {
	return &Collector{
		data: Data{
			SessionID: uuid.New().String(),
		},
	}
}

// Start inicia a coleta de métricas
func (c *Collector) Start() {
	c.mu.Lock()
	defer c.mu.Unlock()

	c.data.StartedAt = time.Now().UnixMilli()
	c.data.LastActivity = c.data.StartedAt
}

// Reset reseta as métricas
func (c *Collector) Reset() {
	c.mu.Lock()
	defer c.mu.Unlock()

	c.data = Data{
		SessionID:    uuid.New().String(),
		StartedAt:    time.Now().UnixMilli(),
		LastActivity: time.Now().UnixMilli(),
	}
}

// GetData retorna os dados de métricas
func (c *Collector) GetData() Data {
	c.mu.RLock()
	defer c.mu.RUnlock()

	return c.data
}

// IncrementCommands incrementa o contador de comandos
func (c *Collector) IncrementCommands() {
	c.mu.Lock()
	defer c.mu.Unlock()

	c.data.TotalCommands++
	c.data.LastActivity = time.Now().UnixMilli()
}

// AddBytesIn adiciona bytes de entrada
func (c *Collector) AddBytesIn(n int64) {
	c.mu.Lock()
	defer c.mu.Unlock()

	c.data.TotalBytesIn += n
	c.data.LastActivity = time.Now().UnixMilli()
}

// AddBytesOut adiciona bytes de saída
func (c *Collector) AddBytesOut(n int64) {
	c.mu.Lock()
	defer c.mu.Unlock()

	c.data.TotalBytesOut += n
	c.data.LastActivity = time.Now().UnixMilli()
}

// IncrementErrors incrementa o contador de erros
func (c *Collector) IncrementErrors() {
	c.mu.Lock()
	defer c.mu.Unlock()

	c.data.ErrorsCount++
	c.data.LastActivity = time.Now().UnixMilli()
}

// IncrementSnapshots incrementa o contador de snapshots
func (c *Collector) IncrementSnapshots() {
	c.mu.Lock()
	defer c.mu.Unlock()

	c.data.SnapshotsCount++
	c.data.LastActivity = time.Now().UnixMilli()
}

// IncrementConfigChanges incrementa o contador de mudanças de configuração
func (c *Collector) IncrementConfigChanges() {
	c.mu.Lock()
	defer c.mu.Unlock()

	c.data.ConfigChanges++
	c.data.LastActivity = time.Now().UnixMilli()
}

// IncrementLogs incrementa o contador de logs
func (c *Collector) IncrementLogs() {
	c.mu.Lock()
	defer c.mu.Unlock()

	c.data.LogsCount++
}

// GetUptime retorna o tempo de execução em ms
func (c *Collector) GetUptime() int64 {
	c.mu.RLock()
	defer c.mu.RUnlock()

	if c.data.StartedAt == 0 {
		return 0
	}
	return time.Now().UnixMilli() - c.data.StartedAt
}

// GetSessionID retorna o ID da sessão atual
func (c *Collector) GetSessionID() string {
	c.mu.RLock()
	defer c.mu.RUnlock()

	return c.data.SessionID
}

