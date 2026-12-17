const {pathToFileURL}=require('node:url'),path=require('node:path');
const {chromium,webkit}=require('playwright-core'),assert=require('node:assert/strict');
const base='http://localhost:4178/',lan='http://'+require('node:os').hostname()+':4178/';
const food=[['菠菜',1,'把'],['番茄',3,'个'],['胡萝卜',2,'根']];
const bill=[['番茄',3,'个'],['鲜牛奶',1,'瓶'],['菠菜',1,'把'],['鸡蛋',6,'个']];
const items=rows=>rows.map(([name,qty,unit])=>({name,qty,unit,uncertain:false}));
(async()=>{
 const browser=process.argv.includes('--webkit')?await webkit.launch():await chromium.launch({channel:'chrome'});
 try{
  const auth=await browser.newPage();
  await auth.goto(base);
  const token=await auth.evaluate(()=>window.freshAuth);
  assert.ok(token&&token.length===48,'Start the test server with AIHUBMIX_API_KEY=test if no key is configured');
  assert.equal((await fetch(base+'.env.local')).status,404);
  assert.equal((await fetch(base+'models.cjs')).status,404);
  assert.ok(!(await(await fetch(lan)).text()).includes(token));
  assert.equal((await fetch(base+'api/extract/food',{method:'POST'})).status,403);
  // An absolute-form URL may arrive from a LAN proxy. Only accept this host.
  const probe=target=>new Promise((resolve,reject)=>{
    const req=require('node:http').request(base,{path:target,method:'POST',
      headers:{'X-Fresh-Session':token,'Origin':base.slice(0,-1),'Content-Type':'application/json'}
    },res=>{res.resume();resolve(res.statusCode)});
    req.on('error',reject);req.end('{}');
  });
  assert.equal(await probe(base+'api/ready'),204);
  assert.equal(await probe(base+'api/extract/food'),400); // Empty input must never reach the provider.
  assert.equal(await probe('http://other.invalid/api/ready'),400);
  await Promise.all([[base,1360,860],[lan,375,812],[pathToFileURL(path.resolve('鲜有数.html')).href,390,844]].map(async([site,w,h])=>{
    const p=await browser.newPage({isMobile:w<600,viewport:{width:w,height:h},reducedMotion:'reduce'});
    if(site.startsWith('file:'))await p.route(/^https?:/,r=>r.abort());
    p.setDefaultTimeout(5500);
    const errors=[],requests=[];
    p.on('pageerror',e=>errors.push(e.message));
    let failNext=false;
    // Mock all billable calls, including examples. Keep the actual application and server for everything else.
    await p.route('**/api/extract/*',async route=>{
      const req=route.request(),task=req.url().split('/').pop(),payload=req.postDataJSON();
      requests.push(task);
      assert.ok(req.headers()['x-fresh-session']===token);
      if(task==='food'||task==='receipt')assert.ok(payload.image.startsWith('data:image/jpeg;base64,'));
      else assert.ok(payload.text);
      if(failNext){failNext=false;return route.fulfill({status:502,json:{error:'模型响应超时'}})}
      const isBill=task==='receipt'||task==='billText';
      const rows=isBill?items(bill):task==='food'?items(food):[{...items([['黄瓜',2,'根']])[0],daysAgo:1,zone:'冷藏'}];
      return route.fulfill({json:{date:isBill?'2026-12-04':'',skipped:isBill?['购物袋']:[],items:rows}});
    });
    const act=(a,v='')=>p.locator('#screen [data-act="'+a+'"]'+(v?'[data-v="'+v+'"]':'')).first().click();
    await p.goto(site);
    if(w>600){
      await p.click('#tools [data-act=qr]');assert.ok(await p.locator('.qr img').evaluate(e=>e.naturalWidth>0));await p.click('#overlay button[aria-label="关闭"]');
    }else{
      await act('photo');await p.waitForSelector('.connection');assert.equal(requests.length,0);
      await p.click('#overlay button[aria-label="关闭"]');
      if(w===390){
        await act('add');await act('manual');await p.fill('#editName','番茄');await act('editorSave');await act('commit');
        assert.equal(await p.evaluate(()=>db.items.length),7);assert.equal(errors.length,0);
        console.log(w,'manual inventory works offline without any recognition');return;
      }
      await p.goto(lan+'?test=pair#pair='+token);
      assert.ok(await p.evaluate(()=>!location.hash&&Recognition.connected));
    }
    await act('photo');assert.equal(await p.locator('[data-act=toggleModel]').count(),0);
    let probes=0;
    if(site===lan){
      // Simulate resuming Safari after capture with a stale connection and low canvas memory.
      await p.route('**/api/ready',async r=>++probes===1?r.abort():r.continue());
      await p.evaluate(()=>{
        const get=HTMLCanvasElement.prototype.getContext;
        HTMLCanvasElement.prototype.getContext=function(...args){
          HTMLCanvasElement.prototype.getContext=get;
          return null;
        };
        HTMLCanvasElement.prototype.toDataURL=()=>{throw new Error('Sync conversion unavailable')};
        Object.defineProperty(AbortSignal.prototype,'throwIfAborted',{value:undefined});
      });
    }
    await p.setInputFiles(site===lan?'#take':'#upload',path.resolve('assets/sample.jpg'));await p.waitForSelector('.confirm-page');
    if(site===lan)assert.equal(probes,2);
    assert.deepEqual(requests,['food']);
    assert.equal(await p.locator('.draft-row').count(),3);
    await act('commit');await p.click('#overlay button[aria-label="关闭"]');
    await act('date');await p.click('#overlay [data-act=offset][data-v="2"]');await act('applyDate');
    assert.deepEqual(await p.locator('#cards .batch').evaluateAll(nodes=>nodes.map(n=>n.classList[1])),['red','yellow','green']);
    await act('home');await p.reload();await act('list');assert.equal(await p.locator('.batch').count(),9);
    await p.evaluate(()=>Promise.all(Array.from(document.images,i=>i.decode())));
    await act('home');await act('photo');await act('photoMode','receipt');failNext=true;
    await act('examplePhoto');await p.waitForSelector('[data-act=retryPhoto]');
    assert.equal(await p.evaluate(()=>db.items.length),9);
    await act('retryPhoto');await p.waitForSelector('.confirm-page');
    assert.deepEqual(await p.evaluate(()=>draft.map(r=>[r.name,r.qty,r.unit,r.checked])),[['番茄',3,'个',true],['牛奶',1,'瓶',true],['菠菜',1,'把',true],['鸡蛋',6,'个',true]]);
    assert.ok(await p.evaluate(()=>bill.date==='2026-12-04'&&bill.skipped.includes('购物袋')&&draft.every(r=>!r.expiry&&r.placed===today())&&db.items.length===9));
    await act('commit');await act('home');await act('photo');await act('photoMode','receipt');
    await act('examplePhoto');await p.waitForSelector('.confirm-page');
    assert.equal(await p.locator('.tick.yes').count(),0);
    assert.equal(await p.locator('[data-act=commit]').isDisabled(),true);
    await act('pasteReceipt');await p.fill('#bill-text','番茄3个 牛奶1瓶 菠菜1把 鸡蛋6个');await act('readText');
    await p.waitForSelector('#bill-text',{state:'hidden'});
    assert.equal(await p.evaluate(()=>bill.method),'小票文字 · 千问');
    await act('cancelDraft');await act('quitDraft');await act('voice');await p.fill('#speech','昨天放进两根黄瓜');
    failNext=true;await act('parseSpeech');await p.waitForSelector('#speech:read-write');
    assert.equal(await p.inputValue('#speech'),'昨天放进两根黄瓜');
    await act('parseSpeech');await p.waitForSelector('.confirm-page');
    assert.ok(await p.evaluate(()=>draft.length===1&&draft[0].name==='黄瓜'&&draft[0].placed===F.plus(today(),-1)&&db.items.length===13));
    assert.deepEqual(requests,['food','receipt','receipt','receipt','billText','text','text']);
    assert.deepEqual(errors,[]);
    console.log(w,'pairing, direct model calls, retry, duplicate check, dates and persistence passed');
  }));
 }finally{await browser.close()}
})().catch(e=>{console.error(e.message.replace(/[a-f0-9]{48}/g,'[redacted]'));process.exitCode=1});
