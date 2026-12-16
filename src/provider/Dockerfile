# qtrecurit provider：Go 静态构建 + 非 root 运行（口径见 DevOps 案例集《provider 初始化》）
FROM golang:1.26-alpine AS build
WORKDIR /src
ENV GOPROXY=https://goproxy.cn,direct \
    CGO_ENABLED=0
COPY go.mod go.sum ./
RUN go mod download
COPY . .
# VERSION 由部署 workflow 传镜像 tag（版本-短 commit），发布验收回读 /healthz 比对
ARG VERSION=dev
RUN go build -trimpath -ldflags="-s -w -X github.com/quanttide/qtrecurit-provider/internal/version.Version=${VERSION}" -o /out/qtrecurit-provider ./cmd/server

FROM alpine:3.20
RUN adduser -D -u 10001 app
COPY --from=build /out/qtrecurit-provider /usr/local/bin/qtrecurit-provider
USER app
EXPOSE 8000
ENTRYPOINT ["/usr/local/bin/qtrecurit-provider"]
