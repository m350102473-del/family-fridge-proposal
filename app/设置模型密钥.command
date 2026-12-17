#!/bin/zsh
set -eu
cd "$(dirname "$0")"
export PATH="/usr/local/bin:/opt/homebrew/bin:$PATH"
umask 077
trap 'stty echo; unset token' EXIT
stty -echo
printf '请输入 AIHubMix 密钥并按回车，输入时不会显示。\n'
IFS= read -r token
stty echo
printf '%s' "$token" | node -e '
const fs=require("node:fs");
const key=fs.readFileSync(0,"utf8").trim();
if(!/^[A-Za-z0-9_.-]{16,256}$/.test(key)) {
 console.error("格式有误，未更改配置。");process.exit(1);
}
const file=".env.local";
const cfg=fs.readFileSync(fs.existsSync(file)?file:".env.example","utf8");
const line="AIHUBMIX_API_KEY="+key;
const updated=/^AIHUBMIX_API_KEY=.*$/m.test(cfg)?cfg.replace(/^AIHUBMIX_API_KEY=.*$/m,line):cfg+"\n"+line+"\n";
const tmp=file+"."+process.pid;
fs.writeFileSync(tmp,updated,{mode:0o600,flag:"wx"});
fs.renameSync(tmp,file);
console.log("共用密钥已保存在本机。更换后下次识别生效，首次配置请重启手机体验服务。");
'
