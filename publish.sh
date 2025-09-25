#!/usr/bin/env bash
set -euo pipefail

MODE=${1:-https}
USER="Wang-0501"
REPO="minesweeper"

REMOTE_HTTPS="https://github.com/${USER}/${REPO}.git"
REMOTE_SSH="git@github.com:${USER}/${REPO}.git"

if [ ! -d .git ]; then
  echo "[init] 初始化 git 仓库"
  git init
fi

echo "[add] 暂存所有变更"
git add .

if ! git diff --cached --quiet; then
  echo "[commit] 提交变更"
  git commit -m "Minesweeper web app"
else
  echo "[commit] 无变更需要提交"
fi

echo "[branch] 切到 main"
git branch -M main || true

if ! git remote | grep -q '^origin$'; then
  echo "[remote] 绑定 origin (${MODE})"
  if [ "$MODE" = "ssh" ]; then
    git remote add origin "$REMOTE_SSH"
  else
    git remote add origin "$REMOTE_HTTPS"
  fi
else
  echo "[remote] 已存在 origin"
fi

echo "[push] 推送到 origin main"
git push -u origin main

echo "[pages] 访问地址: https://${USER}.github.io/${REPO}/"

