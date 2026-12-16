"""端到端：真实浏览器里的 Lite 能通过 CORS 从 Provider 读到岗位数据。

链路：Site 岗位正本 → Provider 种子 → Provider HTTP → 真实构建的 Lite → Chrome 渲染。
不走任何 mock：Lite 构建时注入本地 Provider 地址，页面必须拿到接口数据才能把这些岗位画出来；
测试 Provider 里额外注入了一个仅在本次测试存在的「端到端验证岗位」金丝雀，确认不是打到了线上 API。
"""

import requests

from conftest import render_in_chrome


def test_lite_positions_page_reads_provider_data(lite_e2e, tmp_path):
    provider = lite_e2e["provider"]
    lite_origin = lite_e2e["lite_origin"]
    canary = lite_e2e["canary"]

    # 先从 Provider 拿到期望数据，再让浏览器里的 Lite 按真实路径去取
    resp = requests.get(f"{provider}/positions", timeout=10)
    assert resp.status_code == 200
    positions = resp.json()
    assert len(positions) >= 18
    assert any(p["id"] == canary["id"] for p in positions)

    dom = render_in_chrome(f"{lite_origin}/positions", tmp_path)

    # 页面进入成功态，不是加载中/错误态
    assert "在招岗位" in dom
    assert "正在加载岗位" not in dom
    assert "岗位暂时加载不出来" not in dom

    # 17 个真实岗位 + 金丝雀都从本地 Provider 取到并渲染出来
    assert dom.count('class="positionCard"') == len(positions)
    assert "量潮科技" in dom
    assert "量潮实训基地" in dom
    for position in positions:
        assert position["name"] in dom, position["id"]
        assert position["duty"] in dom, position["id"]
    assert canary["name"] in dom
    assert canary["duty"] in dom

    # 岗位页签在最左，页签顺序是 岗位 / 考核 / 我的
    tab_bar = dom[dom.index('class="tabBar"') :]
    assert tab_bar.index("岗位") < tab_bar.index("考核") < tab_bar.index("我的")


def test_lite_positions_page_survives_direct_deep_link(lite_e2e, tmp_path):
    """深链直开 /positions（静态托管回落到 index.html）同样渲染出完整岗位列表。"""
    resp = requests.get(f"{lite_e2e['provider']}/positions", timeout=10)
    assert resp.status_code == 200
    dom = render_in_chrome(f"{lite_e2e['lite_origin']}/positions", tmp_path)
    assert dom.count('class="positionCard"') == len(resp.json())
    assert "数据工程师" in dom
    assert "负责客户关系维护与需求挖掘" in dom
    assert lite_e2e["canary"]["name"] in dom
