// Build the portable inventory view. API access requires the paired web app.
const fs=require('node:fs'),path=require('node:path');
process.chdir(path.resolve(__dirname,'..'));
const read=f=>fs.readFileSync(f,'utf8');
const base64=f=>fs.readFileSync(f).toString('base64');
const inline=s=>'<script>'+s.replace(/<\/script/gi,'<\\/script')+'\n</script>';
const photos=['sample.jpg','sample-receipt.png',...fs.readdirSync('assets/food').filter(n=>/\.(png|webp)$/.test(n)).map(n=>'food/'+n)];
const pics=Object.fromEntries(photos.map(n=>[n,'data:image/'+n.split('.').pop().replace('jpg','jpeg')+';base64,'+base64('assets/'+n)]));
const notices=['ABOUT.md','food/FLUENT-LICENSE.txt','LUCIDE-LICENSE.txt'].map(f=>read('assets/'+f)).join('\n\n');
const scripts=[
 'window.pics='+JSON.stringify(pics)+';',
 ...['data.js','logic.js','recognition.js','app.js'].map(read)
];
const bundle=read('index.html').replace('<link rel="stylesheet" href="style.css">',()=>'<style>'+read('style.css')+'</style>')
 .replace(/<script src="data.js">[\s\S]*?<script src="app.js"><\/script>/,()=>scripts.map(inline).join('\n'))
 .replace('</body>',()=>'<template id="credits">'+notices.replaceAll('&','&amp;').replaceAll('<','&lt;')+'</template></body>');
fs.writeFileSync('鲜有数.html',bundle);
console.log('鲜有数.html',Math.round(Buffer.byteLength(bundle)/1048576*10)/10,'MiB');
