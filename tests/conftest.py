"""lite - provider - studio 完整过程的 pytest 夹具。

数据管道：Lite 载荷（src/lite/data/assessment/*.ts）是唯一正本，
scripts/sync-provider-data.mjs 生成 Provider 种子，scripts/sync-studio-data.mjs
生成 Studio 资产；Provider 用 file store 读种子并经 /assessments 对外提供。

候选人流程：内部写入经 qtcloud-auth /userinfo 核对 role=admin，
候选人凭查询凭证（Authorization: Bearer）自查询 /me。
"""

from __future__ import annotations

import json
import os
import shutil
import socket
import subprocess
import threading
import time
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

import pytest
import requests

ROOT = Path(__file__).resolve().parent.parent
PROVIDER_DIR = ROOT / "src" / "provider"
SEED_FILE = PROVIDER_DIR / "seed" / "assessments.json"
POSITIONS_SEED_FILE = PROVIDER_DIR / "seed" / "positions.json"
LITE_ASSESSMENT_DIR = ROOT / "src" / "lite" / "data" / "assessment"
STUDIO_ASSESSMENT_DIR = ROOT / "src" / "studio" / "assets" / "assessment"

ADMIN_TOKEN = "admin-token"
USER_TOKEN = "user-token"
LITE_ORIGIN = "http://localhost:5173"
STUDIO_SECTIONS = ["tiers", "brief", "process", "evaluation", "scoring", "teaching"]


class _AuthHandler(BaseHTTPRequestHandler):
    """假身份云：/qtcloud-auth/userinfo 按 Bearer 令牌返回账号。"""

    def do_GET(self) -> None:
        if self.path != "/qtcloud-auth/userinfo":
            self.send_response(404)
            self.end_headers()
            return
        if self.server.fail:
            self.send_response(500)
            self.end_headers()
            return
        auth = self.headers.get("Authorization", "")
        if auth == f"Bearer {ADMIN_TOKEN}":
            payload, status = {"sub": "admin-1", "username": "admin", "role": "admin"}, 200
        elif auth == f"Bearer {USER_TOKEN}":
            payload, status = {"sub": "user-1", "username": "user", "role": ""}, 200
        else:
            payload, status = {"error": "invalid_token"}, 401
        body = json.dumps(payload).encode()
        self.send_response(status)
        self.send_header("Content-Type", "application/json")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def log_message(self, *args) -> None:
        pass


class FakeAuth:
    """假身份云服务；fail=True 时 /userinfo 返回 500，模拟身份云不可用。"""

    def __init__(self) -> None:
        self._server = ThreadingHTTPServer(("127.0.0.1", 0), _AuthHandler)
        self._server.fail = False
        self._thread = threading.Thread(target=self._server.serve_forever, daemon=True)
        self._thread.start()

    @property
    def base_url(self) -> str:
        host, port = self._server.server_address
        return f"http://{host}:{port}"

    @property
    def fail(self) -> bool:
        return self._server.fail

    @fail.setter
    def fail(self, value: bool) -> None:
        self._server.fail = value

    def close(self) -> None:
        self._server.shutdown()
        self._server.server_close()


def _free_port() -> int:
    with socket.socket() as s:
        s.bind(("127.0.0.1", 0))
        return s.getsockname()[1]


def _wait_healthz(base: str, proc: subprocess.Popen, log_path: Path, timeout: float = 15.0) -> None:
    deadline = time.monotonic() + timeout
    while time.monotonic() < deadline:
        if proc.poll() is not None:
            log = log_path.read_text() if log_path.exists() else ""
            pytest.fail(f"provider exited early (code {proc.returncode}):\n{log}")
        try:
            if requests.get(f"{base}/healthz", timeout=1).status_code == 200:
                return
        except requests.ConnectionError:
            pass
        time.sleep(0.1)
    pytest.fail(f"provider did not become healthy within {timeout}s")


@pytest.fixture(scope="session")
def fake_auth():
    auth = FakeAuth()
    yield auth
    auth.close()


@pytest.fixture(scope="session")
def provider_binary(tmp_path_factory) -> Path:
    out = tmp_path_factory.mktemp("provider-bin") / "qtrecurit-provider"
    proc = subprocess.run(
        ["go", "build", "-o", str(out), "./cmd/server"],
        cwd=PROVIDER_DIR,
        capture_output=True,
        text=True,
    )
    if proc.returncode != 0:
        pytest.fail(f"go build failed:\n{proc.stdout}\n{proc.stderr}")
    return out


@pytest.fixture
def provider_factory(provider_binary, fake_auth, tmp_path):
    """返回 start(query_token_ttl) 的工厂：起 Provider 实例（file store 载入 Lite 种子，
    身份云指向假身份云），teardown 统一收尾。"""
    started: list[tuple[subprocess.Popen, object]] = []

    def start(query_token_ttl: str = "2160h") -> str:
        fake_auth.fail = False
        index = len(started)
        store_dir = tmp_path / f"store-{index}"
        store_dir.mkdir()
        shutil.copy(SEED_FILE, store_dir / "assessments.json")
        shutil.copy(POSITIONS_SEED_FILE, store_dir / "positions.json")

        port = _free_port()
        env = os.environ.copy()
        env.update(
            {
                "QTRECURIT_ADDR": f"127.0.0.1:{port}",
                "QTRECURIT_STORE_DRIVER": "file",
                "QTRECURIT_STORE_PATH": str(store_dir),
                "QTRECURIT_API_BASE_URL": fake_auth.base_url,
                "QTRECURIT_CORS_ORIGINS": LITE_ORIGIN,
                "QTRECURIT_QUERY_TOKEN_TTL": query_token_ttl,
            }
        )
        log_path = tmp_path / f"provider-{index}.log"
        log_file = open(log_path, "w")
        proc = subprocess.Popen(
            [str(provider_binary)],
            env=env,
            stdout=log_file,
            stderr=subprocess.STDOUT,
        )
        started.append((proc, log_file))
        base = f"http://127.0.0.1:{port}"
        _wait_healthz(base, proc, log_path)
        return base

    yield start

    for proc, log_file in started:
        proc.terminate()
        try:
            proc.wait(timeout=5)
        except subprocess.TimeoutExpired:
            proc.kill()
            proc.wait()
        log_file.close()


@pytest.fixture
def provider(provider_factory):
    return provider_factory()
