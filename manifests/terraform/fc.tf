# ============================================================
# provider（qtrecurit 招募/评估数据面）—— 阿里云 FC 3.0 容器部署
#
# 持久化走对象存储驱动：QTRECURIT_STORE_DRIVER=oss、_STORE_PATH=桶名、_STORE_KEY=键前缀。
# 驱动实现在 src/provider/internal/store/ossstore.go：一个集合一个对象，整对象覆盖写。
# 凭证按案例集约定经 QTCLOUD_OSS_* 注入函数环境变量（静态 AK/SK 会明文落 tfstate，
# 注释写明，后续换角色注入）。
# ============================================================

# FC 默认角色：函数执行身份
resource "alicloud_ram_role" "fc" {
  role_name = "${local.app_name_prefix}-fc"
  assume_role_policy_document = jsonencode({
    Statement = [{
      Action    = "sts:AssumeRole"
      Effect    = "Allow"
      Principal = { Service = ["fc.aliyuncs.com"] }
    }]
    Version = "1"
  })
  description = "Function Compute 默认角色（qtrecurit provider）"
}

# provider 运行时数据桶：政策/标准/评估/候选人的正本
resource "alicloud_oss_bucket" "data" {
  bucket = var.oss_data_bucket

  tags = {
    project     = var.project
    environment = var.environment
  }
}

# 桶私有：读写在 FC 内完成，不对外直连
resource "alicloud_oss_bucket_acl" "data" {
  bucket = alicloud_oss_bucket.data.bucket
  acl    = "private"
}

resource "alicloud_fcv3_function" "this" {
  function_name   = local.app_name_prefix
  description     = "qtrecurit 招募与评估数据面（OSS 持久化）"
  runtime         = "custom-container"
  handler         = "index.handler"
  cpu             = 0.5
  memory_size     = var.fc_memory
  disk_size       = 512
  timeout         = var.fc_timeout
  internet_access = true
  role            = alicloud_ram_role.fc.arn

  custom_container_config {
    image = var.image
    port  = 8000
  }

  environment_variables = {
    QTRECURIT_ADDR                = ":8000"
    QTRECURIT_STORE_DRIVER        = "oss"
    QTRECURIT_STORE_PATH          = alicloud_oss_bucket.data.bucket
    QTRECURIT_STORE_KEY           = "qtrecurit"
    QTRECURIT_LOG_FORMAT          = "json"
    QTRECURIT_CORS_ORIGINS        = var.cors_origins
    QTRECURIT_API_BASE_URL        = var.api_base_url
    QTRECURIT_QUERY_TOKEN_TTL     = var.query_token_ttl
    QTCLOUD_OSS_ENDPOINT          = var.oss_endpoint
    QTCLOUD_OSS_ACCESS_KEY_ID     = var.oss_access_key_id
    QTCLOUD_OSS_ACCESS_KEY_SECRET = var.oss_access_key_secret
  }

  tags = {
    project     = var.project
    environment = var.environment
  }
}

# HTTP 触发器：网关接入前的直连入口
resource "alicloud_fcv3_trigger" "http" {
  function_name = alicloud_fcv3_function.this.function_name
  trigger_name  = "http"
  trigger_type  = "http"
  qualifier     = "LATEST"
  trigger_config = jsonencode({
    authType = "anonymous"
    methods  = ["GET", "POST", "PUT", "DELETE", "HEAD", "OPTIONS"]
  })
}
