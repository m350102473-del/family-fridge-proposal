const fs=require('node:fs'), vm=require('node:vm'),assert=require('node:assert/strict');
const cfg=JSON.parse(fs.readFileSync('assets/rules.json','utf8'));
const f=vm.runInNewContext(fs.readFileSync('logic.js','utf8')+';Fresh',{rules:cfg.rules});
const start='2026-12-14',today='2026-12-16';
const colors=(items,day)=>Array.from(items,i=>f.state(i,day).color);
const sample=['菠菜','番茄','胡萝卜'].map(name=>f.batch(name,start));
assert.equal(sample.length,3);assert.deepEqual(colors(sample,today),['red','yellow','green']);
assert.equal(f.days('2026-12-31','2027-01-01'),1);
assert.equal(f.plus('2028-02-28',1),'2028-02-29');
for(const r of cfg.rules){
 const x=f.batch(r.name,start);
 for(const [k,c] of [[0,'green'],[r.yellow_after_days,'yellow'],[r.red_after_days,'red'],[r.red_after_days+7,'red']]){
  const b=f.state(x,f.plus(start,k));assert.equal(b.color,c,r.name);assert.equal(b.age,k);
 }
 assert.equal(x.expiry,'');
}
const pack=f.batch('牛奶','',{expiry:'2026-12-18'});
assert.equal(f.state(pack,today).color,'yellow');
assert.equal(f.state(pack,'2026-12-17').color,'red');
assert.equal(f.state(pack,'2026-12-19').label,'已过标注日');
assert.equal(f.state(f.batch('菠菜',''),today).color,'gray');
assert.equal(f.state(f.batch('菠菜',start,{zone:'冷冻'}),today).color,'gray');
assert.equal(f.state(f.batch('菠菜',start,{cut:true}),today).color,'gray');
assert.equal(f.state(f.batch('小葱',start,{zone:'冷冻',review:today}),today).label,'到检查日');
assert.equal(f.state(f.batch('菠菜',today),today).ageText,'今天放入');
for(const [mode,expected] of [['both',2],['yellow',1],['red',1],['off',0]])assert.equal(f.eligible(sample,{mode},today).length,expected);
const sent={[sample[0].id]:{date:today,stage:'red',since:today}};
assert.equal(f.eligible(sample,{mode:'red',daily:true},today,sent).length,0);
assert.equal(f.eligible([sample[0]],{mode:'red',daily:true},f.plus(today,1),sent).length,1);
assert.equal(f.eligible([sample[0]],{mode:'red',daily:false},f.plus(today,1),sent).length,0);
const aged={...sample[0],snooze:f.plus(today,1)};
assert.equal(f.eligible([aged],{mode:'both'},today,sent).length,0);
assert.equal(f.eligible([aged],{mode:'both'},f.plus(today,1),sent).length,1);
console.log('PASS · 20 种食材、日期边界、提醒去重和延后');
