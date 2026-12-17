'use strict';
const F=Fresh, $=s=>document.querySelector(s);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const icon=(name,size=22)=>'<svg class="ic" aria-hidden="true" width="'+size+'" height="'+size+'" viewBox="0 0 24 24">'+(icons[name]||icons.Leaf)+'</svg>';
const asset=path=>window.pics?.[path]||'assets/'+path;
const foodFiles={'番茄':'tomatoes.webp','菠菜':'spinach.webp','牛奶':'milk.webp','酸奶':'yogurt.webp','鸡蛋':'eggs.webp','草莓':'berry.webp','柠檬':'lemon.webp','芝士':'cheese.webp','西兰花':'broccoli.webp','卷心菜':'ingredient-cabbage.webp','胡萝卜':'carrot.png','青椒':'bell_pepper.png','黄瓜':'cucumber.png','西葫芦':'cucumber.png','茄子':'eggplant.png','鲜蘑菇':'mushroom.png','香菇':'mushroom.png','土豆':'potato.png','玉米':'ear_of_corn.png','带荚豌豆':'pea_pod.png','豆角':'pea_pod.png','香蕉':'banana.png','苹果':'red_apple.png','洋葱':'onion.png','橙子':'tangerine.png'};
function food(name,size=54){
  const file=foodFiles[name]||(F.ruleMap.has(name)?'leafy_green.png':'');
  return file?'<img class="food" style="--img:'+size+'px" alt="" src="'+asset('food/'+file)+'">':'<span class="food-generic" style="--img:'+size+'px">'+icon('ShoppingBasket',Math.min(size-5,30))+'</span>';
}
const btn=(act,body,cls='',label='',value='',attr='')=>'<button type="button" data-act="'+act+'" class="'+cls+'" '+(label?'aria-label="'+esc(label)+'" ':'')+'data-v="'+esc(value)+'" '+attr+'>'+body+'</button>';
const ib=(act,ico,label,value='',cls='')=>btn(act,icon(ico),'icon-btn '+cls,label,value);
const mainBtn=(act,label,value='',disabled=false)=>btn(act,label,'primary','',value,disabled?'disabled':'');
const secondary=(act,label,v='')=>btn(act,label,'secondary','',v);
const brand=()=>'<div class="brand"><span class="logo">'+icon('Refrigerator',21)+'</span>鲜有数</div>';
const key='freshknows.v11.1';
const initial=()=>({items:F.seeds(F.dateString()),settings:{mode:'off',time:'12:00',daily:false,system:false},asked:false,sent:{},last:''});
let db;
try{db=JSON.parse(localStorage.getItem(key));if(!Array.isArray(db?.items)||!db?.settings)db=initial()}catch{db=initial()}
const save=()=>{try{localStorage.setItem(key,JSON.stringify(db))}catch{toast('浏览器无法保存，当前页面仍可继续体验')}};
let route='home',previous='home',openFridge=false,offset=0,filter='all',zone='全部分区',query='',onlyIds=null;
let modal='',focusId='',draft=[],editor=null,editorIndex=-1,settings=null,previewIds=[],previewReturn='',tempOffset=0;
let typed='',samplePhoto='',voice=null,photoJob=null,photoWaiting=false,undoData=null,flashTimer,homeTimer;
let headerDate=F.dateString(),voiceReturn=false,scheduledView=false;
const today=()=>F.plus(F.dateString(),offset);
const info=item=>F.state(item,today());
const find=id=>db.items.find(x=>x.id===id);
const qty=b=>b.qty==null?'数量未记':esc(b.qty)+' '+esc(b.unit);
const short=F.shortDate;
const status=b=>{const s=info(b);return '<span class="pill '+s.color+'">'+s.label+'</span>'};
const countColors=(items,date=today())=>items.reduce((a,i)=>{a[F.state(i,date).color]++;return a},{red:0,yellow:0,green:0,gray:0});
const headline=(title,left='back',action='')=>'<div class="top">'+(left?ib(left,'ChevronLeft','返回'):'')+'<h1>'+title+'</h1><span class="grow"></span>'+action+'</div>';
const foot=content=>'<div class="foot">'+content+'</div>';
const empty=(title,copy,cta='')=>'<div class="empty">'+icon('ShoppingBasket',38)+'<h2>'+title+'</h2><p>'+copy+'</p>'+cta+'</div>';
function toast(txt,undo=false){
  clearTimeout(flashTimer);
  $('#flash').innerHTML='<div class="toast">'+icon('Check',18)+'<span>'+esc(txt)+'</span>'+(undo?btn('undo','撤销','undo'):'')+'</div>';
  flashTimer=setTimeout(()=>$('#flash').replaceChildren(),undo?6500:3000);
}
function setSize(){
  const mobile=matchMedia('(max-width: 600px)').matches;
  const fit=Math.min((innerHeight-116)/878,(innerWidth-30)/414,1.08);
  document.documentElement.style.setProperty('--scale',mobile?1:Math.max(0.42,fit));
  if(mobile)document.documentElement.style.setProperty('--height',(visualViewport?.height||innerHeight)+'px');
}
function clock(){
  const d=new Date(),time=d.toTimeString().slice(0,5);
  $('#status').innerHTML='<b>'+time+'</b><i></i><span><svg width="19" height="13" viewBox="0 0 19 13" fill="currentColor"><rect y="9" width="3" height="4" rx="1"/><rect x="5" y="6" width="3" height="7" rx="1"/><rect x="10" y="3" width="3" height="10" rx="1"/><rect x="15" width="3" height="13" rx="1"/></svg>'+icon('Wifi',17)+'<em></em></span>';
}
const dateStrip=()=>'<div class="date-strip">'+btn('date',icon('CalendarDays',16)+F.titleDate(today())+icon('ChevronDown',14),'date-btn '+(offset?'on':''),'模拟日期')+
 (offset?'<span class="simtag">模拟 +'+offset+' 天</span>'+btn('real','回今天','text-btn'):btn('date',icon('FastForward',15)+'模拟日期','mini soft'))+'</div>';
