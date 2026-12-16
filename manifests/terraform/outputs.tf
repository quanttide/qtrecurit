output "studio_bucket" {
  description = "studio 客户端发布分发桶（部署产物见 .github/workflows/deploy-studio.yml）"
  value       = alicloud_oss_bucket.studio.bucket
}

output "lite_bucket" {
  description = "lite 客户端发布分发桶（部署产物见 .github/workflows/deploy-lite.yml）"
  value       = alicloud_oss_bucket.lite.bucket
}

output "fc_function_name" {
  description = "provider 的函数名"
  value       = alicloud_fcv3_function.this.function_name
}

output "fc_http_url" {
  description = "provider 的 FC HTTP 触发器公网地址（网关接入前的直连入口）"
  value       = try(alicloud_fcv3_trigger.http.http_trigger[0].url_internet, "尚未创建")
}

output "provider_data_bucket" {
  description = "provider 运行时数据桶（policies/criteria/assessments 等对象所在）"
  value       = alicloud_oss_bucket.data.bucket
}

# API 网关（传统网关组 qtcloud，路由由 quanttide-platform/scripts/api-gateway/deploy.sh 管理；此处仅留审计记录）
output "apigateway_domain" {
  description = "API 网关自定义域名 + 产品路由前缀"
  value       = "https://api.quanttide.com/qtrecurit"
}

output "apigateway_apis" {
  description = "已接入网关的 API 清单（API 名 → 请求方法 + 请求路由 → 回源路径）"
  value = [
    "qtrecurit-healthz → GET /qtrecurit/healthz → /healthz",
    "qtrecurit-policies → GET /qtrecurit/policies → /policies",
    "qtrecurit-policy → GET /qtrecurit/policies/{id} → /policies/{id}",
    "qtrecurit-criteria → GET /qtrecurit/criteria → /criteria",
    "qtrecurit-criterion → GET /qtrecurit/criteria/{id} → /criteria/{id}",
    "qtrecurit-assessments → GET /qtrecurit/assessments → /assessments",
    "qtrecurit-assessment → GET /qtrecurit/assessments/{id} → /assessments/{id}",
    "qtrecurit-positions → GET /qtrecurit/positions → /positions",
    "qtrecurit-position → GET /qtrecurit/positions/{id} → /positions/{id}",
    "qtrecurit-candidates → GET /qtrecurit/candidates → /candidates",
    "qtrecurit-candidates-post → POST /qtrecurit/candidates → /candidates",
    "qtrecurit-candidate → GET /qtrecurit/candidates/{id} → /candidates/{id}",
    "qtrecurit-candidate-put → PUT /qtrecurit/candidates/{id} → /candidates/{id}",
    "qtrecurit-candidate-delete → DELETE /qtrecurit/candidates/{id} → /candidates/{id}",
    "qtrecurit-candidate-query-token → POST /qtrecurit/candidates/{id}/query-token → /candidates/{id}/query-token",
    "qtrecurit-candidate-query-token-revoke → DELETE /qtrecurit/candidates/{id}/query-token → /candidates/{id}/query-token",
    "qtrecurit-me → GET /qtrecurit/me → /me",
    "qtrecurit-me-position-put → PUT /qtrecurit/me/position → /me/position",
    "qtrecurit-me-records-post → POST /qtrecurit/me/records → /me/records",
  ]
}
