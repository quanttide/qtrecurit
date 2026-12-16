"""Provider API 完整流程：候选人生命周期、内部写入鉴权、跨域。"""

import time

import requests

from conftest import ADMIN_TOKEN, LITE_ORIGIN, USER_TOKEN


def admin_headers() -> dict:
    return {"Authorization": f"Bearer {ADMIN_TOKEN}"}


def test_healthz(provider):
    resp = requests.get(f"{provider}/healthz", timeout=10)
    assert resp.status_code == 200
    assert resp.json() == {"status": "ok"}


def test_assessments_public(provider):
    """考评标准透明公开：无需登录即可读。"""
    resp = requests.get(f"{provider}/assessments", timeout=10)
    assert resp.status_code == 200


def test_candidate_full_lifecycle(provider):
    """完整过程：内部写入 → 候选人自查询 → 凭证生命周期 → 删除。"""
    # 1. 内部写入：管理员创建候选人（评估 + 信任记录同构）
    resp = requests.post(
        f"{provider}/candidates",
        headers=admin_headers(),
        json={
            "name": "张三",
            "level": "实训生",
            "track": "T0-A",
            "records": [
                {
                    "type": "问卷分析",
                    "title": "责任心问卷",
                    "description": "结构化问卷分析结果",
                    "date": "2026-08-01",
                    "source": "CLI 采集",
                    "status": "done",
                },
                {
                    "type": "历史行为",
                    "title": "实训项目交付",
                    "description": "按时交付任务",
                    "date": "2026-08-05",
                    "source": "考核沉淀",
                    "status": "done",
                },
            ],
        },
        timeout=10,
    )
    assert resp.status_code == 201
    cand = resp.json()
    cid = cand["id"]
    token = cand["query_token"]
    assert token
    assert cand["query_token_issued_at"]
    assert cand["query_token_expires_at"]

    # 2. 候选人凭查询凭证自查询 /me（不需要 id）
    resp = requests.get(
        f"{provider}/me",
        headers={"Authorization": f"Bearer {token}"},
        timeout=10,
    )
    assert resp.status_code == 200
    me = resp.json()
    assert me["id"] == cid
    assert me["name"] == "张三"
    assert "query_token" not in me  # 不回显凭证

    # 3. 按 id 查询同样可用
    resp = requests.get(
        f"{provider}/candidates/{cid}",
        headers={"Authorization": f"Bearer {token}"},
        timeout=10,
    )
    assert resp.status_code == 200

    # 4. 错误凭证 401
    resp = requests.get(
        f"{provider}/me",
        headers={"Authorization": "Bearer wrong-token"},
        timeout=10,
    )
    assert resp.status_code == 401

    # 5. 重新签发：旧凭证立即失效，新凭证可用
    resp = requests.post(
        f"{provider}/candidates/{cid}/query-token",
        headers=admin_headers(),
        timeout=10,
    )
    assert resp.status_code == 200
    new_token = resp.json()["query_token"]
    assert new_token != token
    resp = requests.get(
        f"{provider}/me",
        headers={"Authorization": f"Bearer {token}"},
        timeout=10,
    )
    assert resp.status_code == 401
    resp = requests.get(
        f"{provider}/me",
        headers={"Authorization": f"Bearer {new_token}"},
        timeout=10,
    )
    assert resp.status_code == 200

    # 6. 普通更新不覆盖查询凭证生命周期
    resp = requests.put(
        f"{provider}/candidates/{cid}",
        headers=admin_headers(),
        json={"name": "张三", "level": "实习生", "track": "T0-A", "records": []},
        timeout=10,
    )
    assert resp.status_code == 200
    resp = requests.get(
        f"{provider}/me",
        headers={"Authorization": f"Bearer {new_token}"},
        timeout=10,
    )
    assert resp.status_code == 200

    # 7. 撤销凭证：立即失效，重复撤销幂等
    resp = requests.delete(
        f"{provider}/candidates/{cid}/query-token",
        headers=admin_headers(),
        timeout=10,
    )
    assert resp.status_code == 204
    resp = requests.get(
        f"{provider}/me",
        headers={"Authorization": f"Bearer {new_token}"},
        timeout=10,
    )
    assert resp.status_code == 401
    assert resp.json()["error"]["code"] == "QUERY_TOKEN_REVOKED"
    resp = requests.delete(
        f"{provider}/candidates/{cid}/query-token",
        headers=admin_headers(),
        timeout=10,
    )
    assert resp.status_code == 204

    # 8. 删除候选人：档案与凭证一起失效
    resp = requests.delete(
        f"{provider}/candidates/{cid}",
        headers=admin_headers(),
        timeout=10,
    )
    assert resp.status_code == 204
    resp = requests.get(
        f"{provider}/candidates/{cid}",
        headers={"Authorization": f"Bearer {new_token}"},
        timeout=10,
    )
    assert resp.status_code == 404


