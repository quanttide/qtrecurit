# lite 客户端发布分发桶（IaC）
#
# 桶 qtrecurit-lite：命名对齐站点规范 {repo}-{type}（如 qtclass-lite / qtrecurit-site）。
# 产物：React 求职者端（src/lite/dist/，Vite 构建）。
# 静态网站托管：Web 版作为默认首页，子路由回落 index.html（支撑 SPA BrowserRouter）。
# 部署流水线：.github/workflows/deploy-lite.yml（tag 触发 → npm build → ossutil cp → 刷新 CDN）。

resource "alicloud_oss_bucket" "lite" {
  bucket = "qtrecurit-lite"

  # 静态网站托管（Web 版入口 index.html；子路由回落 index.html，支撑 SPA BrowserRouter）
  website {
    index_document = "index.html"
    error_document = "index.html"
  }
}

# 2023 后新桶默认开启"阻止公共访问"，会使 public-read 失效（AccessDenied），
# 需显式关闭（手动部署时曾遇此问题，见 README）
resource "alicloud_oss_bucket_public_access_block" "lite" {
  bucket              = alicloud_oss_bucket.lite.bucket
  block_public_access = false
}

# 公共读：客户端分发下载；如后续接入 CDN 回源鉴权可改回 private
resource "alicloud_oss_bucket_acl" "lite" {
  bucket = alicloud_oss_bucket.lite.bucket
  acl    = "public-read"
}
