const $=id=>document.getElementById(id);
const fmt=n=>'NPR '+n.toLocaleString('en-IN',{minimumFractionDigits:2,maximumFractionDigits:2});
const now=new Date(), today=new Date(now-now.getTimezoneOffset()*6e4).toISOString().slice(0,10);
$('date').value=$('day').value=today; $('month').value=today.slice(0,7);
let items=[], editing=null, db=null, base='', tab='All expenses', view='Dashboard', mode='Expense vs income', real=null, rules=[], filling=false;
let cats=[['Food',15000],['Transportation',5000],['Rent',20000],['Utilities',5000],['Gym',3000],['Medicine',4000],['Other',5000]].map(([name,limit])=>({name,limit}));
function bs(d){
  try{const lib=window.NepaliDate, N=lib.default||lib, [y,m,dd]=d.split('-').map(Number);return new N(new Date(y,m-1,dd)).format('D MMMM YYYY','en')+' BS'}catch(e){return ''}
}
const showBS=()=>$('bsdate').textContent=bs($('date').value);
function el(tag,text,cls){const e=document.createElement(tag);e.textContent=text;if(cls)e.className=cls;return e}
const kind=x=>x.type||'Expense';
const catOf=x=>kind(x)==='Expense'&&x.cat==='Transport'?'Transportation':x.cat;
const sum=a=>a.reduce((s,x)=>s+x.amount,0);
const inMonth=m=>items.filter(x=>!m||x.date.startsWith(m));
const spentIn=(m,c)=>sum(inMonth(m).filter(x=>kind(x)==='Expense'&&catOf(x)===c));
const limitOf=c=>(cats.find(k=>k.name===c)||{}).limit||0;
const names=()=>[...new Set([...cats.map(c=>c.name),...items.filter(x=>kind(x)==='Expense').map(catOf)])];
function setCats(keep){
  const list=$('type').value==='Income'?['Salary','Business','Freelance','Interest','Gift','Other']:names();
  const v=keep||$('cat').value;
  $('cat').replaceChildren(...list.map(c=>el('option',c)));
  if(list.includes(v))$('cat').value=v;
}
function entry(x){
  const row=el('div','','row'), info=el('div','');
  info.append(el('div',x.desc),el('div',x.date+(bs(x.date)?' ('+bs(x.date)+')':'')+' · '+catOf(x)+' · '+x.pay,'mute'));
  const edit=el('button','Edit'), del=el('button','Delete');
  edit.type=del.type='button';
  edit.onclick=()=>{show('Add');editing=x.id;$('repeat').checked=false;$('replabel').style.visibility='hidden';$('type').value=kind(x);setCats(catOf(x));['date','amount','desc','pay'].forEach(k=>$(k).value=x[k]);$('save').textContent='Save changes';$('form').scrollIntoView()};
  del.onclick=async()=>{
    if(real)return;
    if(del.textContent==='Delete'){del.textContent='Confirm?';return}
    try{if(db)await db.doc(base+x.id).delete();items=items.filter(y=>y.id!==x.id);render()}
    catch(e){$('status').textContent='Could not delete. Please try again.'}
  };
  row.append(info,el('strong',fmt(x.amount)),edit,del);
  return row;
}
function catRow(c,spent,limit){
  const over=limit&&spent>limit, box=el('div','','row'), info=el('div','');
  info.append(el('div',c),el('div',limit?'Limit '+fmt(limit)+(over?' · over by '+fmt(spent-limit):' · left '+fmt(limit-spent)):'No limit',over?'over':'mute'));
  box.append(info,el('strong',fmt(spent)));
  return box;
}
const COL=['#6d4aff','#0fa58a','#f0714f','#e9a820','#3b8eea','#d6529c','#7a8a99'];
function show(v){
  view=v;
  if(v==='Dashboard')setTimeout(render);
  document.querySelectorAll('[data-v]').forEach(e=>e.hidden=!e.dataset.v.includes(v));
  $('nav').replaceChildren(...['Dashboard','Add','Reports','Limits'].map(n=>{const b=el('button',n);b.type='button';b.setAttribute('aria-pressed',n===v);b.onclick=()=>{show(n);scrollTo(0,0)};return b}));
}
function ring(id,parts,label){
  let at=0;
  $(id).style.background=parts.length?'conic-gradient('+parts.map(([v,c])=>c+' '+at+'% '+(at+=v)+'%').join(',')+',var(--line) 0)':'var(--line)';
  $(id).firstChild.textContent=label;
}
function chart(months){
  const top=Math.max(1,...months.flatMap(x=>[x[1],x[2]]));
  const short=n=>n>=1e5?(n/1e5).toFixed(1)+'L':n>=1e3?Math.round(n/1e3)+'k':n;
  let g='<svg viewBox="0 0 600 220" role="img" aria-label="Income (green) and expense (orange) by month">';
  months.forEach(([d,i,e],n)=>{
    [[i,'#0fa58a',18],[e,'#f0714f',52]].forEach(([v,c,dx])=>{const h=v/top*165,x=n*100+dx;
      g+=`<rect x="${x}" y="${190-h}" width="30" height="${h}" rx="6" fill="${c}"><title>${fmt(v)}</title></rect>`+(v?`<text x="${x+15}" y="${184-h}" text-anchor="middle">${short(v)}</text>`:'')});
    g+=`<text x="${n*100+50}" y="210" text-anchor="middle">${d}</text>`;
  });
  $('trend').innerHTML=g+'</svg><div class="mute">Green: income · Orange: expense</div>';
}
function dashboard(inc,exp,month,period){
  const left=inc-exp, pct=(a,b)=>b?Math.round(a/b*100):0;
  $('kpis').replaceChildren(...[['Income',fmt(inc),'#0b7d69'],['Expense',fmt(exp),'#c14a2c'],[left<0?'Overspent':'Saved',fmt(Math.abs(left)),'#5b3bd9'],['Savings rate',inc?pct(left,inc)+'%':'—','#2563ab']].map(([n,v,c])=>{const k=el('div',n,'kpi');k.style.background=c;k.append(el('b',v));return k}));
  const flip=mode==='Income vs expense', r=flip?pct(inc,exp):pct(exp,inc), has=flip?exp:inc;
  $('mode').replaceChildren(...['Expense vs income','Income vs expense'].map(t=>{const b=el('button',t);b.type='button';b.setAttribute('aria-pressed',t===mode);b.onclick=()=>{mode=t;render()};return b}));
  ring('ratio',has&&r?[[Math.min(r,100),flip?'#0fa58a':'#f0714f']]:[],has?r+'%':'—');
  $('compare').replaceChildren(el('div',!has?'Add '+(flip?'an expense':'income')+' to see this ratio.':flip?'Income is '+(r/100).toFixed(2)+' times your expenses.':'You spent '+r+'% of your income.','mute'));
  const data=names().map(c=>[c,spentIn(period,c)]).filter(d=>d[1]).sort((a,b)=>b[1]-a[1]);
  const slices=data.length>7?[...data.slice(0,6),['Rest',data.slice(6).reduce((t,d)=>t+d[1],0)]]:data;
  ring('pie',slices.map(([c,v],n)=>[v/exp*100,COL[n]]),data.length?data.length+' cat.':'—');
  $('legend').replaceChildren(...slices.map(([c,v],n)=>{const d=el('div',c+' · '+fmt(v)+' ('+pct(v,exp)+'%)','mute'),i=el('i','','dot');i.style.background=COL[n];d.prepend(i);return d}));
  const near=cats.filter(c=>c.limit&&spentIn(month,c.name)>=c.limit*.8);
  $('alerts').hidden=!near.length||view!=='Dashboard';
  $('alerts').replaceChildren(el('h2','Budget alerts'),...near.map(c=>{const v=spentIn(month,c.name);return el('div',c.name+': '+Math.round(v/c.limit*100)+'% of limit used'+(v>c.limit?' (over)':''),v>c.limit?'over':'')}));
  $('budget').replaceChildren(...cats.filter(c=>c.limit).map(c=>{
    const v=spentIn(month,c.name), d=el('div',''), b=el('div','',v>c.limit?'bar out':'bar');
    b.style.width=Math.min(v/c.limit*100,100)+'%';
    d.append(el('div',c.name+' · '+pct(v,c.limit)+'% of '+fmt(c.limit)+(v>c.limit?' · over':''),v>c.limit?'over':'mute'),b);return d;
  }));
}
function showRules(){
  $('rules').replaceChildren(...(rules.length?rules.map(r=>{
    const row=el('div','','row'), b=el('button','Stop');b.type='button';
    b.onclick=async()=>{
      if(real)return;
      const next=rules.filter(k=>k.id!==r.id);
      try{if(db)await db.doc(base+'recurring').set({rules:next});rules=next;showRules()}
      catch(e){$('status').textContent='Could not stop that repeating entry.'}
    };
    const info=el('div',r.desc+' · '+r.type), amt=el('input',''), day=el('input',''), save=el('button','Save');
    amt.type=day.type='number';amt.min=.01;amt.step=.01;amt.value=r.amount;day.min=1;day.max=31;day.value=r.day;save.type='button';
    amt.setAttribute('aria-label','Amount');day.setAttribute('aria-label','Day of month');
    const a=el('label','Amount (NPR)','mute'), dl=el('label','Day of month','mute');a.append(amt);dl.append(day);info.append(a,dl);
    save.onclick=async()=>{
      const amount=Number(amt.value), n=Number(day.value);
      if(real||!(amount>0)||!Number.isInteger(n)||n<1||n>31){save.textContent='Check values';return}
      const next=rules.map(k=>k.id===r.id?{...k,amount,day:n}:k);
      try{if(db)await db.doc(base+'recurring').set({rules:next});rules=next;save.textContent='Saved'}
      catch(e){save.textContent='Try again'}
    };
    row.append(info,save,b);return row;
  }):[el('div','None yet. Tick “Repeat every month” when adding an entry.','mute')]));
}
async function fill(){
  if(filling||real)return;
  filling=true;
  try{
    let changed=false;const next=[];
    for(const r of rules){
      let last=r.last;
      for(;;){
        const [y,m]=last.split('-').map(Number);
        const month=new Date(Date.UTC(y,m,1)).toISOString().slice(0,7);
        const day=Math.min(r.day,new Date(Date.UTC(y,m+1,0)).getUTCDate());
        const date=month+'-'+String(day).padStart(2,'0');
        if(date>today)break;
        const id=r.id+'-'+month, x={type:r.type,date,amount:r.amount,desc:r.desc,cat:r.cat,pay:r.pay};
        if(db)await db.doc(base+id).set(x);
        else items.push({...x,id});
        last=month;changed=true;
      }
      next.push({...r,last});
    }
    if(changed){if(db)await db.doc(base+'recurring').set({rules:next});rules=next;render()}
  }catch(e){$('status').textContent='Could not add the repeating entries. Reload to try again.'}
  filling=false;
}
function render(){
  showBS();
  if(!$('rules').contains(document.activeElement))showRules();
  const m=$('month').value, shown=inMonth(m);
  const inc=sum(shown.filter(x=>kind(x)==='Income')), exp=sum(shown.filter(x=>kind(x)==='Expense')), left=inc-exp;
    dashboard(inc,exp,m||today.slice(0,7),m);
  $('tabs').replaceChildren(...['All expenses','By category','By date','Over limit','Income','Search'].map(t=>{
    const b=el('button',t);b.type='button';b.setAttribute('aria-pressed',t===tab);b.onclick=()=>{tab=t;render()};return b;
  }));
  $('day').hidden=tab!=='By date';
  $('search').hidden=tab!=='Search';
  const picked=$('scat').value, every=[...new Set([...names(),...items.map(catOf)])];
  $('scat').replaceChildren(...['All categories',...every].map(c=>el('option',c)));
  if(every.includes(picked))$('scat').value=picked;
  const newest=a=>a.sort((a,b)=>b.date.localeCompare(a.date));
  const month=m||today.slice(0,7), period=tab==='Over limit'?month:m;
  let rows,note;
  if(tab==='By category'||tab==='Over limit'){
    let data=names().map(c=>[c,spentIn(period,c),period?limitOf(c):0]).sort((a,b)=>b[1]-a[1]);
    if(tab==='Over limit')data=data.filter(d=>d[2]&&d[1]>d[2]);
    note=(period||'All time (limits are monthly, so not compared)')+' · highest first';
    rows=data.map(d=>catRow(...d));
  }else if(tab==='Search'){
    const from=$('from').value, to=$('to').value, w=$('word').value.trim().toLowerCase(), c=$('scat').value;
    const a=items.filter(x=>(!from||x.date>=from)&&(!to||x.date<=to)&&(!w||x.desc.toLowerCase().includes(w))&&(c==='All categories'||catOf(x)===c));
    note=a.length+' entries · expense '+fmt(sum(a.filter(x=>kind(x)==='Expense')))+' · income '+fmt(sum(a.filter(x=>kind(x)==='Income')));
    if(from&&to&&from>to)note='The From date is after the To date.';
    rows=newest(a).map(entry);
  }else{
    let a=tab==='By date'?items.filter(x=>x.date===$('day').value&&kind(x)==='Expense'):shown.filter(x=>kind(x)===(tab==='Income'?'Income':'Expense'));
    note=(tab==='By date'?$('day').value:m||'All time')+' · '+a.length+' entries · total '+fmt(sum(a));
    rows=newest(a).map(entry);
  }
  $('list').replaceChildren(el('div',note,'mute'),...(rows.length?rows:[el('div',tab==='Over limit'?'No category is over its limit.':'Nothing to show.','row mute')]));
  $('catlist').replaceChildren(...cats.map(c=>{
    const row=el('div','','row'), b=el('button','Edit'), d=el('button','Delete');b.type=d.type='button';
    b.onclick=()=>{renaming=c.name;$('cname').value=c.name;$('climit').value=c.limit;$('cname').focus()};
    d.hidden=c.name==='Other';
    d.onclick=()=>{if(d.textContent==='Delete'){d.textContent='Move to Other?';return}changeCat(c.name,'Other',null)};
    row.append(el('div',c.name+' · '+(c.limit?fmt(c.limit):'no limit')),b,d);return row;
  }));
  const [yy,mm]=month.split('-').map(Number);
  const months=[5,4,3,2,1,0].map(i=>{const d=new Date(Date.UTC(yy,mm-1-i,1)).toISOString().slice(0,7), a=inMonth(d);return [d,sum(a.filter(x=>kind(x)==='Income')),sum(a.filter(x=>kind(x)==='Expense'))]});
  chart(months);
  setCats();
}
$('date').onchange=showBS;
$('type').onchange=()=>setCats();
$('month').onchange=$('day').onchange=$('from').onchange=$('to').onchange=$('scat').onchange=$('word').oninput=render;
$('demo').onclick=()=>{
  if(real){items=real;real=null}else{
    real=items;items=[];
    for(let i=0;i<6;i++){const d=new Date(Date.UTC(now.getFullYear(),now.getMonth()-i,1)).toISOString().slice(0,8);
      [['Income','Salary',60000],['Expense','Rent',18000],['Expense','Food',12000+i*900],['Expense','Transportation',4000+i*300],['Expense','Gym',2500],['Expense','Medicine',i?1500:5200],['Expense','Utilities',3800]].forEach(([type,cat,amount],n)=>items.push({id:'s'+i+n,type,cat,amount,date:d+'01',desc:'Sample '+cat,pay:'Cash'}));}
  }
  $('demo').textContent=real?'Exit sample data':'Preview with sample data';
  $('save').disabled=$('csave').disabled=!!real;
  $('status').textContent=real?'Showing sample data. Nothing here is saved.':db?'Your entries are saved privately.':'Entries are not being saved.';
  render();
};
$('form').onsubmit=async e=>{
  e.preventDefault();
  const id=editing||'e'+Date.now()+Math.random().toString(36).slice(2,6);
  const x={type:$('type').value,date:$('date').value,amount:Number($('amount').value),desc:$('desc').value.trim(),cat:$('cat').value,pay:$('pay').value};
  $('save').disabled=true;
  try{
    if(db)await db.doc(base+id).set(x);
    items=items.filter(y=>y.id!==id).concat({...x,id});
    if(!editing&&$('repeat').checked){
      const next=[...rules,{id:'r'+id,type:x.type,cat:x.cat,amount:x.amount,desc:x.desc,pay:x.pay,day:Number(x.date.slice(8)),last:x.date.slice(0,7)}];
      if(db)await db.doc(base+'recurring').set({rules:next});
      rules=next;
    }
    $('repeat').checked=false;$('replabel').style.visibility='';
    editing=null;$('desc').value=$('amount').value='';$('save').textContent='Add entry';
    $('month').value=x.date.slice(0,7);
    const limit=limitOf(x.cat), spent=spentIn(x.date.slice(0,7),x.cat);
    $('warn').textContent=x.type==='Expense'&&limit&&spent>=limit*.8?(spent>limit?x.cat+' is over its monthly limit by '+fmt(spent-limit)+'.':x.cat+' has used '+Math.round(spent/limit*100)+'% of its monthly limit.'):'';
    render();fill();
  }catch(err){$('status').textContent='Could not save. Please try again.'}
  $('save').disabled=false;
};
let renaming=null;
async function changeCat(old,name,limit){
  if(real||$('csave').disabled)return false;
  $('csave').disabled=true;let ok=false;
  try{
    let next=cats.map(c=>({...c}));
    const i=next.findIndex(c=>c.name===old);
    if(limit===null){next.splice(i,1);if(!next.some(c=>c.name===name))next.push({name,limit:0})}
    else if(i<0)next.push({name,limit});
    else next[i]={name,limit};
    if(old&&old!==name){
      for(const x of items.filter(x=>kind(x)==='Expense'&&catOf(x)===old)){
        const {id,...data}={...x,cat:name};
        if(db)await db.doc(base+id).set(data);
        items=items.map(y=>y.id===id?{...data,id}:y);
      }
      const moved=rules.map(r=>r.type==='Expense'&&r.cat===old?{...r,cat:name}:r);
      if(db)await db.doc(base+'recurring').set({rules:moved});
      rules=moved;
    }
    if(db)await db.doc(base+'settings').set({cats:next});
    cats=next;ok=true;
  }catch(e){$('status').textContent='Could not finish the category change. Please try again.'}
  $('csave').disabled=false;render();
  return ok;
}
$('catform').onsubmit=async e=>{
  e.preventDefault();
  let name=$('cname').value.trim();
  if(!name)return;
  const match=cats.find(c=>c.name.toLowerCase()===name.toLowerCase());
  if(renaming&&match&&match.name!==renaming){$('status').textContent='That category name already exists.';return}
  if(!renaming&&match)name=match.name;
  const old=renaming||(match?match.name:null);
  if(renaming==='Other'&&name!=='Other'){$('status').textContent='“Other” cannot be renamed.';return}
  if(await changeCat(old,name,Number($('climit').value))){renaming=null;$('cname').value=$('climit').value=''}
};
const ready=()=>{$('save').disabled=$('csave').disabled=false};
function temporary(msg){db=null;$('status').textContent=msg;ready();render()}
(async()=>{
  const off='Saving is unavailable here. Entries will be lost when you close the page.';
  try{
    const d=window.claude&&await claude.use('db'), u=window.claude&&await claude.use('user');
    const uid=u&&await u.id();
    if(!d||!uid)return temporary(off);
    db=d;base='data/users/'+uid+'/';
    db.collection('data/users/'+uid).onSnapshot(s=>{
      const all=s.docs.map(doc=>({...doc.data(),id:doc.id}));
      const set=all.find(x=>x.id==='settings');if(set)cats=set.cats;
      const rec=all.find(x=>x.id==='recurring');rules=rec?rec.rules:[];
      const live=all.filter(x=>x.id!=='settings'&&x.id!=='recurring');if(real)real=live;else items=live;
      $('status').textContent='Your entries are saved privately.';
      if(!real)ready();render();
      if(!s.metadata?.fromCache)fill();
    },()=>{$('status').textContent='Could not load your entries. Reload to try again.'});
  }catch(e){temporary(off)}
})();
let pending=[];
function parseCSV(t){
  const rows=[];let row=[],v='',q=false;
  for(let i=0;i<t.length;i++){const c=t[i];
    if(q){if(c==='"'){if(t[i+1]==='"'){v+='"';i++}else q=false}else v+=c}
    else if(c==='"')q=true;
    else if(c===','){row.push(v);v=''}
    else if(c==='\n'){row.push(v.replace(/\r$/,''));rows.push(row);row=[];v=''}
    else v+=c;
  }
  if(v||row.length){row.push(v);rows.push(row)}
  return rows;
}
const key=x=>JSON.stringify([x.date,kind(x),catOf(x),x.desc,x.pay,x.amount]);
$('file').onchange=async()=>{
  const f=$('file').files[0];$('imp').hidden=true;pending=[];
  if(!f||real||$('save').disabled){$('csvmsg').textContent='Import is not available while loading or showing sample data.';return}
  const have={};items.forEach(x=>have[key(x)]=(have[key(x)]||0)+1);
  let bad=0,dup=0;
  for(const r of parseCSV((await f.text()).replace(/^\ufeff/,'')).slice(1)){
    const [date,type,cat,d,pay,a]=r, desc=(d||'').replace(/^'(?=[=+\-@])/,''), amount=Number(a);
    if(!/^\d{4}-\d{2}-\d{2}$/.test(date)||!['Income','Expense'].includes(type)||!cat||!desc||!(amount>0)){bad++;continue}
    const x={type,date,amount,desc,cat,pay};
    if(have[key(x)]){have[key(x)]--;dup++}else pending.push(x);
  }
  $('csvmsg').textContent=pending.length+' new, '+dup+' already saved, '+bad+' unreadable.';
  $('imp').textContent='Import '+pending.length+' records';$('imp').hidden=!pending.length;
};
$('imp').onclick=async()=>{
  if(real)return;
  $('imp').disabled=true;let done=0;
  try{
    for(const x of pending){
      const id='i'+Date.now()+'-'+done;
      if(db)await db.doc(base+id).set(x);
      items=items.filter(y=>y.id!==id).concat({...x,id});done++;
    }
    $('csvmsg').textContent=done+' records imported.';$('imp').hidden=true;
  }catch(e){$('csvmsg').textContent=done+' imported before an error. Choose the file again to add the rest.';$('imp').hidden=true}
  pending=[];$('file').value='';$('imp').disabled=false;render();
};
show(view);render();
(async()=>{
  const dl=window.claude&&await claude.use('downloads');
  if(!dl)return;
  $('csv').hidden=false;
  $('csv').onclick=async()=>{
    const list=real||items;
    if(!list.length){$('csvmsg').textContent='There are no records to download yet.';return}
    const q=v=>{let t=String(v);if(/^[=+\-@]/.test(t))t="'"+t;return '"'+t.replace(/"/g,'""')+'"'};
    const lines=[['Date','Type','Category','Description','Payment method','Amount (NPR)'],...[...list].sort((a,b)=>a.date.localeCompare(b.date)).map(x=>[x.date,kind(x),catOf(x),x.desc,x.pay,x.amount])];
    try{await dl.save({filename:'records-'+today+'.csv',data:'\ufeff'+lines.map(r=>r.map(q).join(',')).join('\r\n')});$('csvmsg').textContent='Download saved.'}
    catch(e){$('csvmsg').textContent='The file was not downloaded. Tap the button to try again.'}
  };
})();
