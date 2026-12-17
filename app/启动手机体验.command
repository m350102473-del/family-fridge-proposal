#!/bin/zsh
cd "$(dirname "$0")" || exit 1
export PATH="/usr/local/bin:/opt/homebrew/bin:$PATH"
if curl --fail --silent --max-time 2 http://localhost:4178/app.js | grep -q 'freshknows.v11.1'; then
  open 'http://localhost:4178/'
  echo '鲜有数已启动。电脑右上角可扫码体验。'
  exit 0
fi
if ! command -v node >/dev/null; then
  open '鲜有数.html'
  exit 0
fi
echo '手机与电脑请连接同一局域网。保持此窗口打开，结束时按 Control + C。'
(sleep 1 && open 'http://localhost:4178/') &
exec node server.cjs
