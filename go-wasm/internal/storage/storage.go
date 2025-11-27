// +build js,wasm

package storage

import (
	"errors"
	"syscall/js"
)

// Adapter interface para abstração de storage
type Adapter interface {
	Get(key string) (string, error)
	Set(key, value string) error
	Delete(key string) error
	Keys() ([]string, error)
	Clear() error
}

// LocalStorageAdapter implementa storage usando localStorage
type LocalStorageAdapter struct {
	prefix string
}

// NewLocalStorageAdapter cria um novo adapter de localStorage
func NewLocalStorageAdapter(prefix string) *LocalStorageAdapter {
	return &LocalStorageAdapter{
		prefix: prefix,
	}
}

func (a *LocalStorageAdapter) getKey(key string) string {
	if a.prefix != "" {
		return a.prefix + ":" + key
	}
	return key
}

func (a *LocalStorageAdapter) localStorage() js.Value {
	return js.Global().Get("localStorage")
}

// Get obtém um valor do localStorage
func (a *LocalStorageAdapter) Get(key string) (string, error) {
	ls := a.localStorage()
	if ls.IsUndefined() {
		return "", errors.New("localStorage not available")
	}

	value := ls.Call("getItem", a.getKey(key))
	if value.IsNull() {
		return "", errors.New("key not found")
	}

	return value.String(), nil
}

// Set define um valor no localStorage
func (a *LocalStorageAdapter) Set(key, value string) error {
	ls := a.localStorage()
	if ls.IsUndefined() {
		return errors.New("localStorage not available")
	}

	ls.Call("setItem", a.getKey(key), value)
	return nil
}

// Delete remove um valor do localStorage
func (a *LocalStorageAdapter) Delete(key string) error {
	ls := a.localStorage()
	if ls.IsUndefined() {
		return errors.New("localStorage not available")
	}

	ls.Call("removeItem", a.getKey(key))
	return nil
}

// Keys retorna todas as chaves com o prefixo
func (a *LocalStorageAdapter) Keys() ([]string, error) {
	ls := a.localStorage()
	if ls.IsUndefined() {
		return nil, errors.New("localStorage not available")
	}

	length := ls.Get("length").Int()
	keys := make([]string, 0)

	for i := 0; i < length; i++ {
		key := ls.Call("key", i).String()
		if a.prefix == "" || len(key) > len(a.prefix)+1 && key[:len(a.prefix)+1] == a.prefix+":" {
			if a.prefix != "" {
				keys = append(keys, key[len(a.prefix)+1:])
			} else {
				keys = append(keys, key)
			}
		}
	}

	return keys, nil
}

// Clear limpa todos os valores com o prefixo
func (a *LocalStorageAdapter) Clear() error {
	keys, err := a.Keys()
	if err != nil {
		return err
	}

	for _, key := range keys {
		if err := a.Delete(key); err != nil {
			return err
		}
	}

	return nil
}

// MemoryAdapter implementa storage em memória (para testes)
type MemoryAdapter struct {
	data map[string]string
}

// NewMemoryAdapter cria um novo adapter em memória
func NewMemoryAdapter() *MemoryAdapter {
	return &MemoryAdapter{
		data: make(map[string]string),
	}
}

// Get obtém um valor da memória
func (a *MemoryAdapter) Get(key string) (string, error) {
	if v, ok := a.data[key]; ok {
		return v, nil
	}
	return "", errors.New("key not found")
}

// Set define um valor na memória
func (a *MemoryAdapter) Set(key, value string) error {
	a.data[key] = value
	return nil
}

// Delete remove um valor da memória
func (a *MemoryAdapter) Delete(key string) error {
	delete(a.data, key)
	return nil
}

// Keys retorna todas as chaves
func (a *MemoryAdapter) Keys() ([]string, error) {
	keys := make([]string, 0, len(a.data))
	for k := range a.data {
		keys = append(keys, k)
	}
	return keys, nil
}

// Clear limpa todos os valores
func (a *MemoryAdapter) Clear() error {
	a.data = make(map[string]string)
	return nil
}

