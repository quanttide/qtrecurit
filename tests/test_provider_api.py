"""Provider API 完整流程：候选人生命周期、内部写入鉴权、跨域。"""

import time

import requests

from conftest import ADMIN_TOKEN, LITE_ORIGIN, USER_TOKEN


def admin_headers() -> dict:
    return {"Authorization": f"Bearer {ADMIN_TOKEN}"}


def test_healthz(provider):
    resp = requests.get(f"{provider}/healthz", timeout=10)
    assert resp.status_code == 200
    body = resp.json()
    assert body["status"] == "ok"
    # version 与镜像 tag 同源（本地构建默认 dev 之外的占位），发布验收据此确认新版本生效
    assert isinstance(body.get("version"), str) and body["version"]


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


def test_candidates_filter_by_position(provider):
    """列表按目标岗位过滤：命中、无命中空数组（过滤是查询不是匹配）。"""
    for name, position in (("甲", "data-engineer"), ("乙", "architect")):
        resp = requests.post(
            f"{provider}/candidates",
            headers=admin_headers(),
            json={"name": name, "position": position},
            timeout=10,
        )
        assert resp.status_code == 201

    resp = requests.get(
        f"{provider}/candidates?position=data-engineer",
        headers=admin_headers(),
        timeout=10,
    )
    assert resp.status_code == 200
    assert [c["name"] for c in resp.json()] == ["甲"]

    resp = requests.get(
        f"{provider}/candidates?position=no-such",
        headers=admin_headers(),
        timeout=10,
    )
    assert resp.status_code == 200
    assert resp.json() == []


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


def test_positions_contract(provider):
    """岗位只读：列表 + 详情 + 404；证据要求与考核映射的契约形状。"""
    resp = requests.get(f"{provider}/positions", timeout=10)
    assert resp.status_code == 200
    positions = resp.json()
    assert positions, "种子应至少有一个岗位"
    for p in positions:
        assert p["id"] and p["name"] and p["employer"]
        assert p["duty"], f"岗位 {p['id']} 缺广告面职责"
        assert isinstance(p["assessment"], dict)
        assert isinstance(p["evidence"], list)

    first = positions[0]
    detail = requests.get(f"{provider}/positions/{first['id']}", timeout=10)
    assert detail.status_code == 200
    assert detail.json() == first

    resp = requests.get(f"{provider}/positions/no-such-position", timeout=10)
    assert resp.status_code == 404


def test_candidate_self_service_position(provider):
    """候选人凭查询凭证设置/清空目标岗位；未知岗位 404，响应不回显凭证。"""
    resp = requests.post(
        f"{provider}/candidates",
        headers=admin_headers(),
        json={"name": "自选岗位"},
        timeout=10,
    )
    assert resp.status_code == 201
    token = resp.json()["query_token"]
    auth = {"Authorization": f"Bearer {token}"}

    resp = requests.put(f"{provider}/me/position", json={"position": "data-engineer"}, timeout=10)
    assert resp.status_code == 401

    resp = requests.put(
        f"{provider}/me/position", headers=auth, json={"position": "no-such"}, timeout=10
    )
    assert resp.status_code == 404

    resp = requests.put(
        f"{provider}/me/position", headers=auth, json={"position": "data-engineer"}, timeout=10
    )
    assert resp.status_code == 200
    body = resp.json()
    assert body["position"] == "data-engineer"
    assert "query_token" not in body
    assert requests.get(f"{provider}/me", headers=auth, timeout=10).json()["position"] == "data-engineer"

    resp = requests.put(f"{provider}/me/position", headers=auth, json={"position": ""}, timeout=10)
    assert resp.status_code == 200
    assert "position" not in resp.json()


def test_candidate_submit_record(provider):
    """候选人凭查询凭证提交证据记录：source/status 由服务端固定，记录持久化。"""
    resp = requests.post(
        f"{provider}/candidates",
        headers=admin_headers(),
        json={"name": "提交证据"},
        timeout=10,
    )
    assert resp.status_code == 201
    token = resp.json()["query_token"]
    auth = {"Authorization": f"Bearer {token}"}

    resp = requests.post(
        f"{provider}/me/records", headers=auth, json={"title": "交付"}, timeout=10
    )
    assert resp.status_code == 400

    resp = requests.post(
        f"{provider}/me/records",
        headers=auth,
        json={"type": "历史行为", "title": "实训项目交付", "description": "按时交付"},
        timeout=10,
    )
    assert resp.status_code == 201
    body = resp.json()
    assert "query_token" not in body
    assert len(body["records"]) == 1
    record = body["records"][0]
    assert record["type"] == "历史行为"
    assert record["title"] == "实训项目交付"
    assert record["source"] == "候选人提交"
    assert record["status"] == "submitted"
    assert record["date"]

    me = requests.get(f"{provider}/me", headers=auth, timeout=10).json()
    assert len(me["records"]) == 1


def test_candidate_position_roundtrip(provider):
    """候选人目标岗位：创建携带 position，/me 可见；整条替换可清空。"""
    resp = requests.post(
        f"{provider}/candidates",
        headers=admin_headers(),
        json={"name": "王五", "position": "data-engineer"},
        timeout=10,
    )
    assert resp.status_code == 201
    cand = resp.json()
    assert cand["position"] == "data-engineer"

    me = requests.get(
        f"{provider}/me",
        headers={"Authorization": f"Bearer {cand['query_token']}"},
        timeout=10,
    ).json()
    assert me["position"] == "data-engineer"

    resp = requests.put(
        f"{provider}/candidates/{cand['id']}",
        headers=admin_headers(),
        json={"name": "王五"},
        timeout=10,
    )
    assert resp.status_code == 200
    assert "position" not in resp.json()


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
