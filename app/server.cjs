// Static assets remain available to the LAN. Model requests require a paired session.
const http=require('node:http'),fs=require('node:fs'),path=require('node:path'),os=require('node:os');
const port=Number(process.env.PORT)||4178;
const models=require('./models.cjs').setup();
const token=models.configured?require('node:crypto').randomBytes(24).toString('hex'):'';
const ip=Object.values(os.networkInterfaces()).flat().filter(a=>a.family==='IPv4'&&!a.internal&&/^(192\.168\.|10\.|172\.(1[6-9]|2\d|3[01])\.)/.test(a.address))[0]?.address;
const localName=os.hostname();
const host=/^[a-z0-9-]+\.local$/i.test(localName)?localName:ip;
const addr=host?'http://'+host+':'+port+'/':'';
const root=__dirname;
const mimes={'.js':'application/javascript','.css':'text/css','.html':'text/html','.webp':'image/webp','.jpg':'image/jpeg','.png':'image/png'};
const main=new Set(['index.html','logic.js','app.js','style.css','data.js','recognition.js','assets/sample.jpg','assets/sample-receipt.png']);
for(const n of fs.readdirSync(path.join(root,'assets/food')))if(mimes[path.extname(n)])main.add('assets/food/'+n);
function listen(){
 let qr='';
 if(addr){
   const code=require('./tools/qr.cjs')(0,'M');
   code.addData(addr+(token?'#pair='+token:''));code.make();qr=code.createDataURL(8,24);
 }
 const server=http.createServer((req,res)=>{
  res.setHeader('X-Frame-Options','DENY');
  res.setHeader('Referrer-Policy','no-referrer');
  // LAN intermediaries can forward an absolute URL. Only accept our own origin.
  const origin='http://'+req.headers.host;
  let url;
  try{url=new URL(req.url,origin)}catch{}
  if(!url||url.origin!==origin||url.username||url.password){res.writeHead(400);res.end();return}
  const entry=url.pathname.slice(1)||'index.html';
  const hostname=req.headers.host?.split(':')[0];
  const loopback=['localhost','127.0.0.1'].includes(hostname);
  const desktop=loopback&&req.socket.remoteAddress?.startsWith('127.');
  if(entry.startsWith('api/')){
    const paired=token&&req.headers['x-fresh-session']===token;
    res.setHeader('Cache-Control','no-store');
    const fromApp=req.headers.origin===origin;
    if(!paired||(!loopback&&hostname!==host&&hostname!==ip)||!fromApp||req.method!=='POST'){
      req.resume();res.writeHead(403);res.end();return;
    }
    if(entry==='api/ready'){req.resume();res.writeHead(204);res.end();return}
    if(entry.startsWith('api/extract/'))return models.respond(req,res,entry.slice('api/extract/'.length));
  }
  if(!main.has(entry)||!['GET','HEAD'].includes(req.method)){res.writeHead(404);res.end();return}
  const file=path.join(root,entry);
  res.setHeader('Content-Type',mimes[path.extname(file)]);
  res.setHeader('X-Content-Type-Options','nosniff');
  res.setHeader('Cache-Control','no-cache');
  if(entry==='index.html'&&desktop){
   res.setHeader('Cache-Control','no-store');
   const config={phoneQR:qr,phoneAddress:addr,freshAuth:token};
   res.end(fs.readFileSync(file,'utf8').replace('<script src="recognition.js">','<script>Object.assign(window,'+JSON.stringify(config)+');</script><script src="recognition.js">'));
  }else{
   res.setHeader('Content-Length',fs.statSync(file).size);
   if(req.method==='HEAD'){res.end();return}
   fs.createReadStream(file).pipe(res);
  }
 });
 server.listen(port,'0.0.0.0',()=>console.log('电脑打开 http://localhost:'+port+'   手机同网打开 '+addr));
}
listen();
