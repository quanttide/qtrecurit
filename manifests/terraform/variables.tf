variable "region" {
  description = "阿里云地域"
  type        = string
  default     = "cn-hangzhou"
}

variable "project" {
  description = "项目名（资源命名前缀）"
  type        = string
  default     = "qtrecurit"
}

variable "environment" {
  description = "环境：dev / prod"
  type        = string
  default     = "prod"
}

variable "image" {
  description = "provider 的 FC 容器镜像（ACR 地址）。由 CI 注入，实例地址属敏感信息不写默认值"
  type        = string
}

variable "fc_memory" {
  description = "函数内存（MB）"
  type        = number
  default     = 512
}

variable "fc_timeout" {
  description = "函数超时（秒）"
  type        = number
  default     = 60
}

variable "oss_data_bucket" {
  description = "provider 运行时数据桶（私有；policies/criteria/assessments 等对象落在这里）"
  type        = string
  default     = "qtrecurit-provider"
}

variable "oss_endpoint" {
  description = "provider 运行时 OSS 接入点（FC 环境变量 QTCLOUD_OSS_ENDPOINT）"
  type        = string
  default     = "oss-cn-hangzhou.aliyuncs.com"
}

variable "oss_access_key_id" {
  description = "provider 访问数据桶的 AccessKey ID（注入 FC 环境变量 QTCLOUD_OSS_ACCESS_KEY_ID；会明文落 tfstate，后续换角色注入）"
  type        = string
  sensitive   = true
}

variable "oss_access_key_secret" {
  description = "provider 访问数据桶的 AccessKey Secret（注入 FC 环境变量 QTCLOUD_OSS_ACCESS_KEY_SECRET；会明文落 tfstate）"
  type        = string
  sensitive   = true
}

variable "cors_origins" {
  description = "允许跨域读取 Provider 的浏览器来源（逗号分隔，注入 FC 环境变量 QTRECURIT_CORS_ORIGINS）"
  type        = string
  default     = "https://lite.recurit.quanttide.com"
}

variable "api_base_url" {
  description = "API 网关基址（注入 FC 环境变量 QTRECURIT_API_BASE_URL）；内部写入端点经 <base>/qtcloud-auth 核对身份"
  type        = string
  default     = "https://api.quanttide.com"
}

variable "query_token_ttl" {
  description = "候选人查询凭证有效期（Go duration，注入 FC 环境变量 QTRECURIT_QUERY_TOKEN_TTL）"
  type        = string
  default     = "2160h"
}
