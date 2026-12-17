// Vercel endpoint. A deployment with either secret missing stays locked.
const {createHash,timingSafeEqual}=require('node:crypto');
const models=require('../models.cjs').setup();

module.exports=async function handler(req,res){
  res.setHeader('Cache-Control','private, no-store');
  res.setHeader('Content-Type','application/json; charset=utf-8');
  const reject=(status,error)=>{res.statusCode=status;res.end(JSON.stringify({error}))};
  if(req.method!=='POST')return reject(405,'仅支持 POST');
  const origin=req.headers.origin;
  if(origin&&origin!=='https://'+req.headers.host)return reject(403,'请从应用页面发起请求');
  const hash=process.env.FRESH_ACCESS_HASH?.trim();
  if(!models.configured||!/^[0-9a-f]{64}$/.test(hash||''))return reject(503,'在线识别尚未配置');
  const code=String(req.headers['x-fresh-session']||'').toUpperCase().replace(/[\s-]/g,'');
  const digest=createHash('sha256').update(code).digest();
  if(!code||!timingSafeEqual(digest,Buffer.from(hash,'hex')))return reject(403,'访问码无效，请检查后重试');
  const task=new URL(req.url,'https://localhost').searchParams.get('task');
  if(task==='ready'){res.statusCode=204;return res.end()}
  return models.respond(req,res,task);
};
