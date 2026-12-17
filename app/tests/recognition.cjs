// Inject a mock transport to test every request without using live credentials.
const assert=require('node:assert/strict');
const {messages,normalizeOutput,run}=require('../models.cjs');
assert.throws(()=>messages('food',{image:'https://outside.invalid/image'}));
assert.throws(()=>messages('text',{text:''}));
assert.throws(()=>normalizeOutput('no data'));
assert.deepEqual(normalizeOutput(JSON.stringify({items:[{name:'<script>'},{name:'13800000000'}]})).items,[]);
const fake={items:[{name:'黄瓜',qty:2,unit:'根',target:0,uncertain:false,expiry:'2026-02-02',days_ago:1,zone:'冷藏'},{name:'菠菜',qty:-1,unit:'把',uncertain:false}]};
async function check(task,input){
  const content=messages(task,input);
  const result=await run('test',task,content,undefined,async(url,options)=>{
    const body=JSON.parse(options.body);
    assert.equal(url,'https://aihubmix.com/v1/chat/completions');
    assert.equal(options.redirect,'error');
    assert.equal(body.model,'qwen3.8-max');
    assert.equal(Array.isArray(body.messages[1].content),!!input.image);
    if(input.image)assert.equal(body.messages[1].content[0].image_url.url,input.image);
    return {ok:true,json:async()=>({choices:[{message:{content:JSON.stringify(fake)}}]})};
  });
  assert.equal(result.items[0].daysAgo,task==='text'?1:null);
  assert.equal(result.items[0].zone,task==='text'?'冷藏':null);
  assert.equal(result.items[0].expiry,undefined);
  assert.equal(result.items[1].uncertain,true);
  assert.equal(result.items[1].qty,null);
}
const image='data:image/jpeg;base64,/9j/AAAA';
Promise.all([check('food',{image}),check('receipt',{image}),check('text',{text:'把黄瓜改成两根',current:['黄瓜']}),check('billText',{text:'番茄 2个 4.00'}),
  assert.rejects(run('test','text',[],undefined,async()=>({ok:false,status:401})),e=>e.status===401)])
 .then(()=>console.log('PASS · 四种输入都请求千问，验证结果格式及错误处理'))
 .catch(e=>{console.error(e);process.exitCode=1});
