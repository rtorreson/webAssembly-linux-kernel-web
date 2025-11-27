// +build js,wasm

package snapshot

import (
	"crypto/sha256"
	"encoding/base64"
	"encoding/hex"
	"encoding/json"
	"errors"
	"time"

	"github.com/google/uuid"
	"github.com/linux-web-emulator/go-wasm/internal/storage"
)

const (
	snapshotsIndexKey = "snapshots_index"
	snapshotDataKey   = "snapshot_data_"
	maxSnapshots      = 10
)

// Info contém informações sobre um snapshot
type Info struct {
	ID        string `json:"id"`
	Name      string `json:"name"`
	CreatedAt int64  `json:"created_at"`
	SizeBytes int64  `json:"size_bytes"`
	Checksum  string `json:"checksum"`
}

// Manager gerencia snapshots
type Manager struct {
	storage storage.Adapter
	index   []Info
}

// NewManager cria um novo gerenciador de snapshots
func NewManager(storage storage.Adapter) *Manager {
	m := &Manager{
		storage: storage,
		index:   []Info{},
	}
	m.loadIndex()
	return m
}

func (m *Manager) loadIndex() {
	data, err := m.storage.Get(snapshotsIndexKey)
	if err != nil {
		m.index = []Info{}
		return
	}

	var index []Info
	if err := json.Unmarshal([]byte(data), &index); err != nil {
		m.index = []Info{}
		return
	}

	m.index = index
}

func (m *Manager) saveIndex() error {
	data, err := json.Marshal(m.index)
	if err != nil {
		return err
	}
	return m.storage.Set(snapshotsIndexKey, string(data))
}

// Create cria um novo snapshot
func (m *Manager) Create(name string, data []byte) (Info, error) {
	if name == "" {
		return Info{}, errors.New("snapshot name is required")
	}

	// Verifica limite de snapshots
	if len(m.index) >= maxSnapshots {
		// Remove o mais antigo
		oldestID := m.index[0].ID
		if err := m.Delete(oldestID); err != nil {
			return Info{}, err
		}
	}

	// Calcula checksum
	hash := sha256.Sum256(data)
	checksum := hex.EncodeToString(hash[:])

	// Cria info
	info := Info{
		ID:        uuid.New().String(),
		Name:      name,
		CreatedAt: time.Now().UnixMilli(),
		SizeBytes: int64(len(data)),
		Checksum:  checksum,
	}

	// Salva dados em base64
	encoded := base64.StdEncoding.EncodeToString(data)
	if err := m.storage.Set(snapshotDataKey+info.ID, encoded); err != nil {
		return Info{}, err
	}

	// Adiciona ao índice
	m.index = append(m.index, info)
	if err := m.saveIndex(); err != nil {
		m.storage.Delete(snapshotDataKey + info.ID)
		return Info{}, err
	}

	return info, nil
}

// Get obtém um snapshot pelo ID
func (m *Manager) Get(id string) (Info, []byte, error) {
	// Busca info no índice
	var info Info
	found := false
	for _, s := range m.index {
		if s.ID == id {
			info = s
			found = true
			break
		}
	}

	if !found {
		return Info{}, nil, errors.New("snapshot not found")
	}

	// Carrega dados
	encoded, err := m.storage.Get(snapshotDataKey + id)
	if err != nil {
		return Info{}, nil, err
	}

	data, err := base64.StdEncoding.DecodeString(encoded)
	if err != nil {
		return Info{}, nil, err
	}

	return info, data, nil
}

// Delete remove um snapshot
func (m *Manager) Delete(id string) error {
	// Remove do índice
	newIndex := make([]Info, 0, len(m.index))
	found := false
	for _, s := range m.index {
		if s.ID != id {
			newIndex = append(newIndex, s)
		} else {
			found = true
		}
	}

	if !found {
		return errors.New("snapshot not found")
	}

	// Remove dados
	if err := m.storage.Delete(snapshotDataKey + id); err != nil {
		return err
	}

	m.index = newIndex
	return m.saveIndex()
}

// List lista todos os snapshots
func (m *Manager) List() []Info {
	return m.index
}

// GetByName busca snapshot por nome
func (m *Manager) GetByName(name string) (Info, []byte, error) {
	for _, s := range m.index {
		if s.Name == name {
			return m.Get(s.ID)
		}
	}
	return Info{}, nil, errors.New("snapshot not found")
}

// Count retorna o número de snapshots
func (m *Manager) Count() int {
	return len(m.index)
}

// Clear remove todos os snapshots
func (m *Manager) Clear() error {
	for _, s := range m.index {
		m.storage.Delete(snapshotDataKey + s.ID)
	}
	m.index = []Info{}
	return m.saveIndex()
}

