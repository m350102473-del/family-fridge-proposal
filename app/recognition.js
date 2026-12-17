'use strict';
// The browser uses a local pairing token or an online access code, never the model key.
const Recognition=(()=>{
  const online=!!document.querySelector('meta[name="fresh-online"]');
  let token=window.freshAuth||'';
  if(online){
    try{token=sessionStorage.getItem('freshAccess')||''}catch{}
  }else if(location.protocol!=='file:'&&!token){
    const pair=/^#pair=([a-f0-9]{48})$/.exec(location.hash);
    try{
      token=pair?.[1]||sessionStorage.getItem('freshPair')||'';
      if(pair)sessionStorage.setItem('freshPair',token);
    }catch{}
    if(pair)history.replaceState(null,'',location.pathname);
  }
  const desktop=online?!(navigator.userAgentData?.mobile||/iPhone|iPad|Android|Mobile/i.test(navigator.userAgent)||navigator.maxTouchPoints>1):['localhost','127.0.0.1'].includes(location.hostname);
  const guidance=online?'请输入识别访问码':location.protocol==='file:'?'请打开联网版使用千问':desktop?'请在电脑配置模型密钥并重启服务':'请扫描电脑页面上的「手机体验」二维码';
  const failure=hint=>Object.assign(new Error('无法识别'),{hint});
  const reconnect=online?'请检查网络后重试':desktop?'请确认电脑上的鲜有数服务已启动':'请确认电脑已唤醒、鲜有数仍在运行，手机和电脑连接同一 Wi-Fi';
  const pairingError=online?'访问码已失效，请重新输入':desktop?'请刷新页面后重试':'手机配对已失效，请重新扫描电脑上的二维码';
  function disconnect(){
    if(!online)return;
    token='';
    try{sessionStorage.removeItem('freshAccess')}catch{}
  }
  async function unlock(value,signal){
    if(!online)throw failure(guidance);
    const code=value.toUpperCase().replace(/[\s-]/g,'');
    if(!/^[A-Z0-9]{20}$/.test(code))throw failure('请输入完整的 20 位访问码');
    const res=await fetch('/api/fridge?task=ready',{method:'POST',redirect:'error',headers:{'X-Fresh-Session':code},signal});
    if(res.status!==204)throw failure(res.status===403?'访问码无效，请检查后重试':'识别服务暂不可用，请稍后重试');
    if(signal.aborted)return;
    token=code;
    try{sessionStorage.setItem('freshAccess',code)}catch{}
  }
  // Opening the iPhone camera backgrounds Safari. Reconnect to the Mac before
  // uploading. Only the inexpensive probe is retried, never a model request.
  async function readyForUpload(signal){
    if(desktop||online)return;
    for(let i=0;i<2;i++){
      if(signal.aborted)return;
      const probe=new AbortController();
      const timer=setTimeout(()=>probe.abort(),3500);
      try{
        const res=await fetch('/api/ready',{method:'POST',redirect:'error',headers:{'X-Fresh-Session':token},signal:probe.signal});
        if(res.status===204)return;
        if(res.status===403)throw failure(pairingError);
      }catch(e){if(e.hint)throw e}finally{clearTimeout(timer)}
      if(i===0)await new Promise(done=>setTimeout(done,450));
    }
    throw failure('手机暂时连不上电脑。'+reconnect);
  }
  function send(task,body,signal,progress){
    return new Promise((resolve,reject)=>{
      if(signal.aborted)return reject(failure('已取消'));
      const req=new XMLHttpRequest();
      let uploaded=false;
      const abort=()=>req.abort();
      req.open('POST',online?'/api/fridge?task='+task:'/api/extract/'+task);
      req.timeout=60000;
      req.setRequestHeader('Content-Type','application/json');
      req.setRequestHeader('X-Fresh-Session',token);
      req.upload.onprogress=e=>{
        if(e.lengthComputable&&e.loaded<e.total)progress?.('正在上传照片 · '+Math.round(100*e.loaded/e.total)+'%');
      };
      req.upload.onload=()=>{
        uploaded=true;
        progress?.(task==='receipt'?'千问正在识别小票…':'千问正在识别食材…');
      };
      req.onload=()=>{
        let data;
        try{data=JSON.parse(req.responseText)}catch{}
        if(req.status===403){disconnect();return reject(failure(pairingError))}
        if(req.status===413)return reject(failure('图片过大，请换一张较小的照片'));
        if(req.status<200||req.status>=300)return reject(failure(data?.error||'识别服务异常（'+req.status+'）'));
        if(!Array.isArray(data?.items))return reject(failure('收到的识别结果不完整，请重试'));
        resolve(data);
      };
      req.onabort=()=>reject(failure('已取消'));
      req.onerror=()=>reject(failure((uploaded?'等待识别结果时连接中断。':'未能上传到电脑。')+reconnect));
      req.ontimeout=()=>reject(failure(uploaded?'等待识别结果超时，请稍后重试':'上传超时。'+reconnect));
      req.onloadend=()=>signal.removeEventListener('abort',abort);
      signal.addEventListener('abort',abort,{once:true});
      req.send(JSON.stringify(body));
    });
  }
  async function extract(task,body,signal,progress){
    if(!token)throw failure(guidance);
    const data=await send(task,body,signal,progress);
    return {...data,date:Fresh.validDate(data.date)?data.date:'',
      items:data.items.map(i=>{
        const name=Fresh.canonical(i.name);
        return {...i,name,unit:i.unit||Fresh.units[name]||'份',uncertain:i.uncertain||((task==='receipt'||task==='billText')&&i.qty===null)};
      })};
  }
  // Reuse the visible image. Do not decode a second camera-sized image in Safari.
  async function jpeg(img,task,signal){
    if(img instanceof HTMLImageElement&&!img.complete){
      try{await img.decode()}catch{ /* Check dimensions below. */ }
    }
    const width=img.videoWidth||img.naturalWidth,height=img.videoHeight||img.naturalHeight;
    if(!width||!height)throw failure('浏览器没能读取画面，请重新拍摄或选择照片');
    const edge=task==='receipt'?2200:1600;
    for(const limit of [edge,Math.round(edge*0.65)]){
      if(signal.aborted)throw failure('已取消');
      const canvas=document.createElement('canvas');
      const scale=Math.min(1,limit/Math.max(width,height));
      canvas.width=Math.max(1,Math.round(width*scale));
      canvas.height=Math.max(1,Math.round(height*scale));
      try{
        const ctx=canvas.getContext('2d',{alpha:false});
        if(!ctx)continue;
        ctx.fillStyle='white';ctx.fillRect(0,0,canvas.width,canvas.height);
        ctx.drawImage(img,0,0,canvas.width,canvas.height);
        const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/jpeg',limit===edge?0.86:0.76));
        if(blob?.type==='image/jpeg'&&blob.size>0&&blob.size<=(online?3000000:3500000))return blob;
      }catch(e){
        if(e.name==='SecurityError')throw failure('浏览器阻止了图片转换，请从相册选择照片');
      }finally{
        canvas.width=canvas.height=0;
      }
    }
    throw failure('无法压缩这张照片，请关闭其他标签页后重试或换一张较小的照片');
  }
  async function photo(img,task,signal,progress){
    progress('正在准备照片…');
    const blob=img instanceof Blob?img:await jpeg(img,task,signal);
    if(signal.aborted)return;
    const image=await new Promise((resolve,reject)=>{
      const reader=new FileReader();
      reader.onload=()=>resolve(reader.result);
      reader.onerror=()=>reject(failure('照片读取中断，请重新选择照片'));
      reader.readAsDataURL(blob);
    });
    if(signal.aborted)return;
    if(!online&&!desktop){progress('正在连接电脑…');await readyForUpload(signal)}
    if(signal.aborted)return;
    progress('正在上传照片…');
    return extract(task,{image},signal,progress);
  }
  function receiptId(data){
    const value=[data.date,...data.items.map(i=>[i.name,i.qty,i.unit].join('|')).sort()].join('/');
    let hash=2166136261;
    for(const ch of value)hash=Math.imul(hash^ch.charCodeAt(0),16777619);
    return (hash>>>0).toString(36);
  }
  return {get connected(){return !!token},online,desktop,guidance,unlock,disconnect,extract,photo,receiptId,snapshot:jpeg};
})();
