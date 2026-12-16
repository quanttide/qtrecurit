# Changelog

## [tests/v0.1.0-alpha.2] - 2026-12-16

### 新增

- 重写 Lite → Provider 端到端测试：真实 Chrome 打开真实构建的 Lite，页面经浏览器 CORS 从本地 Provider `/positions` 读取并渲染全部岗位与职责；注入仅存在于本次测试 Provider 的岗位金丝雀，确认数据来自被测 Provider 而非线上 API；覆盖深链直开 `/positions` 回落
- `tests/conftest.py` 新增 `lite_e2e`、`build_lite`、静态站与 `render_in_chrome` 夹具；Provider 工厂支持 `cors_origins` 与 `positions_extra` 覆盖

## [tests/v0.1.0-alpha.1] - 2026-12-16

### 新增

- pytest 集成测试验证 lite - provider - studio 完整过程：数据管道（Lite 载荷 → Provider 种子/API 与 Studio 资产同源、Section 契约校验）与 Provider API 完整流程（候选人生命周期、查询凭证过期、鉴权、跨域）
- `tests/conftest.py`：假身份云与真实 Provider 进程夹具（file store 载入 Lite 种子、随机端口）
- `pytest.ini` 与 `.gitignore`（忽略 `__pycache__`、`.pytest_cache`）

### 移除

- `src/provider/docs/`（`usage.md` 与 `dev-guide/roadmap.md`），清理 `README.md` 悬空引用
