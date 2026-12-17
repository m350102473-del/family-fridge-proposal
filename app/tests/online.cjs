// Exercise the deployment-only access gate without real secrets, network calls or model charges.
const http=require('node:http');
const fs=require('node:fs');
const path=require('node:path');
const {createHash}=require('node:crypto');
const assert=require('node:assert/strict');
const {chromium,devices}=require('playwright-core');
const code='AAAAA-BBBBB-CCCCC-DDDDD';
process.env.FRESH_ACCESS_HASH=createHash('sha256').update(code.replaceAll('-','')).digest('hex');
process.env.AIHUBMIX_API_KEY='local-test';
process.env.VERCEL='1';
const handler=require('../api/fridge.js');
const calls=[];
global.fetch=async (url,opts)=>{
 const body=JSON.parse(opts.body);
 calls.push({url,model:body.model});
 return {ok:true,json:async()=>({choices:[{message:{content:JSON.stringify({items:[{name:'番茄',qty:3,unit:'个',uncertain:false}]})}}]})};
};
const server=http.createServer((req,res)=>{
 if(req.url.startsWith('/api/fridge')){
   req.headers.origin='https://'+req.headers.host;
   return handler(req,res);
 }
 const root=path.resolve('public');
 const file=path.resolve(root,'.'+(req.url==='/'?'/index.html':req.url));
 if(!file.startsWith(root+path.sep)||!fs.existsSync(file)){res.writeHead(404);res.end();return}
 res.setHeader('Content-Type',({'.js':'text/javascript','.html':'text/html','.css':'text/css','.jpg':'image/jpeg','.png':'image/png','.webp':'image/webp'})[path.extname(file)]||'application/octet-stream');
 fs.createReadStream(file).pipe(res);
});
(async()=>{
 await new Promise(done=>server.listen(0,'127.0.0.1',done));
 const b=await chromium.launch({channel:'chrome'});
 try{
  const root='http://127.0.0.1:'+server.address().port+'/';
  const p=await b.newPage({...devices['iPhone 13'],reducedMotion:'reduce'});
  p.setDefaultTimeout(6500);
  const act=a=>p.locator('#screen [data-act="'+a+'"]').first().click();
  assert.equal((await p.request.post(root+'api/fridge?task=text',{data:{text:'番茄'}})).status(),403);
  await p.goto(root);await act('photo');
  await p.fill('#access-code',code.replace('A','Z'));await p.click('#access-form button');await p.getByText(/访问码无效/).waitFor();
  assert.equal(calls.length,0);
  await p.fill('#access-code',code);await p.press('#access-code','Enter');await p.waitForSelector('.photo-page');
  assert.equal(calls.length,0);assert.equal(await p.locator('[data-act=capture]').innerText(),'拍一张');
  await act('examplePhoto');await p.waitForSelector('.confirm-page');
  assert.equal(calls.length,1);assert.equal(calls[0].model,'qwen3.8-max');
  assert.equal(await p.evaluate(()=>db.items.length),6);
  await p.reload();await act('voice');await p.fill('#speech','三个番茄');await act('parseSpeech');await p.waitForSelector('.confirm-page');
  await act('cancelDraft');await act('quitDraft');await act('menu');await act('models');await act('lockAccess');await act('photo');await p.waitForSelector('#access-code');
  assert.equal(calls.length,2);console.log('PASS · Online access control, photo, voice transcript, session and logout');
 }finally{await b.close()}
})().catch(e=>{console.error(e.message.slice(0,220));process.exitCode=1}).finally(()=>server.close());
