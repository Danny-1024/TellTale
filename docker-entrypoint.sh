#!/bin/sh
set -eu

# 使用已构建的 Worker 与私有持久卷。凭据只由运行环境注入，不在容器中生成明文密钥文件。
umask 077
exec node apps/worker/operations/service.mjs
