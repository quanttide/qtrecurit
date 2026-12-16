package version

// Version 是当前构建的版本号。本地构建默认 dev；发布构建由 Dockerfile
// 经 ldflags 注入镜像 tag（与 /healthz 回读比对同源）。
var Version = "dev"
