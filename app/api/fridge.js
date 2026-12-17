// Public demo. Only the server chooses the model, task prompts and upstream URL.
const models=require('../models.cjs').setup();

// Best-effort burst protection per warm function, independent of the provider budget.
const bursts=new Map();
function tooMany(req){
  const client=req.headers['x-vercel-forwarded-for']||req.headers['x-real-ip']||req.socket?.remoteAddress;
  const now=Date.now();
  let row=bursts.get(client);
  if(!row||row.until<=now){
    if(bursts.size>=512)bursts.delete(bursts.keys().next().value);
    row={count:0,until:now+60000};
    bursts.set(client,row);
  }
  return ++row.count>20;
}

module.exports=async function handler(req,res){
  res.setHeader('Cache-Control','private, no-store');
  res.setHeader('Content-Type','application/json; charset=utf-8');
  const reject=(status,error)=>{res.statusCode=status;res.end(JSON.stringify({error}))};
  if(req.method!=='POST')return reject(405,'仅支持 POST');
  const origin=req.headers.origin;
  // An embedded page still calls its own origin. Do not enable cross-origin API access.
  if(origin?origin!=='https://'+req.headers.host:req.headers['sec-fetch-site']!=='same-origin')return reject(403,'请从应用页面发起请求');
  if(!models.configured)return reject(503,'在线识别尚未配置');
  const task=new URL(req.url,'https://localhost').searchParams.get('task');
  if(task==='ready'){res.statusCode=204;return res.end()}
  if(tooMany(req)){res.setHeader('Retry-After','60');return reject(429,'操作频繁，请稍后重试')}
  return models.respond(req,res,task);
};