function menuBtn(){return ib('menu','Menu','打开菜单')}
function bellBtn(){
  const n=countColors(db.items).red;
  return btn('reminders',icon('Bell',22)+(n?'<sup>'+n+'</sup>':''),'icon-btn bell','查看提醒');
}
function nav(){
  if(!['list','home'].includes(route))return '';
  return '<nav>'+btn('home',icon('Refrigerator')+'首页',route==='home'?'active':'')+btn('add',icon('Plus',29),'add-round','添加食材')+
   btn('list',icon('ClipboardList')+'清单',route==='list'?'active':'')+'</nav>';
}
function home(){
  const counts=countColors(db.items);
  const stats=['red','yellow','green','gray'].filter(c=>c!=='gray'||counts[c]).map(c=>btn('filter','<i></i><b>'+counts[c]+'</b>'+({red:'可能临期',yellow:'请留意',green:'计时中',gray:'待补'})[c],'stat '+c,'查看'+F.labels[c],c)).join('');
  const header='<div class="home-head">'+brand()+'<div class="grow"></div>'+bellBtn()+menuBtn()+'</div>'+dateStrip();
  if(openFridge){
    return '<div class="home-view inside">'+header+'<div class="home-title"><h1>我的冰箱</h1>'+btn('fridge','关上冰箱 '+icon('PanelTopClose',16),'mini soft')+'</div><div class="cabinet">'+['冷藏','冷冻'].map(area=>{
      const data=F.sorted(db.items.filter(i=>i.zone===area),today());
      return '<div class="shelf-title">'+icon(area==='冷藏'?'Thermometer':'Snowflake',17)+area+'<small>'+data.length+' 批</small></div><div class="shelf">'+(data.map(i=>{
        const s=info(i);
        return btn('detail',food(i.name,40)+'<b>'+esc(i.name)+'</b><small>'+qty(i)+'</small><strong>'+s.ageText+'</strong><span>'+s.label+'</span>','shelf-food '+s.color,'查看'+i.name+'，'+s.ageText,i.id);
      }).join('')||btn('add',icon('Plus',19)+'添加'+area+'食材','shelf-empty','',area))+'</div>';
    }).join('')+'</div></div>';
  }
  return '<div class="home-view">'+header+'<div class="home-stage">'+
   btn('fridge','<img class="closed" src="'+asset('food/fridge-closed.webp')+'" alt="贴着蔬果冰箱贴的白色双门冰箱"><img class="opened" src="'+asset('food/fridge-open.webp')+'" alt=""><span class="tap">'+icon('MousePointerClick',15)+'轻点打开冰箱</span>','fridge','打开冰箱')+
   '</div><div class="home-bottom"><div class="home-title"><div><h1>我家的冰箱</h1><p>共 '+db.items.length+' 批食材 · 每批单独计时</p></div>'+btn('fridge','打开看看'+icon('ChevronRight',15),'mini soft open-btn')+'</div>'+
   (db.items.length?'<div class="stats '+(counts.gray?'has-gray':'')+'">'+stats+'</div>':'<p class="empty-line">冰箱空空，先记下今天买的菜吧。</p>')+
   '<div class="shortcuts">'+btn('photo','<span>'+icon('Camera',23)+'</span><div>拍照入库<small>食材或小票</small></div>','shortcut')+btn('voice','<span>'+icon('Mic',23)+'</span><div>语音入库<small>说出买了什么</small></div>','shortcut')+'</div></div></div>';
}
function list(){
  const counts=countColors(db.items);
  return '<div class="list-view">'+headline('食材清单','',bellBtn()+ib('settings','Settings2','提醒设置'))+
    dateStrip()+'<div class="search-row"><label>'+icon('Search',18)+'<input type="search" id="search" placeholder="搜索食材" value="'+esc(query)+'" aria-label="搜索食材"></label>'+
    btn('zone',zone+icon('ChevronDown',15),'mini','选择分区')+'</div>'+
    (onlyIds?'<div class="recent-line">本次入库 · '+db.items.filter(i=>onlyIds.includes(i.id)).length+' 批'+btn('filter','查看全部'+icon('ChevronRight',15),'text-btn','','all')+'</div>':
      '<div class="segments">'+['all','red','yellow','green','gray'].filter(k=>k!=='gray'||counts.gray||filter==='gray').map(k=>btn('filter',(k==='all'?'全部':({green:'计时中',yellow:'留意',red:'临期',gray:'待补'})[k])+' <small>'+(k==='all'?db.items.length:counts[k])+'</small>',k===filter?'selected':'','',k)).join('')+'</div>')+
    '<div id="cards">'+cards()+'</div></div>';
}
function cards(){
  const items=F.sorted(db.items,today()).filter(i=>(!onlyIds||onlyIds.includes(i.id))&&(zone==='全部分区'||zone===i.zone)&&(filter==='all'||filter===info(i).color)&&(!query||i.name.includes(F.canonical(query))));
  if(!items.length)return db.items.length?empty('这里暂时没有食材','换个分区或筛选条件试试。',secondary('filter','显示全部','all')):empty('还没有食材','添加第一批食材，开始计时。',mainBtn('add','添加食材'));
  return items.map(i=>{
    const s=info(i);
    return '<article class="batch '+s.color+'">'+btn('detail',food(i.name)+'<span class="batch-mid"><b>'+esc(i.name)+'</b><small>'+qty(i)+' · '+i.zone+'</small></span><span class="batch-end">'+status(i)+'<span>'+s.ageText+'</span></span>','batch-body',i.name+' '+s.ageText+' '+s.label,i.id)+
     btn('finish',icon('Check',17)+'<small>吃完</small>','quick','吃完这批'+i.name,i.id)+'</article>';
  }).join('')+'<p class="hint center">颜色按时间变化，食用前请自行判断。</p>';
}
const wave=()=>'<div class="wave">'+Array.from({length:19},(_,i)=>'<i style="--n:'+i+';--bar:'+(Math.round(6+22*Math.sin(i*1.75)**2))+'px"></i>').join('')+'</div>';
function modelNote(){
 const label=Recognition.connected?'千问 3.8 Max · 经 AIHubMix 识别':'连接千问 3.8 Max';
 return btn('models',icon('Sparkles',15)+label+icon('Info',14),'model-note','模型与隐私');
}
let onAccess=null,accessJob=null;
function requestAccess(next){
 if(!Recognition.online)return modelPanel();
 onAccess=next;
 sheet('开启智能识别','<div class="connection"><strong>'+icon('Sparkles',18)+' 千问 3.8 Max</strong><p>拍照、读小票和整理语音需要访问码。也可以直接手动添加食材。</p></div>'+
 '<form id="access-form"><label for="access-code">识别访问码</label>'+
 '<input id="access-code" type="password" autocomplete="off" autocorrect="off" spellcheck="false" placeholder="输入 20 位访问码" maxlength="48" required>'+
 '<p class="warn" id="access-error" role="alert"></p>'+
 '<button type="submit" class="primary">验证访问码</button></form>'+
 '<p class="hint">访问码仅在当前标签页的会话中保存。照片和文字将通过 AIHubMix 发送给千问。请先遮挡个人信息。</p>','access');
 $('#access-code').focus({preventScroll:true});
}
async function authorize(){
 if(modal!=='access'||accessJob)return;
 const job=new AbortController();accessJob=job;
 const submit=$('#access-form button'),error=$('#access-error');
 submit.disabled=true;submit.textContent='正在验证…';error.textContent='';
 const timer=setTimeout(()=>job.abort(),12000);
 try{
   await Recognition.unlock($('#access-code').value,job.signal);
   if(job.signal.aborted)return;
   const next=onAccess;
   closeModal();
   if(next)next();else toast('智能识别已开启');
 }catch(e){
   if(error.isConnected)error.textContent=e.hint||'暂时无法验证，请检查网络后重试';
 }finally{
   clearTimeout(timer);
   if(accessJob===job)accessJob=null;
   if(submit.isConnected){submit.disabled=false;submit.textContent='验证访问码'}
 }
}
function modelPanel(){
 const active=Recognition.connected;
 if(Recognition.online&&!active)return requestAccess();
 const file=location.protocol==='file:';
 sheet(active?'模型与隐私':'连接千问',
 '<div class="connection"><strong>'+icon('Sparkles',18)+' qwen3.8-max</strong><p>食材照、小票、语音转写和输入的文字由同一个千问多模态模型整理。</p></div>'+
 (active?'':'<p class="warn">'+Recognition.guidance+'。</p>')+
 '<p class="hint">电脑摄像头拍照后，点「确认识别」才会上传。手机拍照和选取照片后会直接上传。照片、示例、文字和语音转写会发至 AIHubMix，可能产生费用。请遮住小票里的个人信息。</p>'+
 '<p class="hint">语音由浏览器或系统键盘听写。补充清单时只附带待核对的食材名。确认后才写入当前浏览器的库存。</p>'+
 (file?'<p class="hint">在 Mac 上双击「启动手机体验.command」，再打开联网版。手机请扫描电脑页面右上角的二维码。</p><a class="primary" href="http://localhost:4178/">打开联网版</a>':mainBtn('close','知道了'))+
 (Recognition.online?btn('lockAccess','清除本页访问码','text-btn wide') :''),'models');
}
let textJob=null;
async function collectText(input,source='语音'){
 if(textJob||!input.trim())return;
 if(!Recognition.connected)return requestAccess(()=>collectText(input,source));
 const receipt=source==='小票';
 const field=$(receipt?'#bill-text':route==='voice'?'#speech':'#quick-text');
 const sendButton=$(receipt?'[data-act="readText"]':route==='voice'?'[data-act="parseSpeech"]':'#say button[type=submit]');
 const old=sendButton.innerHTML;
 const job=new AbortController();textJob=job;
 field.readOnly=true;
 sendButton.disabled=true;sendButton.innerHTML=route==='add'?'…':'千问正在整理…';
 const extra=[...document.querySelectorAll('[data-act=record],[data-act=sampleVoice],[data-act=exampleText]')];
 extra.forEach(b=>b.disabled=true);
 try{
  const data=await Recognition.extract(receipt?'billText':'text',{text:input,current:voiceReturn?draft.map(i=>i.name):[]},job.signal);
  if(job.signal.aborted)return;
  if(!data.items.length)return toast('没有识别到食材，请补充品名后重试');
  if(receipt)return showReceipt(data,'小票文字 · 千问',input);
  const n=draft.length;
  for(const item of data.items){
    const {name,qty,unit,uncertain,target,daysAgo,zone}=item;
    const existing=voiceReturn&&target!=null&&target<n?draft[target]:null;
    const placed=daysAgo==null?(existing?.placed??today()):daysAgo===-1?'':F.plus(today(),-daysAgo);
    if(existing){
      Object.assign(existing,{name,placed,zone:zone||existing.zone,qty:qty??existing.qty,unit:qty==null?existing.unit:unit,checked:!uncertain,uncertain});
    }else{
      draft.push(F.batch(name,placed,{qty,unit,zone:zone||addArea,checked:!uncertain,uncertain,source:source+' · 千问'}));
    }
  }
  typed=input;voiceReturn=false;go('review');
 }catch(err){
   if(!job.signal.aborted)toast((err.hint||'清单整理失败')+'。文字已保留，可重试');
 }finally{
   if(textJob===job)textJob=null;
   if(field.isConnected){
     field.readOnly=false;sendButton.innerHTML=old;sendButton.disabled=false;
     extra.forEach(b=>b.disabled=false);
   }
 }
}
function addPage(){
 return '<div class="flow add-page">'+headline('顺手记新鲜','back',ib('manual','SquarePen','手动添加'))+
  '<div class="methods">'+[['photo','Camera','拍食材'],['receipt','ReceiptText','拍小票'],['voice','Mic','说一句'],['manual','SquarePen','手动填']].map(([a,i,s])=>btn(a,icon(i,25)+s,'method')).join('')+'</div>'+
  '<div class="add-art"><div class="still">'+food('草莓',97)+food('牛奶',122)+food('西兰花',99)+'</div><h1>今天买了什么？</h1><p>拍张照，或一次说出多样食材。<br>看一眼清单就能一起入库。</p>'+btn('exampleText',icon('Plus',16)+'一把菠菜，三个番茄，两根胡萝卜','bubble')+'</div>'+
  modelNote()+'<form id="say" class="composer">'+ib('photo','Camera','拍照')+'<input id="quick-text" placeholder="输入食材和数量…" autocomplete="off" aria-label="输入食材和数量">'+ib('voice','Mic','语音')+'<button class="icon-btn" type="submit" aria-label="整理清单">'+icon('CircleArrowRight',26)+'</button></form></div>';
}
function voicePage(){
 return '<div class="flow voice-page">'+headline(voiceReturn?'语音补充':'语音入库')+
 '<div class="speaker"><div class="voice-halo">'+btn('record',icon('Mic',36),'mic-main','开始说话')+'</div><h1 id="voice-title">点一下，说出食材</h1><p id="voice-msg">可以说「昨天买了三根黄瓜和一把菠菜」</p>'+wave()+'</div>'+
 modelNote()+'<div class="transcript"><label for="speech">识别文字</label>'+btn('sampleVoice',icon('Play',14)+'试试语音示例','text-btn')+'<textarea id="speech" placeholder="也可以打字，或用键盘上的麦克风听写…" rows="3">'+esc(typed)+'</textarea></div>'+
 '<p class="hint voice-hint">'+((window.SpeechRecognition||window.webkitSpeechRecognition)&&isSecureContext?'点击麦克风后使用浏览器语音识别，可能通过浏览器的在线服务处理。':'当前浏览器无法直接听写，请使用键盘麦克风或体验示例。')+'</p></div>'+
 foot(mainBtn('parseSpeech',voiceReturn?'更新清单':'整理成清单','',!typed.trim()));
}
let photoMode='food',bill=null,photoError='',cameraFrame=null;
function clearPhoto(releaseInputs=true){
 if(samplePhoto.startsWith('blob:'))URL.revokeObjectURL(samplePhoto);
 if(releaseInputs){$('#take').value='';$('#upload').value=''}
 samplePhoto='';bill=null;photoError='';cameraFrame=null;
}
function photoPage(){
 const isBill=photoMode==='receipt';
 const example=asset(isBill?'sample-receipt.png':'sample.jpg');
 const heading=isBill?'商品明细拍清楚':'让食材都露个脸';
 const caption=isBill?'整张小票放平，尽量避开折痕和反光。':'把菜尽量分开放，拍清楚每一种。';
 const helper=isBill?'拍摄前请遮住手机号、会员码和付款信息。':Recognition.desktop?'摄像头拍照可预览和重拍。选取文件后直接识别。':'拍摄或选图后自动识别，确认后才会入库。';
 const buttons='<div class="inline-buttons">'+secondary('capture',icon('Camera',19)+(photoError?'重新拍摄':Recognition.desktop?'打开摄像头':'拍一张'))+secondary('upload',icon('Images',19)+(Recognition.desktop?'选择照片':'从相册选'))+'</div>';
 return '<div class="flow photo-page">'+headline('拍照入库')+
 '<div class="segments photo-mode">'+[['food','Camera','拍食材'],['receipt','ReceiptText','拍小票']].map(([v,i,l])=>
   btn('photoMode',icon(i,18)+l,photoMode===v?'selected':'',l,v,'aria-pressed="'+(v===photoMode)+'" '+(photoWaiting?'disabled':''))).join('')+'</div>'+
 '<div class="photo-intro"><h1>'+heading+'</h1><p>'+caption+'</p></div>'+
 '<div class="photo-zone '+(isBill?'bill-scene ':'')+(photoWaiting?'scanning':'')+'"><img src="'+(samplePhoto||example)+'" alt="'+(isBill?'购物小票':'待识别的食材')+'"><span class="photo-tag">'+(samplePhoto&&samplePhoto!==example?'本次拍摄或上传':isBill?'示例小票':'示例照片')+'</span><div class="viewfinder"><i></i><i></i><i></i><i></i></div><div class="scanner"></div></div>'+
 (photoWaiting?'<div class="progress" role="status">正在准备照片…</div>':
   (photoError?'<p class="warn center" role="alert">'+esc(photoError)+'。尚未入库。</p>':'')+buttons)+
 '<p class="hint center">'+helper+'</p>'+(photoWaiting?'':modelNote())+'</div>'+
 foot((photoWaiting?secondary('cancelPhoto','取消识别'):photoError?mainBtn('retryPhoto',icon('RotateCcw',20)+'重试这张照片'):
 mainBtn('examplePhoto',icon('ScanLine',21)+(isBill?'识别示例小票':'识别示例照片')))+
 (photoWaiting?'':isBill?btn('pasteReceipt',icon('ClipboardPaste',17)+'粘贴小票文字','text-btn wide'):btn('manual','手动添加食材','text-btn wide')));
}
function receiptPreview(){
 return '<div class="receipt-overview"><div class="receipt-main">'+
  (samplePhoto?btn('viewBill','<img src="'+samplePhoto+'" alt="查看小票大图">','ticket-thumb'):'<span class="ticket-logo">'+icon('ReceiptText',26)+'</span>')+
  '<div><b>'+esc(bill.method)+'</b><p>'+(bill.date?'购物日 '+esc(bill.date):'购物日期未识别')+'</p></div><span class="grow"></span>'+
  btn('pasteReceipt',bill.text?'核对原文':'补录文字','text-btn')+'</div>'+
  (bill.skipped.length?'<p>已排除 '+bill.skipped.length+' 项非食材 · '+esc(bill.skipped.slice(0,3).join('、'))+'</p>':'')+
  '<p>购物日只作参考。确认后从放入日计时。</p></div>'+
  (bill.duplicate?'<div class="warn duplicate">'+icon('Info',18)+'这张小票可能已经入库，请核对后手动勾选。</div>':'')+
  (draft.length?'':'<div class="warn duplicate">没有读到食材。可以补充原文、手动添加或重拍。</div>');
}
function receiptText(){
 const update=route==='review';
 sheet(update?'核对小票原文':'粘贴小票文字',
   '<p class="hint">文字将交给千问整理，请先去掉个人信息。每种商品单独一行，保留数量和单位。'+(update?'重新整理会替换当前未保存的清单。':'无需粘贴支付信息。')+'</p>'+
   '<textarea id="bill-text" aria-label="小票文字" maxlength="16000" rows="9" placeholder="番茄 3 个 7.50&#10;菠菜 1 把 4.50&#10;购物袋 1 个 0.50">'+esc(bill?.text||'')+'</textarea>'+
   mainBtn('readText',update?'重新整理清单':'整理成清单'),'receiptText');
}
function showReceipt(data,method,text=''){
 const signature=Recognition.receiptId(data);
 const duplicate=!!data.items.length&&db.items.some(b=>b.receiptId===signature);
 bill={date:data.date||'',skipped:data.skipped||[],text,method,duplicate,signature};
 draft=data.items.map(({name,qty,unit,uncertain})=>F.batch(name,today(),{
   qty,unit,checked:!uncertain&&!duplicate,uncertain,receiptId:signature,
   source:'小票',zone:addArea
 }));
 go('review');
}
function draftPage(){
 const n=draft.filter(i=>i.checked).length, uncertain=draft.filter(i=>!i.checked).length;
 const same=draft.length&&draft.every(d=>d.placed===draft[0].placed);
 const dateText=same?(draft[0].placed===today()?'今天放入':short(draft[0].placed)):'分项日期';
 return '<div class="flow confirm-page">'+headline('确认入库','cancelDraft',ib('supplement','Mic','语音补充'))+
 (bill?receiptPreview():samplePhoto?'<div class="review-photo"><img src="'+samplePhoto+'" alt="录入照片"><div><b>照片识别 · 千问</b><p>请核对品名和数量，点食材可以修改。</p></div></div>':
  typed?'<div class="quote">'+icon('AudioLines',19)+'<p>'+esc(typed)+'</p></div>':'')+
 '<div class="section-caption"><b>'+(draft.length?'共 '+draft.length+' 项':'没有可确认的食材')+'</b>'+(draft.length?btn('batchDate',icon('CalendarDays',16)+dateText+' · '+(draft.every(d=>d.zone===draft[0].zone)?draft[0].zone:'分区')+icon('ChevronDown',15),'text-btn','整批修改日期和分区'):'')+'</div>'+
 (uncertain?'<p class="warn">未选中的 '+uncertain+' 项不会入库，点名称可以修改。</p>':'')+
 '<div class="draft-list">'+draft.map((i,idx)=>'<div class="draft-row">'+btn('toggleRow',icon(i.checked?'CircleCheck':'Circle',23),'tick '+(i.checked?'yes':''),i.checked?'取消勾选'+i.name:'勾选'+i.name,idx)+
 btn('editRow',food(i.name,42)+'<span class="draft-mid"><b>'+esc(i.name||'补填品名')+'</b><small>'+(i.uncertain?'待核对 · ':'')+(i.placed===today()?'今天':short(i.placed))+' · '+i.zone+'</small></span><span class="draft-qty">'+(i.qty==null?'补数量':qty(i))+'</span>'+icon('Pencil',16),'edit-row','修改'+i.name,idx)+'</div>').join('')+'</div>'+
 '<div class="inline-buttons inline-quiet">'+btn('addRow',icon('Plus',17)+'手动补一项','text-btn')+btn('supplement',icon('Mic',17)+'语音补充','text-btn')+'</div>'+
 '<p class="hint center">同名食材按新批次保存，旧批次继续计时。</p></div>'+
 foot(mainBtn('commit','确认入库（'+n+'）','',!n));
}
const modeNames={red:'仅变红时',yellow:'仅变黄时',both:'变黄和变红时',off:'仅在应用内显示'};
function settingsPage(){
 const s=settings,off=s.mode==='off',canDaily=['both','red'].includes(s.mode);
 return '<div class="flow prefs">'+headline('提醒设置','leaveSettings')+
  '<div class="setting-title">'+icon('BellRing',24)+'<div><h2>该留意时，轻轻提醒</h2><p>多批食材合并成一条，每天最多一次。</p></div></div>'+
  '<h3 class="group-title">什么时候提醒</h3><div class="group">'+['yellow','red','both','off'].map((m,idx)=>btn('mode','<i class="setting-dot '+m+'"></i>'+modeNames[m]+'<span class="grow"></span>'+icon(m===s.mode?'CircleCheck':'Circle',22),'option '+(m===s.mode?'chosen':''),'',m,'aria-pressed="'+(m===s.mode)+'"')).join('')+'</div>'+
  '<h3 class="group-title">时间与频率</h3><div class="group">'+
  '<label class="option">'+icon('Clock3',19)+'每日汇总时间<span class="grow"></span><input type="time" id="reminder-time" aria-label="每日汇总时间" value="'+s.time+'" '+(off?'disabled':'')+'></label>'+
  btn('daily','红色期间每天提醒<span class="grow"></span><i class="switch '+(canDaily&&s.daily?'is-on':'')+'"></i>','option','红色期间每天提醒','',(!canDaily?'disabled ':'')+'role="switch" aria-checked="'+(canDaily&&s.daily)+'"')+
  '</div><p class="hint">'+(off?'只在冰箱和清单中查看颜色变化。':'默认每个阶段提醒一次。已吃完或丢弃的批次会自动移出。')+'</p>'+
  (!off?'<div class="group">'+btn('system',icon('Smartphone',19)+'浏览器通知<span class="grow"></span><i class="switch '+(s.system?'is-on':'')+'"></i>','option','浏览器通知','','role="switch" aria-checked="'+!!s.system+'"')+'</div><p class="hint">此原型仅在页面运行时检查提醒。系统通知需要浏览器授权，关闭页面后不会后台推送。</p>':'')+
  '</div>'+foot(btn('preview',icon('Scan',17)+'预览提醒','text-btn wide')+mainBtn('saveSettings','保存设置'));
}
function previewPage(){
 const prefs=settings||db.settings;
 const rows=previewIds.map(find).filter(Boolean);
 const fromSettings=previewReturn==='settings';
 const simulated=fromSettings||scheduledView;
 return '<div class="lock"><div class="lock-top"><div class="lock-date">'+F.titleDate(today())+'</div><div class="big-time">'+prefs.time+'</div></div><div class="notice"><div class="notice-title"><span class="logo">'+icon('Refrigerator')+'</span><h1>食材提醒</h1><span class="grow"></span>'+rows.length+' 批'+(!fromSettings?ib('settings','Settings2','提醒设置'):'')+'</div><p class="hint">'+(simulated?modeNames[prefs.mode]:'请先检查以下食材')+'</p>'+
 (rows.length?rows.map(i=>'<div class="notify-row">'+btn('detail',food(i.name,43)+'<span><b>'+esc(i.name)+'</b><small class="'+info(i).color+'">'+info(i).ageText+' · '+info(i).label+'</small></span>','notify-item','查看'+i.name,i.id)+btn('finish',icon('Check',15)+'吃完了','mini soft','吃完'+i.name,i.id)+'</div>').join('')+'<p class="hint">时间仅供参考，请结合实际情况判断。</p>':'<div class="no-remind">'+icon('BellOff',36)+'<p>'+(prefs.mode==='off'&&fromSettings?'已选应用内显示，不发送通知。':'这一天没有符合条件的食材。')+'</p></div>')+
 mainBtn('ack','我知道了')+'</div><div class="lock-end">'+btn('ack',icon(fromSettings?'Settings2':'Refrigerator',18)+(fromSettings?'返回设置':previewReturn==='list'?'返回清单':'返回冰箱'),'return')+'<p>'+(simulated?'通知样式预览 · 未发送系统通知':'点开食材可调整余量或稍后提醒')+'</p></div></div>';
}
function render(keep=false){
  clearTimeout(homeTimer);
  const top=$('#page').scrollTop;
  $('#screen').dataset.route=route;
  $('#page').innerHTML=({home,list,add:addPage,voice:voicePage,photo:photoPage,review:draftPage,settings:settingsPage,preview:previewPage})[route]();
  $('#page').scrollTop=keep?top:0;
  $('#nav').innerHTML=nav();
  $('#tools').innerHTML=(window.phoneQR?btn('qr',icon('QrCode',16)+'手机体验','tool'):'' )+btn('date',icon('CalendarClock',17)+(offset?'已模拟 '+offset+' 天':'模拟日期'),'tool')+btn('reset',icon('RotateCcw',15)+'重置演示','tool plain');
}
function endRecording(){
 if(voice){const rec=voice;voice=null;rec.onend=rec.onresult=rec.onerror=null;rec.abort()}
}
function go(view,keep=false){
 if($('#webcam').open)webcam.close();
 textJob?.abort();textJob=null;
 endRecording();photoJob?.abort();photoJob=null;photoWaiting=false;
 if(route!==view)$('#flash').replaceChildren();
 closeModal();route=view;render(keep);
}
function resetFilters(){filter='all';zone='全部分区';query='';onlyIds=null}
function origin(){go(previous==='list'?'list':'home')}
function start(method,area='冷藏'){
 if(!Recognition.connected&&['voice','photo','receipt'].includes(method))return requestAccess(()=>start(method,area));
 if(offset){offset=0;setTimeout(()=>toast('开始新录入，日期已回到今天'),140)}
 if(['home','list'].includes(route))previous=route;
 if(route==='add')area=addArea;
 addArea=area==='冷冻'?area:'冷藏';
 clearPhoto();photoMode=method==='receipt'?'receipt':'food';
 typed='';draft=[];voiceReturn=false;
 if(method==='receipt')method='photo';
 if(method==='manual'){
  draft=[];go('review');editDraft(-1);
 }else go(method);
}
let addArea='冷藏',settingsOrigin='home',editSource='',lastFocus=null;
function sheet(title,html,kind,exit='close'){
 clearTimeout(flashTimer);$('#flash').replaceChildren();
 if(!modal)lastFocus=document.activeElement;
 clearTimeout(homeTimer);$('.fridge')?.classList.remove('opening');
 modal=kind;
 $('#page').inert=true;$('#nav').inert=true;
 $('#overlay').innerHTML='<div class="shade" data-act="'+exit+'"></div><section class="sheet" role="dialog" aria-label="'+esc(title)+'" aria-modal="true"><div class="sheet-head"><h2>'+title+'</h2>'+ib(exit,'X','关闭')+'</div><div class="sheet-body">'+html+'</div></section>';
 $('#overlay .sheet-head button')?.focus({preventScroll:true});
}
function closeModal(){
 if(modal==='access'){accessJob?.abort();accessJob=null;onAccess=null}
 if(modal==='receiptText'){textJob?.abort();textJob=null}
 $('#overlay').replaceChildren();$('#page').inert=false;$('#nav').inert=false;modal='';
 if(lastFocus?.isConnected)lastFocus.focus({preventScroll:true});lastFocus=null;
}
const menuRow=(act,ico,title,note='',value='')=>btn(act,icon(ico,20)+'<span>'+esc(title)+'</span><div class="grow"></div><small>'+esc(note)+'</small>'+icon('ChevronRight',16),'menu-row','',value);
function menu(){
 sheet('我的冰箱','<div class="menu-list">'+menuRow('add','Plus','添加食材')+menuRow('reminders','Bell','查看提醒',countColors(db.items).red+' 批可能临期')+
  menuRow('settings','Settings2','提醒设置',modeNames[db.settings.mode])+menuRow('date','CalendarClock','模拟日期',offset?'已过 '+offset+' 天':'今天')+menuRow('rules','NotebookPen','查看变色规则','20 种蔬菜')+menuRow('models','ShieldCheck','模型与隐私')+
  (db.items.some(i=>i.source==='示例')?menuRow('removeSeeds','PackageOpen','移除示例食材'):'')+menuRow('reset','RotateCcw','重置演示')+'</div><p class="hint center">鲜有数 · 原型体验版　数据保存在当前浏览器</p>','menu');
}
function showRules(){
 sheet('冷藏变色规则','<p class="hint">放入当天为 0 天。仅适用于完整未切、未烹调的普通冷藏蔬菜。变色只用于提醒检查。</p><div class="rule-table"><div><b>品名</b><b>变黄</b><b>变红</b></div>'+rules.map(r=>'<div><span>'+r.name+'</span><span>'+r.yellow_after_days+' 天</span><span>'+r.red_after_days+' 天</span></div>').join('')+'</div>','rules');
}
function schedulePanel(){
 tempOffset=offset;
 sheet('模拟日期','<p class="hint">向后拨动时间，看看'+(onlyIds?'本次入库的':'冰箱里的')+'食材哪天变色。回到今天后，库存操作仍会保留。</p><div id="sim"></div>'+
 '<input type="range" aria-label="模拟天数" id="slider" min="0" max="21" value="'+tempOffset+'">'+
 '<div class="sim-buttons">'+[0,1,2,3,7,14].map(d=>btn('offset',d?'+'+d+' 天':'今天','chip','',d)).join('')+
 '</div><div id="sim-rows"></div>'+mainBtn('applyDate','切换到所选日期')+((db.settings.mode!=='off'&&['home','list'].includes(route))?btn('testAlert',icon('BellRing',16)+'预览这天 '+db.settings.time+' 的提醒','text-btn wide'):'')+'<p class="hint center">模拟日期不会发送系统通知。</p>','date');
 showSim();
}
function showSim(){
 const d=F.plus(F.dateString(),tempOffset);
 const items=db.items.filter(i=>!i.placed||i.placed<=d);
 const set=items.filter(i=>!onlyIds||onlyIds.includes(i.id));
 const visible=set.length?set:items;
 const nums=countColors(visible,d);
 $('#sim').innerHTML='<div class="sim-title">'+btn('offset',icon('Minus',18),'icon-btn','前一天',Math.max(0,tempOffset-1))+'<div><h1>'+F.titleDate(d)+'</h1><p>'+(tempOffset?'向后 '+tempOffset+' 天':'今天')+'</p></div>'+btn('offset',icon('Plus',18),'icon-btn','后一天',Math.min(21,tempOffset+1))+'</div>'+
 '<div class="sim-counts">'+['green','yellow','red'].map(k=>'<span class="pill '+k+'">'+F.labels[k]+' '+nums[k]+'</span>').join('')+'</div>';
 $('#slider').value=tempOffset;
 document.querySelectorAll('.sim-buttons button').forEach(b=>b.classList.toggle('selected',Number(b.dataset.v)===tempOffset));
 $('#sim-rows').innerHTML=visible.map(i=>{
   const s=F.state(i,d);
   return '<div class="sim-row">'+food(i.name,33)+'<b>'+esc(i.name)+'</b><span class="grow"></span><small>'+s.ageText+'</small><span class="pill '+s.color+'">'+s.label+'</span></div>';
 }).join('');
}
function detail(id){
 const b=find(id);if(!b)return closeModal();
 focusId=id;const s=info(b);
 const fact=(label,v)=>'<div class="fact"><span>'+label+'</span><b>'+esc(v)+'</b></div>';
 sheet('食材详情','<div class="detail-top">'+food(b.name,76)+'<div><h1>'+esc(b.name)+'</h1><p>'+qty(b)+' · '+b.zone+'</p></div><div class="grow"></div>'+status(b)+'</div>'+
 '<div class="data-panel '+s.color+'"><div class="detail-days">'+icon('Clock3',21)+s.ageText+'</div>'+
 fact('放入日期',b.placed||'记不清')+fact('提醒依据',s.basis)+(b.expiry?fact('包装到期日',b.expiry):'')+
 (s.red?fact('转黄 / 转红',short(s.yellow)+' / '+short(s.red)):'')+
 (b.snooze&&b.snooze>=today()?fact('稍后提醒',short(b.snooze)+' '+db.settings.time):'')+'</div>'+
 '<p class="hint">时间仅供参考，请结合包装标注和实际储存情况自行判断。</p>'+
 '<div class="detail-actions">'+secondary('editItem',icon('Pencil',17)+'修改信息')+secondary('portion',icon('CookingPot',18)+'用掉一部分')+
 ((s.color==='red'||s.color==='yellow')?secondary('tomorrow',icon('AlarmClock',18)+'明天再提醒'):'')+secondary('discard',icon('Trash2',16)+'丢弃')+'</div>'+
 mainBtn('finish',icon('Check',20)+'吃完了',id),'detail');
}
function portion(){
 const b=find(focusId);if(!b)return;
 sheet('用掉一部分','<p class="hint">'+esc(b.name)+' · '+(b.qty==null?'未记数量':'当前 '+qty(b))+'，放入日保持不变。</p><label class="field"><span>还剩多少（'+esc(b.unit)+'）</span><input type="number" id="leftover" min="0" step="any" inputmode="decimal" placeholder="输入剩余数量"></label>'+
   (b.qty!=null?btn('half','还剩一半','chip'):'')+'<div class="spaced">'+mainBtn('portionSave','更新余量')+'</div>','portion','detailBack');
}
function mutate(id,change,message,reason=''){
 const index=db.items.findIndex(i=>i.id===id);if(index<0)return;
 const before={...db.items[index]};
 undoData={index,before,sent:db.sent[id],wasPreview:previewIds.includes(id)};
 if(change){
   const after={...before,...change,id};
   if(info(before).color!==info(after).color||info(before).red!==info(after).red){delete db.sent[id];delete after.snooze}
   db.items[index]=after;
 }else{
   db.events??=[];
   db.events.push({id,name:before.name,day:today(),action:reason?'discard':'finished',reason});
   db.items.splice(index,1);delete db.sent[id];previewIds=previewIds.filter(v=>v!==id);
 }
 save();closeModal();render(true);toast(message,true);
}
function undo(){
 if(!undoData)return;
 const {before,index,sent,wasPreview}=undoData;
 if(db.events?.at(-1)?.id===before.id)db.events.pop();
 db.items=db.items.filter(i=>i.id!==before.id);db.items.splice(index,0,before);
 if(sent)db.sent[before.id]=sent;else delete db.sent[before.id];
 if(wasPreview&&!previewIds.includes(before.id))previewIds.unshift(before.id);
 save();undoData=null;render(true);toast('已撤销，库存已恢复');
}
function editDraft(index){
 editorIndex=index;editSource='draft';
 editor=index<0?F.batch('',today(),{zone:addArea}):{...draft[index]};
 editorForm();
}
function editorForm(){
 const i=editor,editing=editSource==='stored';
 const dateField=(name,id,v,label,max='')=>'<label class="field date-field"><span>'+name+'</span><input type="date" aria-label="'+name+'" id="'+id+'" value="'+(v||'')+'" '+(max?'max="'+max+'"':'')+'>'+btn('clearDate',icon('X',15),'clear','清空'+name,id)+'</label>';
 sheet(editing?'修改食材':editorIndex<0?'添加食材':'核对食材',
 '<label class="field"><span>食材名称</span><input maxlength="30" id="editName" placeholder="例如 菠菜" value="'+esc(i.name)+'"></label>'+
 (!i.name?'<div class="suggest">'+['菠菜','番茄','胡萝卜','黄瓜','西兰花','牛奶'].map(n=>btn('fillName',n,'chip','',n)).join('')+'</div>':'')+
 '<div class="field"><span>数量</span><div class="counter">'+ib('decrease','Minus','减少数量')+'<input type="number" inputmode="decimal" min="0" step="any" id="editQty" aria-label="数量" value="'+(i.qty??'')+'" placeholder="可不填">'+ib('increase','Plus','增加数量')+
 '<input id="editUnit" aria-label="单位" maxlength="5" value="'+esc(i.unit)+'" list="unit-set"><datalist id="unit-set">'+['份','个','根','袋','把','盒','瓶','斤','克','颗','包'].map(u=>'<option value="'+u+'">').join('')+'</datalist></div></div>'+
 '<div class="field"><span>存放位置</span><div class="segments small">'+['冷藏','冷冻'].map(z=>btn('editZone',z,i.zone===z?'selected':'','',z)).join('')+'</div></div>'+
 dateField('放入日期','editDate',i.placed,'',F.dateString())+'<div class="suggest dates">'+[['今天',F.dateString()],['昨天',F.plus(F.dateString(),-1)],['前天',F.plus(F.dateString(),-2)],['记不清','']].map(([label,d])=>btn('setDate',label,'chip','',d)).join('')+'</div>'+
 dateField('包装到期日','editExpiry',i.expiry)+
 '<label class="checkline"><input type="checkbox" id="cut" '+(i.cut?'checked':'')+'>已切配或已烹调</label>'+
 '<div id="rule-detail"></div><div id="custom">'+dateField('自选检查日','editReview',i.review)+'</div>'+
 '<div class="spaced">'+mainBtn('editorSave',editing?'保存修改':editorIndex<0?'加到清单':'确认修改')+'</div>'+
 (!editing&&editorIndex>=0?btn('removeRow','移除这一项','text-btn wide danger'):''),
 'editor',editing?'detailBack':'closeEditor');
 updateEditor();
}
function readEditor(){
 return {...editor,name:F.canonical($('#editName').value),qty:$('#editQty').value===''?null:Number($('#editQty').value),unit:$('#editUnit').value.trim()||'份',placed:$('#editDate').value,expiry:$('#editExpiry').value,review:$('#editReview').value,cut:$('#cut').checked};
}
function updateEditor(){
 if(!$('#rule-detail'))return;
 const b=readEditor(),s=info(b);
 $('#custom').hidden=['days','package'].includes(s.method);
 $('#rule-detail').innerHTML='<div class="rule-tip">'+status(b)+'<span>'+(s.red?s.basis+' · '+short(s.red)+' 转红':'可先记库存，或设置检查日')+'</span></div>';
}
function editorSave(){
 const b=readEditor();
 if(!b.name)return toast('先填写食材名称');
 if(b.qty!=null&&(!(b.qty>0)||b.qty>999999))return toast('请输入大于零的数量，或留空');
 if(b.placed&&b.placed>F.dateString())return toast('放入日不能晚于实际的今天');
 if(b.review&&b.review<today()&&!$('#custom').hidden&&b.review!==editor.review)return toast('请选择今天或以后的检查日');
 if($('#custom').hidden)b.review='';
 if(editSource==='stored')return mutate(b.id,b,'已更新'+b.name);
 b.checked=true;b.uncertain=false;
 if(editorIndex<0)draft.push(b);else draft[editorIndex]=b;
 closeModal();render(true);
}
function editBatch(){
 const same=draft.length&&draft.every(d=>d.placed===draft[0].placed);
 sheet('整批修改','<p class="hint">只应用到已勾选的食材，单项信息仍可单独修正。</p><label class="field"><span>放入日期</span><input id="allDate" type="date" max="'+today()+'" value="'+(same?draft[0].placed:'')+'"></label>'+
 '<div class="suggest dates">'+[['今天',today()],['昨天',F.plus(today(),-1)],['补记，日期未知','']].map(([l,d])=>btn('allDate',l,'chip','',d)).join('')+'</div><label class="field"><span>存放位置</span><select id="allZone"><option value="">各自保留</option><option>冷藏</option><option>冷冻</option></select></label><div class="spaced">'+mainBtn('batchSave','应用到已选食材')+'</div>','batch');
 $('#allDate').dataset.changed='0';
}
function setReminderPrompt(){
 sheet('要在什么时候提醒你？','<div class="prompt"><span>'+icon('BellRing',35)+'</span><p>库存已经记好。可以在变黄或变红时收到提醒，时间由你来选。</p></div>'+mainBtn('settings','设置提醒')+btn('close','稍后再说','text-btn wide'),'first');
}
function commit(){
 const picks=draft.filter(i=>i.checked&&i.name);
 if(!picks.length||route!=='review')return;
 const items=picks.filter(d=>!find(d.id)).map(({checked,uncertain,...b})=>b);
 if(!items.length)return;
 const ask=!db.asked;db.asked=true;
 db.items.unshift(...items);
 clearPhoto();draft=[];typed='';resetFilters();onlyIds=items.map(i=>i.id);
 save();go('list');
 if(ask)setReminderPrompt();else toast('已入库 '+items.length+' 批食材');
}
function speak(){
 if(voice){voice.stop();return}
 const API=window.SpeechRecognition||window.webkitSpeechRecognition;
 if(!API||!isSecureContext){
   $('#speech').focus();
   return toast('可用键盘上的麦克风听写，或点语音示例');
 }
 const rec=new API();rec.lang='zh-CN';rec.interimResults=true;rec.continuous=false;
 voice=rec;
 rec.onstart=()=>{
   if(voice!==rec)return;
   $('.speaker').classList.add('listening');$('#voice-title').textContent='正在听…';$('#voice-msg').textContent='说完后再次点一下麦克风';
   $('.mic-main').innerHTML=icon('CircleStop',36);
 };
 rec.onresult=e=>{
   if(voice!==rec)return;
   typed=Array.from(e.results).map(r=>r[0].transcript).join('');
   $('#speech').value=typed;$('[data-act="parseSpeech"]').disabled=!typed.trim();
 };
 rec.onerror=e=>{
   if(voice!==rec)return;
   voice=null;render();
   $('#voice-msg').textContent=({'not-allowed':'请允许麦克风权限，或用键盘听写。',network:'连接语音服务失败，可用键盘听写或示例。','no-speech':'没听清楚，可以再说一次。'})[e.error]||'语音暂不可用，可以用文字或示例。';
 };
 rec.onend=()=>{if(voice!==rec)return;voice=null;render();$('#voice-title').textContent=typed?'看看有没有听错':'再试一次吧'};
 try{rec.start()}catch{voice=null;toast('当前无法启动麦克风，请使用键盘听写')}
}
function sampleVoice(){
 endRecording();const target=voiceReturn?'再加两根黄瓜':'一把菠菜，三个番茄，两根胡萝卜';
 typed='';render();$('.speaker').classList.add('listening');$('#voice-title').textContent='语音示例';
 const input=$('#speech');input.readOnly=true;
 const next=()=>{
   if(!input.isConnected)return;
   typed=target.slice(0,typed.length+1);input.value=typed;
   if(typed.length<target.length)setTimeout(next,55);
   else{render();$('#voice-title').textContent='示例已转成文字';$('#voice-msg').textContent='可以修改下面的文字，再整理成清单。'}
 };next();
}
// Desktop capture uses a separate dialog so the entire camera frame is visible.
const webcam=(()=>{
 const dialog=$('#webcam'),video=$('#camera-live'),still=new Image(),source=$('#camera-source');
 const primary=$('#camera-primary'),other=$('#camera-other'),message=$('#camera-message'),tip=$('#camera-tip');
 let session=null,shot=null,device='';
 still.id='camera-still';still.alt='拍摄的照片';
 $('#camera-close').innerHTML=icon('X');
 function stop(){
   session?.abort();session=null;
   video.srcObject?.getTracks().forEach(track=>track.stop());
   video.srcObject=null;
 }
 function clear(){
   stop();
   if(shot)URL.revokeObjectURL(still.src);
   still.remove();still.removeAttribute('src');shot=null;
 }
 function close(){
   clear();dialog.close();
 }
 function stage(state,title='',detail=''){
   const live=state==='live',review=state==='review',busy=state==='waiting';
   dialog.dataset.state=state;
   video.hidden=review;still.hidden=!review;
   source.hidden=!live||source.options.length<2;
   message.hidden=live||review;
   message.innerHTML=message.hidden?'':icon(busy?'Camera':'CameraOff',38)+'<b>'+esc(title)+'</b><p>'+esc(detail)+'</p>';
   tip.textContent=review?'点「确认识别」后，才会把这张照片发给千问。':
     state==='error'?'也可以从电脑选择照片。':photoMode==='receipt'?'请拍全商品明细，遮住手机号、会员码及付款信息。':'把食材放进画面。预览不会上传，也不会录音。';
   other.innerHTML=review?icon('RotateCcw',18)+'重拍':icon('Images',18)+'选择照片';
   primary.disabled=busy;
   primary.innerHTML=busy?'正在打开…':live?icon('Camera',20)+'拍照':review?icon('ScanLine',20)+'确认识别':'重新打开';
 }
 function fail(title,copy){
   stop();stage('error',title,copy);
 }
 async function open(id=''){
   if(route!=='photo'||photoWaiting)return;
   clear();source.replaceChildren();
   $('#camera-title').textContent=photoMode==='receipt'?'拍小票':'拍食材';
   stage('waiting','正在打开摄像头','首次使用时，请在浏览器中允许访问摄像头。');
   if(!dialog.open)dialog.showModal();
   if(!window.isSecureContext||!navigator.mediaDevices?.getUserMedia){
     return fail('当前页面无法使用摄像头','请用 Mac 上的 Safari 或 Chrome 打开 '+location.origin+' 再试。');
   }
   // A permission prompt may outlive the dialog. Release any late stream immediately.
   const job=new AbortController();session=job;
   const constraints={width:{ideal:1920},height:{ideal:1080}};
   if(id)constraints.deviceId={exact:id};
   try{
     const stream=await navigator.mediaDevices.getUserMedia({video:constraints,audio:false});
     if(job.signal.aborted){stream.getTracks().forEach(t=>t.stop());return}
     video.srcObject=stream;
     const track=stream.getVideoTracks()[0];
     track.onended=()=>{if(!job.signal.aborted)fail('摄像头已断开','请检查设备连接后重新打开。')};
     device=track.getSettings?.().deviceId||id;
     await video.play();
     if(job.signal.aborted)return;
     stage('live');primary.focus({preventScroll:true});
     const devices=await navigator.mediaDevices.enumerateDevices?.().catch(()=>[]);
     if(job.signal.aborted)return;
     for(const d of devices||[]){
       if(d.kind==='videoinput'&&d.deviceId)source.add(new Option(d.label||'摄像头 '+(source.length+1),d.deviceId,false,d.deviceId===device));
     }
     source.hidden=source.options.length<2;
   }catch(e){
     if(job.signal.aborted)return;
     device='';
     if(['NotAllowedError','SecurityError'].includes(e.name)){
       fail('未获得摄像头权限','请允许此网站使用摄像头，并在 Mac「系统设置 → 隐私与安全性 → 摄像头」中允许当前浏览器访问。');
     }else if(['NotFoundError','OverconstrainedError'].includes(e.name)){
       fail('找不到摄像头','请检查摄像头连接，或重新打开默认摄像头。');
     }else fail('摄像头暂时无法使用','请关闭可能正在使用摄像头的应用，或用 Safari、Chrome 打开此网页。');
   }
 }
 async function snap(){
   const job=session;
   if(!job||primary.disabled)return;
   primary.disabled=true;source.disabled=true;
   try{
     const blob=await Recognition.snapshot(video,photoMode,job.signal);
     if(job.signal.aborted)return;
     stop();shot=blob;still.src=URL.createObjectURL(blob);video.after(still);
     stage('review');other.focus({preventScroll:true});
   }catch(e){
     if(!job.signal.aborted)fail('没能拍下照片',e.hint||'请重新打开摄像头。');
   }finally{source.disabled=false}
 }
 source.onchange=()=>open(source.value);
 primary.onclick=()=>{
   if(shot){
     const frame=shot;close();photo(frame,true);
   }else if(dialog.dataset.state==='live')snap();
   else open();
 };
 other.onclick=()=>{if(shot)open(device);else{close();action('upload')}};
 $('#camera-close').onclick=close;
 dialog.oncancel=e=>{e.preventDefault();close()};
 dialog.onclose=()=>{if(!dialog.open)clear()};
 document.addEventListener('visibilitychange',()=>{if(document.hidden&&session)close()});
 window.addEventListener('pagehide',()=>{if(dialog.open)close()});
 return {open,close};
})();
async function photo(file,fromCamera=false){
 if(!file||route!=='photo'||photoWaiting)return;
 if(!Recognition.connected)return requestAccess(()=>photo(file,fromCamera));
 if(file!=='retry'){
   clearPhoto(false);
   if(fromCamera)cameraFrame=file;
   samplePhoto=file==='example'?asset(photoMode==='receipt'?'sample-receipt.png':'sample.jpg'):URL.createObjectURL(file);
 }
 const token=new AbortController();
 photoJob=token;photoWaiting=true;photoError='';render();
 try{
   const progress=$('.photo-page .progress');
   const result=await Recognition.photo(cameraFrame||$('.photo-zone img'),photoMode,token.signal,message=>{
     if(!token.signal.aborted)progress.textContent=message;
   });
   if(token.signal.aborted)return;
   if(photoMode==='receipt')return showReceipt(result,'小票识别 · 千问');
   draft=result.items.map(({name,qty,unit,uncertain})=>
     F.batch(name,today(),{qty,unit,zone:addArea,checked:!uncertain,uncertain,source:'拍照 · 千问'}));
   go('review');
   if(!draft.length)toast('没看清食材，可以语音补充或手动添加');
 }catch(err){
   if(token.signal.aborted)return;
   photoJob=null;photoWaiting=false;photoError=err.hint||'未能整理照片，请重试';render();
 }
}
function openPrefs(){
 if(route!=='settings')settingsOrigin=route==='preview'?previewReturn:route;
 settings={...db.settings};
 if(settings.system&&window.Notification?.permission!=='granted')settings.system=false;
 go('settings');
}
function leavePrefs(saveChanges){
 if(saveChanges){
   if(!settings.time)return toast('请选择提醒时间');
   db.settings={...settings};db.asked=true;save();
 }
 settings=null;go(settingsOrigin);
 if(saveChanges)toast('提醒设置已保存');
}
async function systemNotify(){
 if(settings.system){settings.system=false;render(true);return}
 if(!window.Notification||!isSecureContext)return toast('当前浏览器不支持系统通知，应用内提醒仍可用');
 try{
  const granted=await Notification.requestPermission();
  if(!settings||route!=='settings')return;
  settings.system=granted==='granted';render(true);
  if(!settings.system)toast('通知未开启，可在浏览器设置中授权');
 }catch{toast('未获得通知权限，应用内提醒仍可用')}
}
function preview(isPrefs=false,simulate=false){
 scheduledView=simulate;
 previewReturn=isPrefs?'settings':route;
 const active=isPrefs?settings:db.settings;
 previewIds=((isPrefs||simulate)?F.eligible(db.items,active,today(),{},true):F.sorted(db.items,today()).filter(i=>['red','yellow'].includes(info(i).color))).map(i=>i.id);
 go('preview');
}
function checkTime(){
 clock();
 const date=F.dateString(),s=db.settings;
 if(headerDate!==date){headerDate=date;if(['list','home'].includes(route)&&!modal)render(true)}
 if(offset||s.mode==='off'||db.last===date||new Date().toTimeString().slice(0,5)!==s.time)return;
 const group=F.eligible(db.items,s,date,db.sent);
 if(!group.length)return;
 db.last=date;
 for(const item of group){const st=info(item);db.sent[item.id]={stage:st.color,since:st[st.color],date};delete item.snooze}
 save();
 const title=group.slice(0,2).map(i=>i.name).join('、')+(group.length>2?'等':'')+' '+group.length+' 批食材需要检查';
 if(s.system&&window.Notification?.permission==='granted'){
   try{const n=new Notification('鲜有数',{body:title,tag:'fresh-'+date});n.onclick=()=>{window.focus();if(['home','list'].includes(route))preview()}}catch{}
 }
 toast(title);
 if(['home','list'].includes(route)&&!modal){
   scheduledView=false;previewReturn=route;previewIds=group.map(i=>i.id);go('preview');
 }
}
function jump(days){
 offset=Number(days);closeModal();
 if(route==='preview'){const previousView=previewReturn;preview(previousView==='settings',scheduledView);previewReturn=previousView;render();return}
 if(route==='list')filter='all';
 render(true);
 if(offset)toast('模拟到 '+short(today())+'，已重新计算状态');
 else toast('已回到今天');
}
function back(){
 if(route==='photo'){clearPhoto();origin();return}
 if(route==='preview'){go(previewReturn);return}
 if(route==='settings'){leavePrefs(false);return}
 if(route==='review'){if(!draft.length){if(bill){clearPhoto();go('photo');return}return origin()}sheet('放弃这份清单？','<p class="hint">清单尚未入库，放弃后将不再保留。</p>'+mainBtn('quitDraft','放弃清单')+btn('close','继续核对','text-btn wide'),'quit');return}
 if(route==='voice'&&voiceReturn){voiceReturn=false;go('review');return}
 origin();
}
function applyFilter(c){
 resetFilters();filter=c;go('list');
}
function action(a,v){
 switch(a){
 case 'home':openFridge=false;go('home');break;
 case 'list':applyFilter('all');break;
 case 'filter':applyFilter(v);break;
 case 'zone':sheet('筛选分区',['全部分区','冷藏','冷冻'].map(z=>menuRow('chooseZone',z===zone?'Check':'Circle',z,'',z)).join(''),'zone');break;
 case 'chooseZone':zone=v;closeModal();render();break;
 case 'fridge':
   if(openFridge){openFridge=false;render();break}
   if(!$('.fridge')||$('.fridge').classList.contains('opening'))break;
   $('.fridge').classList.add('opening');homeTimer=setTimeout(()=>{openFridge=true;render()},620);break;
 case 'back':case 'ack':case 'cancelDraft':case 'leaveSettings':back();break;
 case 'quitDraft':draft=[];typed='';clearPhoto();origin();break;
 case 'close':closeModal();break;
 case 'closeEditor':closeModal();if(!draft.length)origin();break;
 case 'menu':menu();break;
 case 'models':if(!textJob)modelPanel();break;
 case 'lockAccess':Recognition.disconnect();closeModal();toast('已清除本页访问码');break;
 case 'rules':showRules();break;
 case 'detail':detail(v);break;
 case 'detailBack':detail(focusId);break;
 case 'settings':openPrefs();break;
 case 'reminders':preview();break;
 case 'finish':mutate(v,null,'已记为吃完');break;
 case 'editItem':editSource='stored';editor={...find(focusId)};editorForm();break;
 case 'undo':undo();break;
 case 'discard':sheet('丢弃这批'+esc(find(focusId).name)+'？','<p class="hint">移出库存后停止提醒。可选一个原因。</p>'+menuRow('discardYes','Clock3','放久了','','放久了')+menuRow('discardYes','Trash2','其他原因','','其他原因')+btn('discardYes','跳过原因，确认丢弃','text-btn wide danger'),'discard','detailBack');break;
 case 'discardYes':mutate(focusId,null,'已记为丢弃',v||'未填写');break;
 case 'portion':portion();break;
 case 'half':$('#leftover').value=find(focusId).qty/2;break;
 case 'portionSave':{
   const n=$('#leftover'),i=find(focusId);
   if(n.value===''||+n.value<0||(i.qty!=null&&+n.value>i.qty))return toast('请输入有效的剩余数量');
   mutate(focusId,+n.value===0?null:{qty:+n.value},+n.value===0?'已记为吃完':'余量已更新');break}
 case 'tomorrow':
   if(db.settings.mode==='off'){sheet('先开启提醒','<p class="hint">当前仅在应用内显示，请先选择提醒时间，再点「明天再提醒」。</p>'+mainBtn('settings','设置提醒'),'request','detailBack');break}
   mutate(focusId,{snooze:F.plus(today(),1)},'已安排明天 '+db.settings.time+' 提醒');break;
 case 'date':
   if(!['list','home','preview','settings'].includes(route))return toast('先完成当前录入，再模拟日期');
   schedulePanel();break;
 case 'offset':tempOffset=Number(v);showSim();break;
 case 'real':jump(0);break;
 case 'applyDate':jump(tempOffset);break;
 case 'testAlert':jump(tempOffset);preview(false,true);break;
 case 'add':case 'photo':case 'receipt':case 'manual':case 'voice':start(a,v);break;
 case 'addRow':editDraft(-1);break;
 case 'editRow':editDraft(Number(v));break;
 case 'toggleRow':draft[v].checked=!draft[v].checked;render(true);break;
 case 'batchDate':editBatch();break;
 case 'allDate':$('#allDate').value=v;$('#allDate').dataset.changed='1';break;
 case 'batchSave':{
   const date=$('#allDate'),area=$('#allZone').value;
   if(date.value>today())return toast('请选择今天或更早的日期');
   draft.forEach(i=>{if(i.checked){if(date.dataset.changed==='1')i.placed=date.value;if(area)i.zone=area}});
   closeModal();render(true);break}
 case 'increase':case 'decrease':{
    const field=$('#editQty');field.value=Math.max(0,Number(field.value)+(a==='increase'?1:-1))||'';break}
 case 'setDate':$('#editDate').value=v;updateEditor();break;
 case 'clearDate':$('#'+v).value='';updateEditor();break;
 case 'editZone':editor.zone=v;document.querySelectorAll('[data-act="editZone"]').forEach(k=>k.classList.toggle('selected',k.dataset.v===v));updateEditor();break;
 case 'fillName':$('#editName').value=v;$('#editUnit').value=F.units[v]||'份';updateEditor();break;
 case 'editorSave':editorSave();break;
 case 'removeRow':draft.splice(editorIndex,1);closeModal();render(true);break;
 case 'commit':commit();break;
 case 'exampleText':$('#quick-text').value='一把菠菜，三个番茄，两根胡萝卜';collectText($('#quick-text').value,'文字示例');break;
 case 'supplement':if(!Recognition.connected)return requestAccess(()=>action('supplement'));voiceReturn=true;typed='';go('voice');break;
 case 'sampleVoice':sampleVoice();break;
 case 'record':speak();break;
 case 'parseSpeech':endRecording();collectText($('#speech').value);break;
 case 'capture':
   if(Recognition.desktop)webcam.open();
   else{$('#take').value='';$('#take').click()}
   break;
 case 'upload':$('#upload').value='';$('#upload').click();break;
 case 'photoMode':if(photoWaiting||photoMode===v)break;clearPhoto();photoMode=v;render();break;
 case 'pasteReceipt':receiptText();break;
 case 'viewBill':sheet('小票原图','<img class="original-bill" alt="小票原图" src="'+samplePhoto+'">','originalBill');break;
 case 'readText':{
   const text=$('#bill-text').value.trim();
   if(!text)return toast('请先输入小票内容');
   collectText(text,'小票');break}
 case 'retryPhoto':photo('retry');break;
 case 'cancelPhoto':clearPhoto();go('photo');break;
 case 'examplePhoto':photo('example');break;
 case 'mode':settings.mode=v;if(!['red','both'].includes(v))settings.daily=false;if(v==='off')settings.system=false;render(true);break;
 case 'daily':settings.daily=!settings.daily;render(true);break;
 case 'system':systemNotify();break;
 case 'preview':if(!settings.time)return toast('请选择提醒时间');preview(true);break;
 case 'saveSettings':leavePrefs(true);break;
 case 'reset':sheet('重置演示？','<p class="hint">当前浏览器里的新增食材和提醒偏好将清除，恢复 6 批示例食材。</p>'+mainBtn('doReset','确认重置')+btn('close','取消','wide text-btn'),'reset');break;
 case 'doReset':db=initial();offset=0;undoData=null;settings=null;resetFilters();openFridge=false;save();go('home');toast('演示已重置');break;
 case 'removeSeeds':sheet('移除示例食材？','<p class="hint">自己添加的食材和提醒设置都会保留。</p>'+mainBtn('removeSeedsNow','只移除示例食材'),'seeds');break;
 case 'removeSeedsNow':db.items=db.items.filter(i=>i.source!=='示例');save();closeModal();render();toast('已移除示例食材');break;
 case 'qr':sheet('用手机体验','<div class="qr"><img src="'+window.phoneQR+'" alt="手机访问二维码"><p>用手机连接同一 Wi-Fi，扫码配对后即可使用千问</p><small>'+esc(window.phoneAddress)+'</small><p class="hint">此码可使用你的模型额度，请勿分享。各设备的库存独立保存。</p></div>','qr');break;
 }
}
document.addEventListener('click',e=>{
 const b=e.target.closest('[data-act]');if(!b||b.disabled)return;
 action(b.dataset.act,b.dataset.v);
});
document.addEventListener('input',e=>{
 const el=e.target;
 if(el.id==='search'){query=el.value;$('#cards').innerHTML=cards()}
 if(el.id==='speech'){typed=el.value;$('[data-act="parseSpeech"]').disabled=!typed.trim()}
 if(el.id==='reminder-time')settings.time=el.value;
 if(el.id==='allDate')el.dataset.changed='1';
 if(el.id==='slider'){tempOffset=+el.value;showSim()}
 if(modal==='editor'){
  if(el.id==='editName'&&F.units[F.canonical(el.value)])$('#editUnit').value=F.units[F.canonical(el.value)];
  updateEditor();
 }
});
document.addEventListener('submit',e=>{
 e.preventDefault();
 if(e.target.id==='say')collectText($('#quick-text').value,'文字');
 if(e.target.id==='access-form')authorize();
});
document.addEventListener('keydown',e=>{
 if(e.key!=='Escape'||$('#webcam').open)return;
 if(modal)$('#overlay .sheet-head button').click();else if(!['home','list'].includes(route))back();
});
for(const id of ['take','upload'])$('#'+id).addEventListener('change',e=>photo(e.target.files?.[0]));
window.addEventListener('resize',setSize);
window.visualViewport?.addEventListener('resize',setSize);
window.addEventListener('focus',checkTime);
setInterval(checkTime,15000);
setSize();save();render();checkTime();
