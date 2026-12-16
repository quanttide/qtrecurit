package config

import (
	"encoding/json"
	"fmt"
	"os"
	"strings"
	"time"

	"github.com/quanttide/qtrecurit-provider/internal/store"
	"github.com/quanttide/quanttide-auth-toolkit/packages/go/pkg/identity"
)

type Config struct {
	Server ServerConfig `json:"server"`
	Store  store.Config `json:"store"`
	Log    LogConfig    `json:"log"`
	CORS   CORSConfig   `json:"cors"`

	// APIBaseURL 是 API 网关基址，派生身份云：<base>/qtcloud-auth。
	// 内部写入端点经 qtcloud-auth /userinfo 核对身份，不另立独立 Token。
	APIBaseURL string `json:"api_base_url"`

	// QueryTokenTTL 是候选人查询凭证有效期，默认 90 天。
	QueryTokenTTL time.Duration `json:"query_token_ttl"`
}

type ServerConfig struct {
	Addr string `json:"addr"`
}

type CORSConfig struct {
	Origins []string `json:"origins"`
}

// AuthBase 是身份云上游基址（网关下的 /qtcloud-auth）。
func (c *Config) AuthBase() string { return identity.AuthBaseURL(c.APIBaseURL) }

type LogConfig struct {
	Level  string `json:"level"`
	Format string `json:"format"`
}

func Load(path string) (*Config, error) {
	cfg := &Config{
		Server: ServerConfig{Addr: ":8000"},
		Store: store.Config{
			Driver: "file",
			Path:   "data",
		},
		Log:           LogConfig{Level: "info", Format: "text"},
		APIBaseURL:    "https://api.quanttide.com",
		QueryTokenTTL: 90 * 24 * time.Hour,
	}

	if path != "" {
		data, err := os.ReadFile(path)
		if err != nil {
			return nil, fmt.Errorf("read config: %w", err)
		}
		if err := json.Unmarshal(data, cfg); err != nil {
			return nil, fmt.Errorf("parse config: %w", err)
		}
	}

	if v := os.Getenv("QTRECURIT_ADDR"); v != "" {
		cfg.Server.Addr = v
	}
	if v := os.Getenv("QTRECURIT_STORE_DRIVER"); v != "" {
		cfg.Store.Driver = v
	}
	if v := os.Getenv("QTRECURIT_STORE_PATH"); v != "" {
		cfg.Store.Path = v
	}
	if v := os.Getenv("QTRECURIT_STORE_KEY"); v != "" {
		cfg.Store.Key = v
	}
	if v := os.Getenv("QTRECURIT_LOG_LEVEL"); v != "" {
		cfg.Log.Level = v
	}
	if v := os.Getenv("QTRECURIT_LOG_FORMAT"); v != "" {
		cfg.Log.Format = v
	}
	if v := os.Getenv("QTRECURIT_API_BASE_URL"); v != "" {
		cfg.APIBaseURL = v
	}
	if v := os.Getenv("QTRECURIT_CORS_ORIGINS"); v != "" {
		cfg.CORS.Origins = splitOrigins(v)
	}
	if v := os.Getenv("QTRECURIT_QUERY_TOKEN_TTL"); v != "" {
		ttl, err := time.ParseDuration(v)
		if err != nil || ttl <= 0 {
			return nil, fmt.Errorf("invalid QTRECURIT_QUERY_TOKEN_TTL: %q", v)
		}
		cfg.QueryTokenTTL = ttl
	}

	return cfg, nil
}

func splitOrigins(v string) []string {
	parts := strings.Split(v, ",")
	origins := make([]string, 0, len(parts))
	for _, p := range parts {
		if p = strings.TrimSpace(p); p != "" {
			origins = append(origins, p)
		}
	}
	return origins
}
