"""Lite → Provider → Studio 数据管道：一份正本（Lite 载荷）两处消费。"""

import json
import subprocess

import requests

from conftest import (
    LITE_ASSESSMENT_DIR,
    ROOT,
    STUDIO_ASSESSMENT_DIR,
    STUDIO_SECTIONS,
)


def _run_sync(script: str) -> subprocess.CompletedProcess:
    return subprocess.run(
        ["node", str(ROOT / "scripts" / script), "--check"],
        cwd=ROOT,
        capture_output=True,
        text=True,
    )


def test_provider_seed_in_sync_with_sources():
    """Provider 种子：考核由 Lite 载荷生成、岗位广告面由 Site 岗位正本生成，--check 必须通过。"""
    proc = _run_sync("sync-provider-data.mjs")
    assert proc.returncode == 0, proc.stderr


def test_studio_assets_in_sync_with_lite():
    """Studio 资产由 Lite 载荷生成，--check 必须通过。"""
    proc = _run_sync("sync-studio-data.mjs")
    assert proc.returncode == 0, proc.stderr


def test_provider_serves_all_lite_sections(provider):
    """Provider /assessments 返回全部 Lite 小节，name 与载荷文件名一致。"""
    lite_names = sorted(p.stem for p in LITE_ASSESSMENT_DIR.glob("*.ts"))
    resp = requests.get(f"{provider}/assessments", timeout=10)
    assert resp.status_code == 200
    sections = resp.json()
    assert sorted(s["name"] for s in sections) == lite_names


def test_provider_section_matches_studio_asset(provider):
    """Provider 返回的小节与 Studio 资产同源：Lite → Provider == Lite → Studio。"""
    for name in STUDIO_SECTIONS:
        resp = requests.get(f"{provider}/assessments/{name}", timeout=10)
        assert resp.status_code == 200, name
        studio_asset = json.loads((STUDIO_ASSESSMENT_DIR / f"{name}.json").read_text())
        assert resp.json() == studio_asset, name


def test_provider_positions_match_site_source(provider):
    """Provider /positions 的广告面字段与 Site 岗位正本一致（含职责）。"""
    import re

    site_source = (ROOT / "src" / "site" / "src" / "data" / "positions.ts").read_text()
    names = set(re.findall(r"name:\s*'([^']+)'", site_source))
    duties = set(re.findall(r"duty:\s*'([^']+)'", site_source))

    resp = requests.get(f"{provider}/positions", timeout=10)
    assert resp.status_code == 200
    positions = resp.json()
    assert len(positions) == len(names)
    assert {p["name"] for p in positions} == names
    assert {p["duty"] for p in positions} == duties


def test_section_contract_shape(provider):
    """Section 契约：name/title/blocks，块类型 p/list/tiers/link 各带所需字段。"""
    resp = requests.get(f"{provider}/assessments", timeout=10)
    assert resp.status_code == 200
    sections = resp.json()
    assert sections, "至少要有一个小节"
    for section in sections:
        assert isinstance(section["name"], str) and section["name"]
        assert isinstance(section["title"], str) and section["title"]
        assert isinstance(section["blocks"], list)
        for block in section["blocks"]:
            kind = block["kind"]
            assert kind in {"p", "list", "tiers", "link"}, kind
            if kind == "p":
                assert isinstance(block["text"], str)
            elif kind == "list":
                assert isinstance(block["ordered"], bool)
                assert isinstance(block["items"], list)
                for item in block["items"]:
                    assert isinstance(item["detail"], str)
                    if "name" in item:
                        assert isinstance(item["name"], str)
                    if "gate" in item:
                        assert isinstance(item["gate"], bool)
            elif kind == "tiers":
                assert isinstance(block["tiers"], list)
                for tier in block["tiers"]:
                    assert isinstance(tier["name"], str)
                    assert isinstance(tier["owner"], str)
                    assert isinstance(tier["description"], str)
            elif kind == "link":
                assert isinstance(block["lead"], str)
                assert isinstance(block["text"], str)
                assert isinstance(block["url"], str)
