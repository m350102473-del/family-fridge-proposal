// Create the public web root from an explicit list. Server code and .env files
// must never be copied into the site.
const fs=require('node:fs'),path=require('node:path');
process.chdir(path.resolve(__dirname,'..'));
fs.mkdirSync('public/assets/food',{recursive:true});
const html=fs.readFileSync('index.html','utf8').replace('<head>','<head>\n  <meta name="fresh-online" content="1">');
fs.writeFileSync('public/index.html',html);
fs.writeFileSync('public/embed.html',html.replace('<html lang="zh-CN">','<html lang="zh-CN" data-embed>'));
const assets=['app.js','logic.js','recognition.js','data.js','style.css',
  'assets/sample.jpg','assets/sample-receipt.png','assets/ABOUT.md','assets/LUCIDE-LICENSE.txt',
  ...fs.readdirSync('assets/food').filter(f=>/\.(png|webp|txt)$/.test(f)).map(f=>'assets/food/'+f)];
for(const file of assets)fs.copyFileSync(file,'public/'+file);
