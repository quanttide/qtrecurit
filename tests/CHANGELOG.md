# Changelog

## [tests/v0.1.0-alpha.1] - 2026-12-16

### 新增

- pytest 集成测试验证 lite - provider - studio 完整过程：数据管道（Lite 载荷 → Provider 种子/API 与 Studio 资产同源、Section 契约校验）与 Provider API 完整流程（候选人生命周期、查询凭证过期、鉴权、跨域）
- `tests/conftest.py`：假身份云与真实 Provider 进程夹具（file store 载入 Lite 种子、随机端口）
- `pytest.ini` 与 `.gitignore`（忽略 `__pycache__`、`.pytest_cache`）

### 移除

- `src/provider/docs/`（`usage.md` 与 `dev-guide/roadmap.md`），清理 `README.md` 悬空引用
