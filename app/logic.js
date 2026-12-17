'use strict';
const Fresh = (() => {
  const dayMS = 86400000;
  const dateString = (date = new Date()) => {
    const part = n => String(n).padStart(2,'0');
    return date.getFullYear()+'-'+part(date.getMonth()+1)+'-'+part(date.getDate());
  };
  const plus = (d,n) => new Date(Date.parse(d)+n*dayMS).toISOString().slice(0,10);
  const days = (earlier,later) => Math.round((Date.parse(later)-Date.parse(earlier))/dayMS);
  const shortDate = d => d ? Number(d.slice(5,7))+'月'+Number(d.slice(8,10))+'日' : '日期待补';
  const titleDate = d => shortDate(d)+' · 星期'+'日一二三四五六'[new Date(d).getUTCDay()];
  const labels = {red:'可能临期',yellow:'请留意',green:'计时中',gray:'待补信息'};
  const ruleMap=new Map(), synonym=new Map();
  for(const r of rules){
    const name=r.name.split('（')[0];
    ruleMap.set(name,r);
    [r.name,...r.aliases].forEach(a=>synonym.set(a,name));
  }
  const units={菠菜:'把',生菜:'颗',油麦菜:'把',芦笋:'把',西兰花:'颗',花菜:'颗',抱子甘蓝:'袋',带荚豌豆:'袋',番茄:'个',青椒:'个',茄子:'根',豆角:'把',黄瓜:'根',西葫芦:'根',鲜蘑菇:'盒',小葱:'把',卷心菜:'颗',芹菜:'把',胡萝卜:'根',甜菜根:'个',牛奶:'瓶',酸奶:'杯',鸡蛋:'个',草莓:'盒',柠檬:'个',芝士:'片',土豆:'个',苹果:'个',香蕉:'根',玉米:'根',洋葱:'个',橙子:'个',西瓜:'个',梨:'个',香菇:'盒',葡萄:'串',红薯:'个',西红柿:'个',鸡胸肉:'块',鸡腿:'只',虾:'盒',牛肉:'盒',猪肉:'盒',排骨:'盒',小白菜:'把',白菜:'颗',豆腐:'盒',猪排:'块',带鱼:'条',鱼:'条',葱:'根',大蒜:'头',大葱:'根',生姜:'块',饺子:'袋',面包:'袋',鸡肉:'盒',水果:'袋',芒果:'个',秋葵:'盒',石榴:'个',菠萝:'个',猕猴桃:'个',无花果:'个'};
  Object.entries({'西红柿':'番茄','鲜牛奶':'牛奶','纯牛奶':'牛奶','土鸡蛋':'鸡蛋','西蓝花':'西兰花','红萝卜':'胡萝卜','蘑菇':'鲜蘑菇','胡罗卜':'胡萝卜','彩椒':'青椒','马铃薯':'土豆'}).forEach(([a,b])=>synonym.set(a,b));
  const canonical = s => synonym.get(s.trim()) || s.trim();
  const validDate = d => !!d && /^\d{4}-\d\d-\d\d$/.test(d) && Number.isFinite(Date.parse(d)) && plus(d,0)===d;
  const uid = () => globalThis.crypto?.randomUUID?.() || Date.now().toString(36)+Math.random().toString(36).slice(2);
  function batch(name, date, extra={}){
    name=canonical(name);
    return {id:uid(), name, qty:null,unit:units[name]||'份',zone:'冷藏',placed:date,expiry:'',review:'',source:'手动',...extra};
  }
  function state(b,today) {
    const age = validDate(b.placed) ? days(b.placed,today) : null;
    const rule = b.zone==='冷藏' && !b.cut && ruleMap.get(canonical(b.name));
    let yellow='',red='',basis='暂无适用规则',method='none';
    if(validDate(b.expiry)){
      method='package';basis='按包装日期提醒'; yellow=plus(b.expiry,-2); red=plus(b.expiry,-1);
    } else if(rule && age!==null) {
      method='days';basis='按存放时间提醒';
      yellow=plus(b.placed,rule.yellow_after_days);red=plus(b.placed,rule.red_after_days);
    } else if(validDate(b.review)) {
      method='custom';basis='按自选检查日提醒';red=b.review;yellow=plus(red,-1);
    } else if(age===null) basis='放入日期待补';
    const color=!red?'gray':today>=red?'red':today>=yellow?'yellow':'green';
    let label=labels[color];
    if(color==='red'&&method==='custom')label='到检查日';
    if(method==='package'&&today>b.expiry)label='已过标注日';
    return {age,ageText:age===null?'放入日待补':age===0?'今天放入':'已放 '+age+' 天',color,label,method,basis,red,yellow};
  }
  function sorted(items,today){
    const order=['red','yellow','green','gray'];
    const info=new Map(items.map(i=>[i.id,state(i,today)]));
    return [...items].sort((a,b)=>{
      const x=info.get(a.id),y=info.get(b.id);
      return order.indexOf(x.color)-order.indexOf(y.color)||x.red.localeCompare(y.red)||(a.placed||'z').localeCompare(b.placed||'z');
    });
  }
  function seeds(today){
    return [['菠菜',1,'把',-2],['番茄',3,'个',-2],['西兰花',1,'颗',-1],['牛奶',2,'瓶',-1,5],['胡萝卜',2,'根',-3],['鸡蛋',6,'个',-2,9]]
      .map(([name,qty,unit,delta,end])=>batch(name,plus(today,delta),{qty,unit,expiry:end?plus(today,end):'',source:'示例'}));
  }
  function eligible(items,prefs,date,history={},preview=false){
    if(prefs.mode==='off')return [];
    return sorted(items,date).filter(item=>{
      const s=state(item,date),key=item.id;
      if(!['yellow','red'].includes(s.color))return false;
      if(item.snooze&&item.snooze>=date)return item.snooze===date;
      if(prefs.mode!=='both'&&prefs.mode!==s.color)return false;
      const sent=history[key];
      return preview||!sent||sent.stage!==s.color||sent.since!==s[s.color]||(s.color==='red'&&prefs.daily&&sent.date!==date);
    });
  }
  return {dateString,plus,days,shortDate,titleDate,labels,ruleMap,units,canonical,batch,state,sorted,seeds,uid,validDate,eligible};
})();