def test_query_token_expired(provider_factory):
    """查询凭证过期：自查询返回 401 QUERY_TOKEN_EXPIRED。"""
    provider = provider_factory(query_token_ttl="1s")
    resp = requests.post(
        f"{provider}/candidates",
        headers=admin_headers(),
        json={"name": "李四"},
        timeout=10,
    )
    assert resp.status_code == 201
    token = resp.json()["query_token"]
    time.sleep(1.2)
    resp = requests.get(
        f"{provider}/me",
        headers={"Authorization": f"Bearer {token}"},
        timeout=10,
    )
    assert resp.status_code == 401
    assert resp.json()["error"]["code"] == "QUERY_TOKEN_EXPIRED"


def test_readonly_empty_lists_and_not_found(provider):
    """政策、筛选标准空集合返回 []；未知小节 404。"""
    assert requests.get(f"{provider}/policies", timeout=10).json() == []
    assert requests.get(f"{provider}/criteria", timeout=10).json() == []
    resp = requests.get(f"{provider}/assessments/no-such-section", timeout=10)
    assert resp.status_code == 404


def test_admin_auth(provider, fake_auth):
    """内部写入端点：无凭据 401、非管理员 403、身份云不可用 502。"""
    resp = requests.get(f"{provider}/candidates", timeout=10)
    assert resp.status_code == 401

    resp = requests.get(
        f"{provider}/candidates",
        headers={"Authorization": f"Bearer {USER_TOKEN}"},
        timeout=10,
    )
    assert resp.status_code == 403

    fake_auth.fail = True
    try:
        resp = requests.get(f"{provider}/candidates", headers=admin_headers(), timeout=10)
        assert resp.status_code == 502
        assert resp.json()["error"]["code"] == "auth_upstream_unavailable"
    finally:
        fake_auth.fail = False


def test_cors_preflight(provider):
    """Lite 浏览器跨域：OPTIONS 预检返回 204 与允许头。"""
    resp = requests.options(
        f"{provider}/me",
        headers={
            "Origin": LITE_ORIGIN,
            "Access-Control-Request-Method": "GET",
            "Access-Control-Request-Headers": "Authorization",
        },
        timeout=10,
    )
    assert resp.status_code == 204
    assert resp.headers.get("Access-Control-Allow-Origin") == LITE_ORIGIN
    assert "Authorization" in resp.headers.get("Access-Control-Allow-Headers", "")


def test_cors_actual_request(provider):
    resp = requests.get(
        f"{provider}/assessments",
        headers={"Origin": LITE_ORIGIN},
        timeout=10,
    )
    assert resp.status_code == 200
    assert resp.headers.get("Access-Control-Allow-Origin") == LITE_ORIGIN


def test_cors_disallowed_origin(provider):
    resp = requests.get(
        f"{provider}/assessments",
        headers={"Origin": "http://evil.example"},
        timeout=10,
    )
    assert resp.status_code == 200
    assert "Access-Control-Allow-Origin" not in resp.headers
