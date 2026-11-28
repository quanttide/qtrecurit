#!/bin/bash
# 为 lite.recurit.quanttide.com（lite 求职者端）配置 CDN HTTPS 证书 + DNS CNAME。
#
# 背景：lite.recurit.quanttide.com 是量潮招聘求职者端发布域名，CDN 源站为 OSS 桶 qtrecurit-lite
# （桶与 ACL 见 manifests/terraform/lite.tf；发布流程见 .github/workflows/deploy-lite.yml）。
# 证书为 acme.sh 签发的 SAN 证书 recurit.quanttide.com + *.recurit.quanttide.com（Let's Encrypt），
# 与 studio 共用一张（*.recurit.quanttide.com 覆盖一层子域，lite.recurit 与 studio.recurit 同层）。
# 续期后需重跑本脚本与 configure-studio-cdn.sh 更新两张 CDN 上的证书
# （recurit.quanttide.com 的 site 证书仍用 *.quanttide.com 泛域名证书，见 configure-recurit-cdn.sh）。
#
# 前置：本机已登录 aliyun CLI（AK 模式）；acme.sh 证书目录存在；CDN 域名已 AddCdnDomain。
set -e

DOMAIN='lite.recurit.quanttide.com'
CERT_DIR='/home/iguo/.acme.sh/recurit.quanttide.com_ecc'
CERT_NAME="cert-${DOMAIN}-$(date +%s)"

echo "=== 1. 绑定 HTTPS 证书（CDN）==="
aliyun cdn SetCdnDomainSSLCertificate \
  --DomainName "$DOMAIN" \
  --CertName "$CERT_NAME" \
  --CertType upload \
  --SSLProtocol on \
  --SSLPub "$(cat "$CERT_DIR/fullchain.cer")" \
  --SSLPri "$(cat "$CERT_DIR/recurit.quanttide.com.key")"

echo "=== 2. 添加 DNS CNAME（已存在则跳过）==="
EXISTING=$(aliyun alidns DescribeDomainRecords --DomainName quanttide.com --RRKeyWord lite.recurit --ValueKeyWord "${DOMAIN}.w.kunlunaq.com" 2>/dev/null | python3 -c "
import sys, json
try:
    recs = json.load(sys.stdin).get('DomainRecords', {}).get('Record', [])
    cnames = [r for r in recs if r.get('RR') == 'lite.recurit' and r.get('Type') == 'CNAME']
    print(len(cnames))
except Exception:
    print(0)
")
if [ "$EXISTING" -gt 0 ]; then
  echo "CNAME 记录已存在，跳过"
else
  aliyun alidns AddDomainRecord \
    --DomainName quanttide.com \
    --RR lite.recurit \
    --Type CNAME \
    --Value "${DOMAIN}.w.kunlunaq.com"
fi
