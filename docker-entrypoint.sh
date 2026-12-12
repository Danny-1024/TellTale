#!/bin/sh
set -eu

# 运行时才生成本地 workerd 的变量文件，避免密钥进入镜像层、仓库和构建日志。
umask 077
{
  printf 'DEEPSEEK_API_KEY=%s\n' "${DEEPSEEK_API_KEY:-}"
  printf 'OPENAI_API_KEY=%s\n' "${OPENAI_API_KEY:-}"
  printf 'FAMILY_SESSION_SECRET=%s\n' "${FAMILY_SESSION_SECRET:-}"
  # 语音密钥只在运行时写入 workerd，避免进入镜像层、仓库和构建日志。
  printf 'OPENAI_SPEECH_API_KEY=%s\n' "${OPENAI_SPEECH_API_KEY:-}"
  printf 'OPENAI_TTS_VOICE=%s\n' "${OPENAI_TTS_VOICE:-}"
} > /app/.dev.vars

exec pnpm exec wrangler dev \
  --local \
  --var TELLTALE_SECURE_COOKIES:1 \
  --var TELLTALE_LOCAL_ILLUSTRATIONS:1 \
  --ip 0.0.0.0 \
  --port "${PORT:-8787}" \
  --config /app/wrangler.jsonc \
  --persist-to /app/.wrangler/state
