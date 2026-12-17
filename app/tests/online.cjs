// Public website and cross-origin presentation frame, using a mock model and camera.
const http=require('node:http'),fs=require('node:fs'),path=require('node:path');
const assert=require('node:assert/strict');
const {chromium,webkit}=require('playwright-core');
process.env.AIHUBMIX_API_KEY='local-test';
process.env.VERCEL='1';
const handler=require('../api/fridge.js');
const calls=[];
global.fetch=async(url,opts)=>{
 const body=JSON.parse(opts.body);
 calls.push({url,model:body.model});
 return {ok:true,json:async()=>({choices:[{message:{content:JSON.stringify({items:[{name:'番茄',qty:3,unit:'个',uncertain:false}],skipped:[]})}}]})};
};
const server=http.createServer((req,res)=>{
 if(req.url.startsWith('/api/fridge')){
   // The actual deployment terminates HTTPS at Vercel.
   if(req.headers.origin==='http://'+req.headers.host)req.headers.origin='https://'+req.headers.host;
   return handler(req,res);
 }
 const root=path.resolve('public');
 const file=path.resolve(root,'.'+(req.url==='/'?'/index.html':req.url));
 if(!file.startsWith(root+path.sep)||!fs.existsSync(file)){res.writeHead(404);res.end();return}
 res.setHeader('Content-Type',({'.js':'text/javascript','.html':'text/html','.css':'text/css','.jpg':'image/jpeg','.png':'image/png','.webp':'image/webp'})[path.extname(file)]||'application/octet-stream');
 fs.createReadStream(file).pipe(res);
});
const listen=s=>new Promise(done=>s.listen(0,'127.0.0.1',()=>done('http://127.0.0.1:'+s.address().port+'/')));
let report;
(async()=>{
 const root=await listen(server);
 report=http.createServer((req,res)=>{
  res.setHeader('Content-Type','text/html');
  res.end('<iframe title="demo" src="'+root+'embed.html" width="390" height="780" allow="camera; microphone; fullscreen"></iframe>');
 });
 const parent=await listen(report);
 const wk=process.argv.includes('--webkit');
 const b=wk?await webkit.launch():await chromium.launch({channel:'chrome',args:['--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream']});
 try{
  const p=await b.newPage({viewport:{width:1200,height:830},reducedMotion:'reduce'});
  const errors=[];p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(8500);
  const authHeaders=[];
  p.on('request',req=>{if(req.url().includes('api/fridge'))authHeaders.push(req.headers()['x-fresh-session'])});
  const api=root+'api/fridge?task=';
  assert.equal((await p.request.post(api+'text',{headers:{Origin:parent.slice(0,-1)},data:{text:'番茄'}})).status(),403);
  assert.equal((await p.request.post(api+'other',{headers:{Origin:root.slice(0,-1)},data:{text:'test'}})).status(),400);
  await p.goto(root);
  await p.click('#screen [data-act=photo]');await p.waitForSelector('.photo-page');
  assert.equal(calls.length,0);
  await p.goto(parent);
  const frame=p.frameLocator('iframe');
  const act=a=>frame.locator('#screen [data-act="'+a+'"]').first().click();
  await frame.locator('.home-view').waitFor();
  assert.equal(await frame.locator('.studio-bar').isVisible(),false);
  assert.equal(await frame.locator('#access-code').count(),0);
  assert.equal(calls.length,0);
  await act('photo');await frame.locator('[data-act=photoMode][data-v=receipt]').click();
  await act('examplePhoto');await frame.locator('.confirm-page').waitFor();
  assert.equal(await frame.locator('.draft-row').count(),1);
  await act('commit');await frame.locator('#overlay [aria-label="关闭"]').click();
  await act('home');await act('voice');await frame.locator('#speech').fill('三个番茄');
  await act('parseSpeech');await frame.locator('.confirm-page').waitFor();
  await act('cancelDraft');await act('quitDraft');await act('photo');
  if(!wk){
    await act('capture');await frame.locator('#webcam[data-state=live]').waitFor();
    await frame.locator('#camera-primary').click();await frame.locator('#webcam[data-state=review]').waitFor();
    assert.equal(calls.length,2);await frame.locator('#camera-primary').click();
  }else await act('examplePhoto');
  await frame.locator('.confirm-page').waitFor();
  assert.equal(calls.length,3);assert.ok(calls.every(c=>c.model==='qwen3.8-max'));
  assert.deepEqual(authHeaders,[undefined,undefined,undefined]);assert.deepEqual(errors,[]);
  for(let i=0;i<20;i++)await p.request.post(api+'text',{headers:{Origin:root.slice(0,-1)},data:{}});
  assert.equal((await p.request.post(api+'text',{headers:{Origin:root.slice(0,-1)},data:{text:'番茄'}})).status(),429);
  assert.equal(calls.length,3);
  console.log('PASS',wk?'WebKit':'Chrome','public model, cross-origin frame, receipt, commit, voice, photo, no auto calls, burst guard');
 }finally{await b.close()}
})().catch(e=>{console.error(e.stack.slice(0,650));process.exitCode=1}).finally(()=>{server.close();report?.close()});
