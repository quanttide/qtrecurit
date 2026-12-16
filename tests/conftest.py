"""qtrecurit 端到端测试夹具：Lite → Provider 的真实链路。

- Provider：Go 二进制跑在随机端口，file store 载入种子，CORS 允许 Lite 来源。
- Lite：用真实的 Vite 构建产物（VITE_QTRECURIT_API_BASE_URL 指向本地 Provider），
  由静态服务器托管，真浏览器（Chrome headless）打开页面验证数据来自 Provider。
- 候选人流程：内部写入经 qtcloud-auth /userinfo 核对 role=admin，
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
from functools import partial
from http.server import BaseHTTPRequestHandler, SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import unquote, urlsplit

import pytest
import requests

ROOT = Path(__file__).resolve().parent.parent
PROVIDER_DIR = ROOT / "src" / "provider"
LITE_DIR = ROOT / "src" / "lite"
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

    def start(
        query_token_ttl: str = "2160h",
        cors_origins: str = LITE_ORIGIN,
        positions_extra: dict | None = None,
    ) -> str:
        fake_auth.fail = False
        index = len(started)
        store_dir = tmp_path / f"store-{index}"
        store_dir.mkdir()
        shutil.copy(SEED_FILE, store_dir / "assessments.json")
        shutil.copy(POSITIONS_SEED_FILE, store_dir / "positions.json")
        if positions_extra:
            positions_file = store_dir / "positions.json"
            data = json.loads(positions_file.read_text())
            data["records"].update(positions_extra)
            positions_file.write_text(json.dumps(data, ensure_ascii=False, indent=2))

        port = _free_port()
        env = os.environ.copy()
        env.update(
            {
                "QTRECURIT_ADDR": f"127.0.0.1:{port}",
                "QTRECURIT_STORE_DRIVER": "file",
                "QTRECURIT_STORE_PATH": str(store_dir),
                "QTRECURIT_API_BASE_URL": fake_auth.base_url,
                "QTRECURIT_CORS_ORIGINS": cors_origins,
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


class _LiteStaticHandler(SimpleHTTPRequestHandler):
    """托管 Lite 构建产物；未知路径回落 index.html（BrowserRouter 深链直开）。"""

    def do_GET(self) -> None:
        rel = unquote(urlsplit(self.path).path).lstrip("/")
        candidate = Path(self.directory) / rel if rel else None
        if candidate is None or not candidate.is_file():
            self.path = "/index.html"
        super().do_GET()

    def log_message(self, *args) -> None:
        pass


class _LiteServer:
    def __init__(self, directory: Path, port: int) -> None:
        handler = partial(_LiteStaticHandler, directory=str(directory))
        self._server = ThreadingHTTPServer(("127.0.0.1", port), handler)
        self._thread = threading.Thread(target=self._server.serve_forever, daemon=True)
        self._thread.start()

    def close(self) -> None:
        self._server.shutdown()
        self._server.server_close()


def _build_lite(provider_base_url: str, out_dir: Path) -> None:
    vite = LITE_DIR / "node_modules" / ".bin" / "vite"
    if not vite.exists():
        pytest.fail(f"缺 {vite}，先在 src/lite 跑 npm install")
    env = os.environ.copy()
    env["VITE_QTRECURIT_API_BASE_URL"] = provider_base_url
    proc = subprocess.run(
        [str(vite), "build", "--outDir", str(out_dir), "--emptyOutDir"],
        cwd=LITE_DIR,
        env=env,
        capture_output=True,
        text=True,
    )
    if proc.returncode != 0:
        pytest.fail(f"lite build failed:\n{proc.stdout}\n{proc.stderr}")


@pytest.fixture
def lite_e2e(provider_factory, tmp_path):
    """起真实 Provider + 构建/托管 Lite，返回两端地址。"""
    lite_port = _free_port()
    lite_origin = f"http://127.0.0.1:{lite_port}"
    # 注入一个只存在于本次测试 Provider 的岗位：如果 Lite 误打线上 API，DOM 里不会有它
    canary = {
        "id": "e2e-canary",
        "name": "端到端验证岗位",
        "employer": "qttech",
        "employment": "实习",
        "category": "技术类",
        "duty": "验证 Lite 读取的是本次测试启动的 Provider。",
        "assessment": {},
        "evidence": [],
    }
    provider = provider_factory(
        cors_origins=lite_origin,
        positions_extra={canary["id"]: canary},
    )
    dist = tmp_path / "lite-dist"
    _build_lite(provider, dist)
    server = _LiteServer(dist, lite_port)
    try:
        yield {"provider": provider, "lite_origin": lite_origin, "canary": canary}
    finally:
        server.close()


def render_in_chrome(url: str, tmp_path: Path) -> str:
    """用真实 Chrome headless 打开页面并返回渲染后的 DOM。"""
    chrome = (
        shutil.which("google-chrome")
        or shutil.which("chromium")
        or shutil.which("chromium-browser")
    )
    if chrome is None:
        pytest.skip("本机没有 Chrome/Chromium，跳过 Lite 浏览器端到端测试")
    profile = tmp_path / "chrome-profile"
    proc = subprocess.run(
        [
            chrome,
            "--headless=new",
            "--no-sandbox",
            "--disable-gpu",
            "--disable-dev-shm-usage",
            f"--user-data-dir={profile}",
            "--virtual-time-budget=8000",
            "--dump-dom",
            url,
        ],
        capture_output=True,
        text=True,
        timeout=30,
    )
    if proc.returncode != 0:
        pytest.fail(f"chrome dump-dom failed:\n{proc.stdout}\n{proc.stderr}")
    return proc.stdout
