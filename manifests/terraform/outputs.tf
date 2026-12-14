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
