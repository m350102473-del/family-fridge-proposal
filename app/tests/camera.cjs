// Run against the local prototype. Only a synthetic camera and a mocked model are used.
const assert=require('node:assert/strict');
const {chromium,webkit}=require('playwright-core');
const path=require('node:path');
const useWebKit=process.argv.includes('--webkit');
const file=process.env.CAMERA_FIXTURE;
const args=['--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream'];
if(file)args.push('--use-file-for-fake-video-capture='+path.resolve(file));
(async()=>{
 const browser=useWebKit?await webkit.launch():await chromium.launch({channel:'chrome',args});
 try{
  const p=await browser.newPage({viewport:{width:1330,height:824},reducedMotion:'reduce'});
  p.setDefaultTimeout(8000);
  const errors=[],requests=[];
  p.on('pageerror',e=>errors.push(e.message));
  await p.route('**/api/extract/*',async route=>{
    const req=route.request(),image=req.postDataJSON().image;
    requests.push({mode:req.url().split('/').pop(),image});
    await route.fulfill({json:{items:[{name:'番茄',qty:3,unit:'个',uncertain:false}],date:'',skipped:[]}});
  });
  await p.addInitScript(useWebKit=>{
    const devices=navigator.mediaDevices;
    window.testTracks=[];window.testRequests=[];
    // WebKit uses synthetic canvas frames. Chrome uses its built-in fake camera.
    const acquire=useWebKit?async()=>{
      const canvas=document.createElement('canvas');canvas.width=640;canvas.height=480;
      const stream=canvas.captureStream(24);
      const paint=()=>{if(!stream.active)return;const ctx=canvas.getContext('2d');ctx.fillStyle='#c9eec2';ctx.fillRect(0,0,640,480);requestAnimationFrame(paint)};
      paint();return stream;
    }:devices.getUserMedia.bind(devices);
    const getUserMedia=async opts=>{
      testRequests.push(opts);
      if(window.denyCamera)throw new DOMException('test','NotAllowedError');
      const stream=await acquire(opts);
      testTracks.push(...stream.getTracks());
      if(window.delayCamera)await new Promise(resolve=>window.allowCamera=resolve);
      return stream;
    };
    const enumerateDevices=async()=>useWebKit?[{kind:'videoinput',deviceId:'one',label:'前置摄像头'},{kind:'videoinput',deviceId:'two',label:'外接摄像头'}]:[];
    Object.defineProperty(navigator,'mediaDevices',{value:{getUserMedia,enumerateDevices}});
  },useWebKit);
  const act=a=>p.locator('#screen [data-act="'+a+'"]').first().click();
  const state=v=>p.waitForSelector('#webcam[open][data-state="'+v+'"]');
  const off=async()=>assert.ok(await p.evaluate(()=>testTracks.every(t=>t.readyState==='ended')));
  const snap=async name=>{if(process.env.CAMERA_SHOTS)await p.screenshot({path:path.join(process.env.CAMERA_SHOTS,name+'.png')})};
  await p.goto('http://localhost:4178/');
  await act('photo');assert.equal(await p.evaluate(()=>testRequests.length),0);
  await snap('page');
  await act('capture');await state('live');
  await p.waitForFunction(()=>document.querySelector('#camera-live').readyState>=2);
  if(useWebKit){
    await p.selectOption('#camera-source','two');await state('live');
    assert.equal(await p.evaluate(()=>testRequests.at(-1).video.deviceId.exact),'two');
    assert.equal(await p.evaluate(()=>testTracks[0].readyState),'ended');
  }
  await snap('live');
  assert.equal(requests.length,0);
  await p.click('#camera-primary');await state('review');await off();
  assert.equal(requests.length,0);
  await p.locator('#camera-still').evaluate(el=>el.decode());await snap('review');
  await p.click('#camera-other');await state('live');
  await p.click('#camera-primary');await state('review');await off();
  assert.equal(requests.length,0);
  const preview=await p.locator('#camera-still').evaluate(async el=>{
    const data=await (await fetch(el.src)).blob();
    return new Promise(resolve=>{const reader=new FileReader();reader.onload=()=>resolve(reader.result);reader.readAsDataURL(data)});
  });
  await p.click('#camera-primary');await p.waitForSelector('.confirm-page');
  assert.equal(requests.length,1);assert.equal(requests[0].mode,'food');
  assert.ok(requests[0].image.startsWith('data:image/jpeg;base64,/9j/')&&preview===requests[0].image);
  assert.equal(await p.evaluate(()=>db.items.length),6);
  await act('cancelDraft');await act('quitDraft');await act('photo');
  await p.click('[data-act=photoMode][data-v=receipt]');
  await act('capture');await state('live');await p.keyboard.press('Escape');await off();
  await p.waitForSelector('.photo-page');assert.equal(requests.length,1);
  await act('capture');await state('live');await p.click('#camera-close');await off();
  await p.evaluate(()=>window.denyCamera=true);
  await act('capture');await state('error');await snap('denied');
  assert.ok((await p.locator('#camera-message').textContent()).includes('权限'));await off();
  await p.evaluate(()=>window.denyCamera=false);
  await p.click('#camera-primary');await state('live');
  await p.click('#camera-primary');await state('review');await off();
  await p.click('#camera-primary');await p.waitForSelector('.receipt-overview');
  assert.deepEqual(requests.map(r=>r.mode),['food','receipt']);
  await act('cancelDraft');await act('quitDraft');await act('photo');
  await p.evaluate(()=>window.delayCamera=true);
  await act('capture');await p.waitForFunction(()=>!!window.allowCamera);
  await p.click('#camera-close');await p.evaluate(()=>window.allowCamera());await off();
  await p.evaluate(()=>window.delayCamera=false);
  await act('capture');await state('live');
  await p.evaluate(()=>{Object.defineProperty(document,'hidden',{value:true});document.dispatchEvent(new Event('visibilitychange'))});
  await off();assert.equal(requests.length,2);
  assert.ok(await p.evaluate(()=>testRequests.every(o=>o.audio===false)&&testTracks.every(t=>t.kind==='video')));
  assert.deepEqual(errors,[]);
  console.log(useWebKit?'WebKit':'Chrome','PASS camera preview, release, retake, upload only after approval, receipt, permissions, cancellation and tab hiding');
 }finally{await browser.close()}
})().catch(e=>{console.error(e.message.slice(0,450));process.exitCode=1});
