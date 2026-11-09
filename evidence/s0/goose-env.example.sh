# Goose CLI — T001 本地 smoke test 脱敏配置样例（固定假值，非真实凭证）
# 用法：把 <MOCK_PORT>、<ISOLATED_DIR>、<ABSOLUTE_PATH_TO_PROJECT> 替换为实际值后执行。
# 说明：
#   - OPENAI_HOST 不带 /v1 后缀（Goose 自行追加 /v1/chat/completions；带后缀会请求 /v1/v1/... 而 404）。
#   - XDG_* 变量把全部 Goose 配置/会话/日志指向隔离目录，不触碰 ~/.config/goose 等日常配置。
#   - --no-profile 不加载默认扩展；MCP 只用 --with-extension 传入的本地 stdio stub。

export XDG_CONFIG_HOME="<ISOLATED_DIR>/config"
export XDG_DATA_HOME="<ISOLATED_DIR>/data"
export XDG_STATE_HOME="<ISOLATED_DIR>/state"
export GOOSE_PROVIDER="openai"
export GOOSE_MODEL="dualchannel-deterministic-v1"
export OPENAI_API_KEY="<REDACTED>"
export OPENAI_HOST="http://127.0.0.1:<MOCK_PORT>"

goose run --no-session --no-profile \
  --with-extension "dualchannel-mock:node <ABSOLUTE_PATH_TO_PROJECT>/scripts/probe/mcp-stub.mjs --log <ABSOLUTE_PATH_TO_RUN_DIR>/mcp-requests-goose.jsonl" \
  --provider openai --model dualchannel-deterministic-v1 \
  --max-turns 5 \
  --text "Call the MCP tool get_fixture with fixture_id DC-T001, then reply with the exact value field from the tool result."
