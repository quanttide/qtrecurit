package store

import (
	"bytes"
	"encoding/json"
	"fmt"
	"io"
	"os"
	"sort"
	"strings"
	"sync"

	"github.com/aliyun/aliyun-oss-go-sdk/oss"
)

// objectClient 只做两件事：整对象读、整对象写。
// 生产用 ossClient，测试用假实现——不必连真桶就能覆盖「写后读得回」与「读失败要报错」。
type objectClient interface {
	// get 返回对象内容；exists=false 表示对象不存在（按空集合起步）。
	get(key string) (data []byte, exists bool, err error)
	put(key string, data []byte) error
}

// ossStore 是 Store 的对象存储实现：一个集合一个对象（{key}/{collection}.json）。
// 与 fileStore 同构：整份读出、改内存、整对象覆盖写。
type ossStore struct {
	mu      sync.RWMutex
	objects objectClient
	key     string // 对象键前缀，可空
}

// newOSSStore 按组织统一前缀 QTCLOUD_OSS_* 取凭证与接入点。
// 凭证或桶名缺失直接报错，不给空默认、不降级到 file——线上降级是数据静默丢失。
func newOSSStore(bucket, key string) (*ossStore, error) {
	endpoint := strings.TrimPrefix(strings.TrimPrefix(os.Getenv("QTCLOUD_OSS_ENDPOINT"), "https://"), "http://")
	if endpoint == "" {
		endpoint = "oss-cn-hangzhou.aliyuncs.com"
	}
	accessKeyID := os.Getenv("QTCLOUD_OSS_ACCESS_KEY_ID")
	accessKeySecret := os.Getenv("QTCLOUD_OSS_ACCESS_KEY_SECRET")
	if bucket == "" {
		return nil, fmt.Errorf("store: oss 驱动缺桶名（QTRECURIT_STORE_PATH 应为桶名）")
	}
	if accessKeyID == "" || accessKeySecret == "" {
		return nil, fmt.Errorf("store: oss 驱动缺凭证（QTCLOUD_OSS_ACCESS_KEY_ID / QTCLOUD_OSS_ACCESS_KEY_SECRET）")
	}

	client, err := oss.New(endpoint, accessKeyID, accessKeySecret)
	if err != nil {
		return nil, fmt.Errorf("store: oss client: %w", err)
	}
	bucketHandle, err := client.Bucket(bucket)
	if err != nil {
		return nil, fmt.Errorf("store: oss bucket %s: %w", bucket, err)
	}
	return &ossStore{objects: &ossClient{bucket: bucketHandle}, key: strings.Trim(key, "/")}, nil
}

// ossClient 是 objectClient 的真实实现，走阿里云 OSS SDK。
type ossClient struct {
	bucket *oss.Bucket
}

func (c *ossClient) get(key string) ([]byte, bool, error) {
	body, err := c.bucket.GetObject(key)
	if err != nil {
		if svcErr, ok := err.(oss.ServiceError); ok && svcErr.StatusCode == 404 {
			return nil, false, nil
		}
		return nil, false, err
	}
	defer func() { _ = body.Close() }()
	data, err := io.ReadAll(body)
	if err != nil {
		return nil, false, err
	}
	return data, true, nil
}

func (c *ossClient) put(key string, data []byte) error {
	return c.bucket.PutObject(key, bytes.NewReader(data))
}

// objectKey 返回集合对应的对象键。
func (s *ossStore) objectKey(collection string) string {
	clean := strings.TrimSuffix(collection, ".json")
	if s.key == "" {
		return clean + ".json"
	}
	return s.key + "/" + clean + ".json"
}

// loadCollection 读一个集合；对象不存在时返回空集合。
func (s *ossStore) loadCollection(collection string) (map[string]json.RawMessage, error) {
	data, exists, err := s.objects.get(s.objectKey(collection))
	if err != nil {
		return nil, fmt.Errorf("store: read %s: %w", collection, err)
	}
	if !exists {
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

// saveCollection 整对象覆盖写。
func (s *ossStore) saveCollection(collection string, records map[string]json.RawMessage) error {
	wrapper := struct {
		Records map[string]json.RawMessage `json:"records"`
	}{Records: records}
	data, err := json.MarshalIndent(wrapper, "", "  ")
	if err != nil {
		return fmt.Errorf("store: marshal %s: %w", collection, err)
	}
	if err := s.objects.put(s.objectKey(collection), data); err != nil {
		return fmt.Errorf("store: write %s: %w", collection, err)
	}
	return nil
}

func (s *ossStore) List(collection string) ([]byte, error) {
	s.mu.RLock()
	defer s.mu.RUnlock()

	records, err := s.loadCollection(collection)
	if err != nil {
		return nil, err
	}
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

func (s *ossStore) Get(collection, id string) ([]byte, error) {
	s.mu.RLock()
	defer s.mu.RUnlock()

	records, err := s.loadCollection(collection)
	if err != nil {
		return nil, err
	}
	rec, ok := records[id]
	if !ok {
		return nil, fmt.Errorf("store: %s/%s: not found", collection, id)
	}
	return rec, nil
}

func (s *ossStore) Create(collection string, data []byte) (string, error) {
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

func (s *ossStore) Update(collection, id string, data []byte) error {
	s.mu.Lock()
	defer s.mu.Unlock()

	records, err := s.loadCollection(collection)
	if err != nil {
		return err
	}
	if _, ok := records[id]; !ok {
		return fmt.Errorf("store: %s/%s: not found", collection, id)
	}
	records[id] = json.RawMessage(data)
	return s.saveCollection(collection, records)
}

func (s *ossStore) Delete(collection, id string) error {
	s.mu.Lock()
	defer s.mu.Unlock()

	records, err := s.loadCollection(collection)
	if err != nil {
		return err
	}
	if _, ok := records[id]; !ok {
		return fmt.Errorf("store: %s/%s: not found", collection, id)
	}
	delete(records, id)
	return s.saveCollection(collection, records)
}

func (s *ossStore) Close() error { return nil }
