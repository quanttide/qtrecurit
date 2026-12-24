// Package store 提供数据持久化抽象层。
//
// 存储驱动来自 quanttide-core 的 storage：file 给本地开发与测试，oss 给生产
// （OSS 驱动在 storage/oss 子包，blank import 后由 storage.New 按驱动名选用）。
//
// 集合沿用快照格式落成一个对象：{key}/{collection}.json，内容为
// {"records":{"id":{...}}}，整份读出、整对象覆盖写——对象键与数据形状与历史
// 数据一致，已有数据不需要迁移。数据由 storage 的对象面读写。
package store

import (
	"crypto/rand"
	"encoding/hex"
	"encoding/json"
	"errors"
	"fmt"
	"sort"
	"strings"
	"sync"

	corestorage "github.com/quanttide/quanttide-core-toolkit/packages/go/pkg/storage"
	_ "github.com/quanttide/quanttide-core-toolkit/packages/go/pkg/storage/oss"
)

// defaultOSSEndpoint 是未配置 OSS 接入点时的默认值。
const defaultOSSEndpoint = "oss-cn-hangzhou.aliyuncs.com"

// Store 是数据存储的统一接口。
type Store interface {
	// List 列出集合中的所有记录。
	List(collection string) ([]byte, error)

	// Get 获取集合中指定 ID 的记录。
	Get(collection, id string) ([]byte, error)

	// Create 在集合中创建新记录，返回分配的 ID。
	Create(collection string, data []byte) (id string, err error)

	// Update 更新集合中指定 ID 的记录。
	Update(collection, id string, data []byte) error

	// Delete 删除集合中指定 ID 的记录。
	Delete(collection, id string) error

	// Close 释放存储资源。
	Close() error
}

// Config 是存储驱动的配置。
type Config struct {
	// Driver 指定存储驱动: "file" 或 "oss"（"s3" 为别名）。
	Driver string `json:"driver"`

	// Path 是数据存储路径:
	//   - file 驱动: 本地目录路径
	//   - oss 驱动:  桶名
	Path string `json:"path"`

	// Key 是对象的键前缀（oss 驱动）；集合按 {key}/{collection}.json 存对象。
	Key string `json:"key,omitempty"`

	// OSS 连接信息（仅 oss 驱动使用），按组织统一前缀 QTCLOUD_OSS_* 注入。
	Endpoint        string `json:"endpoint,omitempty"`
	AccessKeyID     string `json:"access_key_id,omitempty"`
	AccessKeySecret string `json:"access_key_secret,omitempty"`
}

// snapshotStore 是 Store 的持久化实现：集合读写走 core storage 的对象面。
type snapshotStore struct {
	mu  sync.RWMutex
	st  corestorage.Storage
	key string // oss 对象键前缀，file 驱动恒为空
}

// New 根据配置创建对应的 Store 实现。
// 未知驱动、缺桶名或缺凭证当场报错，不静默降级。
func New(cfg Config) (Store, error) {
	driver := strings.ToLower(strings.TrimSpace(cfg.Driver))
	switch driver {
	case "", "file":
		driver = "file"
	case "oss", "s3":
		driver = "oss"
	default:
		return nil, fmt.Errorf("store: unknown driver: %q", cfg.Driver)
	}

	key := strings.Trim(cfg.Key, "/")
	if driver == "file" {
		// file 驱动按目录落盘，不接受对象键前缀——给了会让存量数据换位置。
		key = ""
	}

	endpoint := strings.TrimPrefix(strings.TrimPrefix(strings.TrimSpace(cfg.Endpoint), "https://"), "http://")
	if driver == "oss" && endpoint == "" {
		endpoint = defaultOSSEndpoint
	}

	st, err := corestorage.New(corestorage.Config{
		Driver:          driver,
		Path:            cfg.Path,
		Endpoint:        endpoint,
		AccessKeyID:     cfg.AccessKeyID,
		AccessKeySecret: cfg.AccessKeySecret,
	})
	if err != nil {
		return nil, err
	}
	return &snapshotStore{st: st, key: key}, nil
}

// objectKey 返回集合对应的对象键。
func (s *snapshotStore) objectKey(collection string) string {
	clean := strings.TrimSuffix(collection, ".json")
	if s.key == "" {
		return clean + ".json"
	}
	return s.key + "/" + clean + ".json"
}

