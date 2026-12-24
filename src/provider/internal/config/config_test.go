package config

import (
	"os"
	"path/filepath"
	"testing"
)

func TestMain(m *testing.M) {
	os.Unsetenv("QTRECURIT_ADDR")
	os.Unsetenv("QTRECURIT_STORE_DRIVER")
	os.Unsetenv("QTRECURIT_STORE_PATH")
	os.Unsetenv("QTRECURIT_STORE_KEY")
	os.Unsetenv("QTCLOUD_OSS_ENDPOINT")
	os.Unsetenv("QTCLOUD_OSS_ACCESS_KEY_ID")
	os.Unsetenv("QTCLOUD_OSS_ACCESS_KEY_SECRET")
	os.Unsetenv("QTRECURIT_LOG_LEVEL")
	os.Unsetenv("QTRECURIT_LOG_FORMAT")
	os.Unsetenv("QTRECURIT_API_BASE_URL")
	os.Unsetenv("QTRECURIT_CORS_ORIGINS")
	os.Exit(m.Run())
}

func TestLoad_EmptyPath(t *testing.T) {
	cfg, err := Load("")
	if err != nil {
		t.Fatalf("Load empty path: %v", err)
	}
	if cfg.Server.Addr != ":8000" {
		t.Errorf("addr: got %q, want %q", cfg.Server.Addr, ":8000")
	}
	if cfg.Store.Driver != "file" {
		t.Errorf("store driver: got %q, want %q", cfg.Store.Driver, "file")
	}
	if cfg.Store.Path != "data" {
		t.Errorf("store path: got %q, want %q", cfg.Store.Path, "data")
	}
	if cfg.Log.Level != "info" {
		t.Errorf("log level: got %q, want %q", cfg.Log.Level, "info")
	}
	if cfg.Log.Format != "text" {
		t.Errorf("log format: got %q, want %q", cfg.Log.Format, "text")
	}
}

func TestLoad_CustomPath(t *testing.T) {
	dir := t.TempDir()
	configContent := `{"server":{"addr":":9000"},"store":{"driver":"file","path":"/tmp/store"},"log":{"level":"debug","format":"json"}}`
	configPath := filepath.Join(dir, "config.json")
	if err := os.WriteFile(configPath, []byte(configContent), 0644); err != nil {
		t.Fatalf("write config: %v", err)
	}

	cfg, err := Load(configPath)
	if err != nil {
		t.Fatalf("Load custom path: %v", err)
	}
	if cfg.Server.Addr != ":9000" {
		t.Errorf("addr: got %q, want %q", cfg.Server.Addr, ":9000")
	}
	if cfg.Store.Path != "/tmp/store" {
		t.Errorf("store path: got %q, want %q", cfg.Store.Path, "/tmp/store")
	}
	if cfg.Log.Level != "debug" {
		t.Errorf("log level: got %q, want %q", cfg.Log.Level, "debug")
	}
	if cfg.Log.Format != "json" {
		t.Errorf("log format: got %q, want %q", cfg.Log.Format, "json")
	}
}

func TestLoad_InvalidPath(t *testing.T) {
	_, err := Load("/nonexistent/config.json")
	if err == nil {
		t.Fatal("expected error for nonexistent path, got nil")
	}
}

func TestLoad_InvalidJSON(t *testing.T) {
	dir := t.TempDir()
	configPath := filepath.Join(dir, "bad.json")
	if err := os.WriteFile(configPath, []byte("{invalid"), 0644); err != nil {
		t.Fatalf("write config: %v", err)
	}
	_, err := Load(configPath)
	if err == nil {
		t.Fatal("expected error for invalid JSON, got nil")
	}
}

func TestLoad_EnvOverrides(t *testing.T) {
	os.Setenv("QTRECURIT_ADDR", ":7000")
	os.Setenv("QTRECURIT_STORE_DRIVER", "oss")
	os.Setenv("QTRECURIT_STORE_PATH", "qtrecurit-provider")
	os.Setenv("QTRECURIT_STORE_KEY", "qtrecurit")
	os.Setenv("QTCLOUD_OSS_ENDPOINT", "oss-cn-shanghai.aliyuncs.com")
	os.Setenv("QTCLOUD_OSS_ACCESS_KEY_ID", "ak-id")
	os.Setenv("QTCLOUD_OSS_ACCESS_KEY_SECRET", "ak-secret")
	os.Setenv("QTRECURIT_LOG_LEVEL", "warn")
	os.Setenv("QTRECURIT_LOG_FORMAT", "json")
	os.Setenv("QTRECURIT_API_BASE_URL", "https://api.example.com")
	os.Setenv("QTRECURIT_CORS_ORIGINS", "https://lite.recurit.quanttide.com, https://studio.recurit.quanttide.com")
	defer func() {
		os.Unsetenv("QTRECURIT_ADDR")
		os.Unsetenv("QTRECURIT_STORE_DRIVER")
		os.Unsetenv("QTRECURIT_STORE_PATH")
		os.Unsetenv("QTRECURIT_STORE_KEY")
		os.Unsetenv("QTCLOUD_OSS_ENDPOINT")
		os.Unsetenv("QTCLOUD_OSS_ACCESS_KEY_ID")
		os.Unsetenv("QTCLOUD_OSS_ACCESS_KEY_SECRET")
		os.Unsetenv("QTRECURIT_LOG_LEVEL")
		os.Unsetenv("QTRECURIT_LOG_FORMAT")
		os.Unsetenv("QTRECURIT_API_BASE_URL")
		os.Unsetenv("QTRECURIT_CORS_ORIGINS")
	}()

	cfg, err := Load("")
	if err != nil {
		t.Fatalf("Load with env overrides: %v", err)
	}
	if cfg.Server.Addr != ":7000" {
		t.Errorf("addr: got %q, want %q", cfg.Server.Addr, ":7000")
	}
	if cfg.Store.Path != "qtrecurit-provider" {
		t.Errorf("store path: got %q, want %q", cfg.Store.Path, "qtrecurit-provider")
	}
	if cfg.Store.Key != "qtrecurit" {
		t.Errorf("store key: got %q, want %q", cfg.Store.Key, "qtrecurit")
	}
	if cfg.Store.Endpoint != "oss-cn-shanghai.aliyuncs.com" {
		t.Errorf("oss endpoint: got %q", cfg.Store.Endpoint)
	}
	if cfg.Store.AccessKeyID != "ak-id" || cfg.Store.AccessKeySecret != "ak-secret" {
		t.Errorf("oss credentials: got %q / %q", cfg.Store.AccessKeyID, cfg.Store.AccessKeySecret)
	}
	if cfg.Log.Level != "warn" {
		t.Errorf("log level: got %q, want %q", cfg.Log.Level, "warn")
	}
	if cfg.Log.Format != "json" {
		t.Errorf("log format: got %q, want %q", cfg.Log.Format, "json")
	}
	if cfg.APIBaseURL != "https://api.example.com" {
		t.Errorf("api base url: got %q, want %q", cfg.APIBaseURL, "https://api.example.com")
	}
	if got := cfg.AuthBase(); got != "https://api.example.com/qtcloud-auth" {
		t.Errorf("auth base: got %q, want %q", got, "https://api.example.com/qtcloud-auth")
	}

	if len(cfg.CORS.Origins) != 2 || cfg.CORS.Origins[0] != "https://lite.recurit.quanttide.com" || cfg.CORS.Origins[1] != "https://studio.recurit.quanttide.com" {
		t.Errorf("cors origins: got %v", cfg.CORS.Origins)
	}
}