// loadCollection 读一个集合；对象不存在或为空时返回空集合。
// 读失败一律报错，不吞成空。
func (s *snapshotStore) loadCollection(collection string) (map[string]json.RawMessage, error) {
	data, err := s.st.GetObject(s.objectKey(collection))
	if err != nil {
		if errors.Is(err, corestorage.ErrNotFound) {
			return make(map[string]json.RawMessage), nil
		}
		return nil, fmt.Errorf("store: read %s: %w", collection, err)
	}
	if len(data) == 0 {
		return make(map[string]json.RawMessage), nil
	}
	var wrapper struct {
		Records map[string]json.RawMessage `json:"records"`
	}
	if err := json.Unmarshal(data, &wrapper); err != nil {
		return nil, fmt.Errorf("store: parse %s: %w", collection, err)
	}
	if wrapper.Records == nil {
		wrapper.Records = make(map[string]json.RawMessage)
	}
	return wrapper.Records, nil
}

// saveCollection 将记录集写回集合对象。
func (s *snapshotStore) saveCollection(collection string, records map[string]json.RawMessage) error {
	wrapper := struct {
		Records map[string]json.RawMessage `json:"records"`
	}{Records: records}
	data, err := json.MarshalIndent(wrapper, "", "  ")
	if err != nil {
		return fmt.Errorf("store: marshal %s: %w", collection, err)
	}
	if err := s.st.PutObject(s.objectKey(collection), data); err != nil {
		return fmt.Errorf("store: write %s: %w", collection, err)
	}
	return nil
}

// generateID 生成一个随机的 16 字节十六进制 ID。
func generateID() string {
	b := make([]byte, 16)
	rand.Read(b)
	return hex.EncodeToString(b)
}

// List 返回集合中所有记录（按 ID 排序）的 JSON 数组。
func (s *snapshotStore) List(collection string) ([]byte, error) {
	s.mu.RLock()
	defer s.mu.RUnlock()

	records, err := s.loadCollection(collection)
	if err != nil {
		return nil, err
	}

	// 按 ID 排序输出
	ids := make([]string, 0, len(records))
	for id := range records {
		ids = append(ids, id)
	}
	sort.Strings(ids)

	items := make([]json.RawMessage, 0, len(ids))
	for _, id := range ids {
		items = append(items, records[id])
	}

	return json.Marshal(items)
}

// Get 返回集合中指定 ID 的记录；不存在报 ErrNotFound。
func (s *snapshotStore) Get(collection, id string) ([]byte, error) {
	s.mu.RLock()
	defer s.mu.RUnlock()

	records, err := s.loadCollection(collection)
	if err != nil {
		return nil, err
	}
	rec, ok := records[id]
	if !ok {
		return nil, fmt.Errorf("store: %s/%s: %w", collection, id, corestorage.ErrNotFound)
	}
	return rec, nil
}

// Create 在集合中添加新记录。data 应为 JSON 对象。
// 返回自动生成的 ID。
func (s *snapshotStore) Create(collection string, data []byte) (string, error) {
	s.mu.Lock()
	defer s.mu.Unlock()

	records, err := s.loadCollection(collection)
	if err != nil {
		return "", err
	}

	id := generateID()
	records[id] = json.RawMessage(data)

	if err := s.saveCollection(collection, records); err != nil {
		return "", err
	}
	return id, nil
}

// Update 更新集合中指定 ID 的记录。
func (s *snapshotStore) Update(collection, id string, data []byte) error {
	s.mu.Lock()
	defer s.mu.Unlock()

	records, err := s.loadCollection(collection)
	if err != nil {
		return err
	}
	if _, ok := records[id]; !ok {
		return fmt.Errorf("store: %s/%s: %w", collection, id, corestorage.ErrNotFound)
	}

	records[id] = json.RawMessage(data)
	return s.saveCollection(collection, records)
}

// Delete 删除集合中指定 ID 的记录。
func (s *snapshotStore) Delete(collection, id string) error {
	s.mu.Lock()
	defer s.mu.Unlock()

	records, err := s.loadCollection(collection)
	if err != nil {
		return err
	}
	if _, ok := records[id]; !ok {
		return fmt.Errorf("store: %s/%s: %w", collection, id, corestorage.ErrNotFound)
	}

	delete(records, id)
	return s.saveCollection(collection, records)
}

// Close 释放资源。
func (s *snapshotStore) Close() error {
	return s.st.Close()
}
