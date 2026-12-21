'use strict';
const $=s=>document.querySelector(s), key="novel-lab.v1", esc=s=>String(s??'').replace(/[&<>"']/g,t=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[t]));
const num=n=>String(n).padStart(2,'0'), nid=()=>crypto.randomUUID(), now=()=>new Date().toISOString();
let db={v:1,entries:[]}, badStore=false;
try{let data=localStorage.getItem(key); if(data)db=valid(JSON.parse(data))}catch{badStore=true;warn()}
function warn(){ $('#state').textContent='未写入，请导出';$('#state').classList.add('warn') }
let timer;
function toast(t){clearTimeout(timer);$('#toast').textContent=t;timer=setTimeout(()=>$('#toast').textContent='',3300)}
function save(){
 try{if(badStore)throw Error();localStorage.setItem(key,JSON.stringify(db));$('#state').textContent='已存本机';$('#state').classList.remove('warn')}
 catch{warn();toast('本机存储不可用，请导出备份')}
}
function find(id){return db.entries.find(e=>e.id===id)||{}}
function put(id,data){let e=find(id);if(!e.id){e.id=id;db.entries.unshift(e)}Object.assign(e,data,{updated:now()});save()}
function valid(x){
 if(x?.v!==1||!Array.isArray(x.entries)||x.entries.length>4000)throw Error('请使用本站导出的 JSON 文件');
 const ids=new Set(),fields='id kind title node body status updated score tags model input output seconds cost material aim result day url'.split(' ');
 for(const e of x.entries){
 if(!e||typeof e!=='object'||!(/^[a-zA-Z0-9_-]{1,90}$/.test(e.id||''))||ids.has(e.id)||!['note','trial','pick','source'].includes(e.kind)||!nodes.some(n=>n[0]===e.node)||Object.keys(e).some(k=>!fields.includes(k)||typeof e[k]!=='string')||(e.url&&!safe(e.url)))throw Error('记录不完整或格式不符，原数据未变动。');
 ids.add(e.id)}
 return x
}
function safe(t){try{return /^https?:$/.test(new URL(t).protocol)}catch{return false}}
function ext(url,label){return safe(url)?`<a href="${esc(url)}" target="_blank" rel="noopener noreferrer">${esc(label)} ↗</a>`:esc(label)}
function options(arr,v){return arr.map(([id,t])=>`<option value="${esc(id)}" ${v===id?'selected':''}>${esc(t)}</option>`).join('')}
function sidebar(title,arr,v,info=''){
 return `<select class="mobile" id="jump" aria-label="${title}">${options(arr,v)}</select><aside><div class="kicker">${title}</div>${arr.map(([id,t],i)=>`<a href="#${id}" ${v===id?'aria-current="page"':''}><b>${num(i+1)}</b>${esc(t)}</a>`).join('')}${info?`<hr><div class="muted">${info}</div>`:''}</aside>`
}
function layout(side,html){$('#content').innerHTML=`<div class="layout">${side}<main>${html}</main></div>`}
function note(id,title,node){
 let e=find('n_'+id);
 return `<section class="note"><div class="flex"><h3>我的批注</h3><small>随写随存 · 仅此浏览器</small></div><textarea aria-label="我的批注" placeholder="哪一点想保留？有什么反例？" data-note="n_${id}" data-title="${esc(title)}" data-node="${node}">${esc(e.body)}</textarea><div class="actions"><button data-go="new" data-node="${node}">＋ 据此设计实验</button><a href="#journal">查阅日志</a></div></section>`
}
function ref(k,detail=false){
 const [title,url,type,hint,pdf,doi]=refs[k];
 return `<div class="row">${ext(url,title)}${pdf?'　'+ext(pdf,'PDF'):''} ${doi?ext('https://doi.org/'+doi,'DOI'):''}<div class="muted">${esc(type)}　${esc(hint)}</div>${detail?`<div class="actions"><button data-go="refnote" data-id="${k}">${find('n_ref'+k).body?'查看批注':'加批注'}</button><button data-go="new" data-source="${k}">设计实验</button></div>`:''}</div>`
}
function flow(i){
 const [id,label,title,past,plan,sample,exp,ks]=nodes[i];
 const list=nodes.map(n=>['flow/'+n[0],n[1]]);
 const n=nodes[i+1];
 layout(sidebar('流程目录',list,'flow/'+id,'试行版 · 10 个节点<br>批注与实验独立保留。'),`<div class="${i?'':'opening'}"><div><div class="kicker">手记 ${num(i+1)} / 10　·　${label}</div><h2>${title}</h2><p class="lead">${past}</p></div>${i?'':'<img src="cover.svg" alt="书页间飞起三只纸鸟">'}</div>
 ${i===0?'<p class="bookentry"><a href="#books">新读 · 九书拆解与跨章发现 →</a>　<a href="#books/test">七种索引实测</a></p>':''}<section class="remark"><h3>当前建议</h3><p>${plan}</p></section>
 <h3>拆开来看</h3><p>${sample}</p><div class="callout"><h3>可以怎么试</h3>${exp}<div class="actions"><button class="primary" data-go="new" data-node="${id}" data-example="yes">用此方案建实验</button><a href="#lab">看同题对照 →</a></div></div>
 <details ${i===0?'open':''}><summary>资料与依据 · ${ks.split(' ').length} 份</summary>${ks.split(' ').map(k=>ref(k)).join('')}</details>
 ${note('flow'+id,label,id)}<hr><div class="flex">${i?`<a href="#flow/${nodes[i-1][0]}">← ${nodes[i-1][1]}</a>`:'<a href="#sources">全部资料 ↗</a>'}${n?`<a href="#flow/${n[0]}">下一节　${n[1]} →</a>`:'<a href="#journal">打开日志 →</a>'}</div>`)
}
const tests=[
 ['water','停水 · 自由构思',[0,2]],['angles','停水 · 指定角度',[1,3]],['queue','停水 · 倒推排队',[4,5]],['intent','停水 · 提前介入',[6,7]],['noise','停水 · 夹带旧例',[8,9]],['photo','婚宴 · 自由构思',[10,12]],['tension','婚宴 · 利益相反',[11,13]]
];
const results=['自由组两边都给足了数量。鱼缸、火灾和获救的猫解释了第一次倒水，仍要追问下一户为什么愿意等。','按六个角度出题，能看见利益和人情。但模型也会为了凑齐规则漏洞而编造合同条款。','将队首动作写进要求后，两组共 12 条都出现“排队”二字，自由组为 6 条。动作更具体，也出现了用荒唐原理强行补因果的情况。','预置藏水和当众改口后，出现了“为掩盖存水而搬出存水”的矛盾。提前给偏好不等于替模型填好每一步。','放入无关兰花旧例，12 条都没有复述“兰花”。只说明这次没出现这个词，无法推断旧例对判断没有影响。','自由组常从出丑、撞见尴尬场面入手。一组返回末条少了一个英文引号，展示时仅补上引号。','增加一方要删、一方要冲印后，12 条都给出相反用途。是否真有双方都想要的理由，仍需逐条看。一个有趣的分歧是提裙摆的照片，司仪担心流程失误，老板想用来宣传。'];
const marks=['想展开','有疑问','不想看'];
let blind=true,chosen=0,mode='all',sourceMode='all',query='',logQuery='';
function pickid(i,j){return 'p_'+i+'_'+j}
function cards(){
 let arr=tests[chosen][2].flatMap(i=>runs[i].ideas.map((body,j)=>({i,j,body,id:pickid(i,j)})));
 if(blind)arr.sort((a,b)=>Math.sin((a.i*7+a.j)*85+73)-Math.sin((b.i*7+b.j)*85+73));
 return arr.map(({i,j,body,id},p)=>{
 const e=find(id);if(mode==='marked'&&!e.score)return '';if(mode==='unmarked'&&e.score)return '';
 return `<section class="idea"><div class="flex"><span class="num">No. ${num(p+1)}</span><small>${blind?'来源已隐藏':esc(runs[i].model)+' · '+(j+1)}</small></div><p>${esc(body)}</p><div class="actions">${marks.map(m=>`<button data-go="vote" data-id="${id}" data-mark="${m}" aria-pressed="${e.score===m}">${m}</button>`).join('')}</div><details ${e.body?'open':''}><summary>多维标记与批注</summary>${tagbuttons(id,e)}<input aria-label="候选批注" data-note="${id}" data-title="${esc(body)}" data-node="options" placeholder="记一句理由" value="${esc(e.body)}"></details></section>`}).join('')||'<p>此条件下没有方案。</p>'
}
function counts(){const items=tests[chosen][2].flatMap(i=>runs[i].ideas.map((_,j)=>find(pickid(i,j))));
 return marks.map(m=>m+' '+items.filter(e=>e.score===m).length).join('　')+'　未选 '+items.filter(e=>!e.score).length}
function lab(i){
 chosen=i;const [id,name,pair]=tests[i],data=pair.map(t=>runs[t]);let topic=data[0].prompt.split('给六个')[0];
 layout(sidebar('同题对照',tests.map(t=>['lab/'+t[0],t[1]]),'lab/'+id,'两道独立虚构题<br>每组 2 个模型 × 6 条<br>每种条件各一次'),`<div class="kicker">构思实验　/　${name}</div><h2>${i>4?'婚宴上，只能删一张照片':'最后一桶水，倒在哪儿？'}</h2><p class="lead">${esc(topic)}</p><div class="line"><a href="#journal/summary">查看跨组对照</a>　原始构思可能荒诞或有事实错误，仅作小说研究，勿照做。选择只用于个人记录，可再次点击取消。</div>
 <div class="sticky"><div class="flex"><button class="primary" data-go="blind">${blind?'揭示模型与提示词':'隐藏模型并混排'}</button><div class="choose"><select id="mode" aria-label="筛选候选">${options([['all','全部方案'],['marked','已选择'],['unmarked','未选择']],mode)}</select><button data-go="evaluate">评价本组</button></div></div><small id="counts">${counts()}</small></div>
 ${blind?'':`<div class="remark">${results[i]}<div class="scroll"><table><tr><th>模型</th><th>输入</th><th>输出</th><th>秒</th><th>想展开</th></tr>${data.map(r=>`<tr><td>${r.model}</td><td>${r.ip}</td><td>${r.op}</td><td>${r.time}</td><td>${r.ideas.filter((_,j)=>find(pickid(r.id,j)).score===marks[0]).length}/6</td></tr>`).join('')}</table></div><details><summary>发出的提示词与参数</summary><p class="raw">${esc(data[0].prompt)}</p><p class="muted">两模型同提示，单轮，无历史。thinking disabled，JSON，max_tokens 1400。停水的两组偏好和婚宴偏好均由实验者模拟。限字要求未作截断。</p></details></div>`}
 <div class="grid" id="cards">${cards()}</div><hr><div class="flex"><button data-go="evaluate">记录本组实验评价</button> <a href="#journal/summary">跨组对照</a><a href="#lab/${tests[(i+1)%tests.length][0]}">换一组 →</a></div>
 ${note('lab'+id,name,'options')}`)
}
const lists=[['all','全部记录'],['summary','对照与标记'],['trial','个人实验'],['pick','候选判断'],['note','手记批注'],['source','自存资料'],['costs','调用明细']];
function logs(tab){
 if(tab==='summary')return overview();
 if(tab==='costs')return `<div class="tally"><span><b class="stat">14</b>调用</span><span><b class="stat">84</b>构思</span><span><b class="stat">6498</b>tokens</span></div><p>两题各条件只跑一次。耗时为单次成功请求的往返时间，部分并发。未收到回执的中断请求无法计量，金额以供应商为准。数据只含本组构思调用。</p><div class="scroll"><table><tr><th>条件</th><th>模型</th><th>输入</th><th>输出</th><th>秒</th></tr>${tests.map(([k,n,ids])=>ids.map(id=>{const r=runs[id];return `<tr><td><a href="#lab/${k}">${n}</a></td><td>${r.model}</td><td>${r.ip}</td><td>${r.op}</td><td>${r.time}</td></tr>`}).join('')).join('')}<tr><th>合计</th><td></td><td>2411</td><td>4087</td><td>56.92</td></tr></table></div><p class="line">婚宴自由组 Pro 的末项缺结束引号，补齐后可读，未重写文字。组内用固定顺序混排，可切换来源。每次返回原样保留，包括没有遵守限字的条目。</p>`;
 const entries=db.entries.filter(e=>(tab==='all'||e.kind===tab)&&(e.kind==='trial'||e.kind==='source'||e.body||e.tags||e.score)&&Object.values(e).join(' ').toLowerCase().includes(logQuery.toLowerCase())).sort((a,b)=>String(b.updated).localeCompare(String(a.updated)));
 return entries.map(e=>`<div class="row"><small>${esc(e.day||e.updated?.slice(0,10))}　${esc(nodes.find(n=>n[0]===e.node)?.[1])}　${esc([e.status||e.score,e.tags].filter(Boolean).join(' · '))}</small><h3>${e.url?ext(e.url,e.title):esc(e.title)}</h3>${['aim','material','body','result'].map((k,i)=>e[k]?`<p class="raw">${['假设 · ','输入 · ','','结果 · '][i]}${esc(e[k])}</p>`:'').join('')}<p class="muted">${['model','input','output','seconds','cost'].map((k,i)=>e[k]?['','输入 ','输出 ','秒 ','费用 '][i]+esc(e[k]):'').filter(Boolean).join('　')}</p><div class="actions"><button data-go="edit" data-id="${esc(e.id)}">编辑</button><button data-go="delete" data-id="${esc(e.id)}">删除</button></div></div>`).join('')||'<p class="callout">暂时没有匹配的记录。可以先到同题实验里标记一条，也可以直接新建实验。</p>'
}
function journal(tab){
 layout(sidebar('记录分类',lists.map(([k,t])=>['journal/'+k,t]),'journal/'+tab,'仅存当前浏览器<br>定期导出可带走记录。'),`<div class="flex"><h2>${tab==='costs'?'模型调用明细':tab==='summary'?'对照与标记':'实验日志'}</h2><button data-go="new" class="primary">＋ 新建实验</button></div>${['summary','costs'].includes(tab)?'':`<p class="muted">标记、批注、个人实验与公开示例分开存放。查看 <a href="#journal/costs">14 次调用的用量</a> 或 <a href="#journal/summary">跨组对照与标记</a>。</p><input type="search" id="logq" class="spaced" placeholder="搜标题、方法、判断、模型…" aria-label="搜索记录" value="${esc(logQuery)}">`}<div id="logs">${logs(tab)}</div>`)
}
function srcRows(){
 let ids=Object.keys(refs).filter(k=>(sourceMode==='all'||(sourceMode==='hand'?guides[k]:nodes.find(n=>n[0]===sourceMode)?.[7].split(' ').includes(k)))&&[...refs[k],k].join(' ').toLowerCase().includes(query.toLowerCase()));
 return `<p class="line">找到 ${ids.length} 份</p>`+ids.map(k=>ref(k,true)).join('')
}
function sources(v){
 sourceMode=v;
 layout(sidebar('资料分组',[['sources/all','全部资料'],['sources/hand','网文手册'],...nodes.map(n=>['sources/'+n[0],n[1]])],'sources/'+v),`<div class="flex"><h2>${v==='hand'?'Webnovel Handbook':'资料索引'}</h2><button data-go="source">＋ 收录链接</button></div><p>${v==='hand'?'这 15 篇按问题取用。先看 107 决定给模型带什么，34 和 112 用于选题，117 和 122 管场面，41 和 42 处理反馈。手册提供操作建议，不能证明平台偏好。':'点击标题查看原文。项目说明、研究结果与平台规定分开读。手记是本次整理的快照。'} 自存资料见<a href="#journal/source">日志</a>。</p><input type="search" id="srcq" aria-label="搜索资料" placeholder="搜索喜剧、手册编号、投稿、项目名…" value="${esc(query)}" class="spaced"><div id="refs">${srcRows()}</div>`)
}
let view,section;
function render(){
 const [page,sub]=location.hash.slice(1).split('/');
 view=['lab','journal','sources','books'].includes(page)?page:'flow';section=sub;
 document.querySelectorAll('nav a').forEach(a=>{if(a.hash==='#'+view)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current')});
 if(view==='books')readBooks(sub);
 else if(view==='lab')lab(Math.max(0,tests.findIndex(t=>t[0]===sub)));
 else if(view==='journal')journal(lists.some(l=>l[0]===sub)?sub:'all');
 else if(view==='sources')sources(['hand',...nodes.map(n=>n[0])].includes(sub)?sub:'all');
 else flow(Math.max(0,nodes.findIndex(n=>n[0]===sub)))
}
const modal=$('#modal');
function popup(html){$('#inside').innerHTML=html;modal.showModal();modal.scrollTop=0}
function field(label,k,v,type='text',req=''){
 return `<label>${label}${type==='area'?`<textarea name="${k}" ${req}>${esc(v)}</textarea>`:`<input type="${type}" name="${k}" ${type==='number'?'min="0" step="any"':''} value="${esc(v)}" ${req}>`}</label>`
}
function edit(e){
 let trial=e.kind==='trial',source=e.kind==='source';
 popup(`<h2>${trial?'实验记录':source?'收录资料':'编辑批注'}</h2><form id="editor">${field('名称','title',e.title,'text','required')}<label>所属节点<select name="node">${options(nodes,e.node)}</select></label>${source?field('原文网址','url',e.url,'url','required'):''}
 ${trial?`<div class="split"><label>采用判断<select name="status">${options(['待验证','在试','保留','搁置','放弃','证据不足'].map(s=>[s,s]),e.status)}</select></label>${field('实验日期','day',e.day||new Date().toLocaleDateString('sv-SE'),'date')}</div>${field('想验证什么 · 比较哪两种做法','aim',e.aim,'area')}${field('实际材料、提示词或版本','material',e.material,'area')}${field('方法与模型','model',e.model)}<div class="split">${field('输入 token','input',e.input,'number')}${field('输出 token','output',e.output,'number')}${field('耗时（秒）','seconds',e.seconds,'number')}${field('其他成本（自填单位）','cost',e.cost)}</div>${field('观察结果与外部反馈','result',e.result,'area')}`:''}
 ${e.kind==='pick'?`<label>判断<select name="score">${options(['',...marks].map(s=>[s,s||'不选择']),e.score)}</select></label>`:''}
 ${field(trial?'我的评价、保留理由与下一步':'批注','body',e.body,'area')}<div class="actions"><button class="primary" type="submit">保存记录</button><button type="button" data-go="close">取消</button></div></form>`);
 $('#editor').onsubmit=ev=>{ev.preventDefault();let obj=Object.fromEntries(new FormData(ev.target));if(!obj.title.trim()||(source&&!safe(obj.url))){alert('请检查名称或网址，链接限 HTTP 或 HTTPS。');return}put(e.id||nid(),{kind:e.kind,...obj});modal.close();render();toast('记录已保存至日志')}
}
function backup(){
 const url=URL.createObjectURL(new Blob([JSON.stringify(db,null,2)],{type:'application/json'}));const a=document.createElement('a');a.href=url;a.download='小说工作流-个人记录-'+new Date().toLocaleDateString('sv-SE')+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),5000)
}
function importer(){
 popup(`<h2>导入个人记录</h2><p>本站 JSON 备份按编号合并。相同记录跳过，冲突版本另存到日志，现有批注保留。TXT 或 Markdown 作为一份新资料导入。</p><label>本地文件 · 最大 3 MB<input type="file" id="file" accept=".json,.md,.txt"></label><p>也可以粘贴笔记或 JSON 备份</p><textarea id="paste" aria-label="粘贴内容"></textarea><div class="actions"><button class="primary" id="check">预览导入</button></div><div id="preview" class="spaced" role="status"></div>`);
 const prev=$('#preview');
 $('#paste').oninput=$('#file').onchange=()=>prev.replaceChildren();
 $('#check').onclick=async()=>{
 try{
 const f=$('#file').files[0];if(f?.size>3145728)throw Error('文件超过 3 MB。');
 const s=(f?await f.text():$('#paste').value).trim();
 if(!s||s.length>3145728)throw Error('请选择文件或粘贴有效内容。');
 const incoming=f?/\.json$/i.test(f.name):/^[{[]/.test(s);
 let values=incoming?valid(JSON.parse(s)).entries:[{kind:'source',id:nid(),node:'library',title:f?.name||s.slice(0,24),body:s,updated:now()}];
 let add=[],skip=0,conflict=0;
 const sig=e=>JSON.stringify(Object.entries(e).filter(([k])=>k!=='id').sort());
 const known=new Set(db.entries.map(sig));
 for(const e of values){
 const old=find(e.id);
 if(known.has(sig(e))){skip++;continue}
 if(old.id){conflict++;add.push({...e,id:nid()})}else add.push(e)
 }
 if(db.entries.length+add.length>4000)throw Error('总记录数超过 4000。');
 prev.innerHTML=`新增 ${add.length} 条，其中冲突另存 ${conflict} 条。跳过 ${skip} 条。<p class="muted">${esc(add.slice(0,3).map(e=>e.title).join(' · ').slice(0,150))}</p>${add.length?'<button class="primary" id="apply">确认合并</button>':''}`;
 if(add.length)$('#apply').onclick=()=>{db.entries.unshift(...add);save();modal.close();logQuery='';location.hash='journal';render();toast('已合并 '+add.length+' 条')}
 }catch(err){prev.textContent='无法导入。'+err.message}
 }
}
document.addEventListener('click',ev=>{
 const el=ev.target.closest('[data-go]');if(!el)return;const {go,id,node,source,example,mark}=el.dataset;
 if(go==='export')backup();
 if(go==='import')importer();
 if(go==='close')modal.close();
 if(go==='blind'){blind=!blind;render()}
 if(go==='filtertag'){filterAxis=mark;$('#compare').innerHTML=compare()}
 if(go==='tag'){
 const [,i,j]=id.split('_'),tags=new Set(tagset(find(id)));
 if(tags.has(mark))tags.delete(mark);else tags.add(mark);
 put(id,{kind:'pick',node:'options',title:runs[i].ideas[j],tags:[...tags].join('|')});
 el.setAttribute('aria-pressed',tags.has(mark));if(view==='journal')$('#compare').innerHTML=compare()
 }
 if(go==='vote'){
 const [,i,j]=id.split('_');put(id,{kind:'pick',node:'options',title:runs[i].ideas[j],score:find(id).score===mark?'':mark});
 if(mode==='all')el.parentElement.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.mark===find(id).score));
 else $('#cards').innerHTML=cards();$('#counts').textContent=counts()
 }
 if(go==='source')edit({kind:'source',node:'library'});
 if(go==='edit')edit(find(id));
 if(go==='delete'&&confirm('从本机日志中删除这条记录？')){db.entries=db.entries.filter(e=>e.id!==id);save();render()}
 if(go==='new'){
 const n=nodes.find(n=>n[0]===node)||nodes.find(n=>n[7].split(' ').includes(source))||nodes[0];
 edit({kind:'trial',node:n[0],title:source?refs[source][0]:example?n[1]+'对照':'',aim:example?n[6]:'',material:source?refs[source][1]:find('n_flow'+n[0]).body||''})
 }
 if(go==='evaluate'){
 const [code,name,ids]=tests[chosen],id='test_'+code;let a=ids.map(i=>runs[i]);let sum=k=>a.reduce((s,x)=>s+x[k],0);
 edit({kind:'trial',node:'options',id,title:name,model:blind?'双模型 · 来源隐藏':a.map(x=>x.model).join(' / '),aim:'哪些想继续发展？哪些只是换了名词？',material:blind?name:a[0].prompt,input:sum('ip'),output:sum('op'),seconds:sum('time').toFixed(2),result:counts()+'（本次记录时）',...find(id)})
 }
 if(go==='refnote')popup(`<h3>${esc(refs[id][0])}</h3>`+note('ref'+id,refs[id][0],nodes.find(n=>n[7].split(' ').includes(id))?.[0]||'library'))
});
document.addEventListener('input',e=>{
 const t=e.target,d=t.dataset;
 if(d.note)put(d.note,{kind:d.note.startsWith('p_')?'pick':'note',node:d.node,title:d.title,body:t.value});
 if(t.id==='srcq'){query=t.value;$('#refs').innerHTML=srcRows()}
 if(t.id==='logq'){logQuery=t.value;$('#logs').innerHTML=logs(section||'all')}
});
document.addEventListener('change',e=>{
 if(e.target.id==='jump')location.hash=e.target.value;
 if(e.target.id==='mode'){mode=e.target.value;$('#cards').innerHTML=cards()}
});
$('#up').onclick=e=>{e.preventDefault();window.scrollTo(0,0)};
window.addEventListener('hashchange',()=>{modal.close();mode='all';logQuery=query='';render();window.scrollTo(0,0)});
window.addEventListener('storage',e=>{if(e.key===key&&e.newValue){try{db=valid(JSON.parse(e.newValue));toast('另一窗口更新了记录，刷新可查看')}catch{warn()}}});
const axes=['有真难点','人情有分量','好笑','出乎意料','因果待补'];
function tagset(e){return (e.tags||'').split('|').filter(Boolean)}
function tagbuttons(id,e){return `<div class="actions">${axes.map(m=>`<button data-go="tag" data-id="${id}" data-mark="${m}" aria-pressed="${tagset(e).includes(m)}">${m}</button>`).join('')}</div>`}
let filterAxis='';
function compare(){
 let all=tests.flatMap(([id,title,pair])=>pair.flatMap(i=>runs[i].ideas.map((s,j)=>({s,title,id,k:pickid(i,j),e:find(pickid(i,j))}))));
 let values=all.filter(({e})=>filterAxis?tagset(e).includes(filterAxis)||e.score===filterAxis:e.score||e.tags||e.body);
 return `<h3>按自己的判断找回方案</h3><div class="actions">${['',...axes,...marks].map(m=>`<button data-go="filtertag" data-mark="${m}" aria-pressed="${m===filterAxis}">${m||'已记录'} ${all.filter(({e})=>m?tagset(e).includes(m)||e.score===m:e.score||e.tags||e.body).length}</button>`).join('')}</div><p class="line">同一条可以有多个长处。打开同题实验的“多维标记与批注”添加，所有标签均由你决定。</p>`+
 values.map(({s,e,k,title,id})=>`<div class="row"><p><a href="#lab/${id}">${title}</a>　${esc(e.score)}　${esc(tagset(e).join(' · '))}</p><p>${esc(s)}</p><p class="muted">${esc(e.body)}</p>${tagbuttons(k,e)}</div>`).join('')
}
function overview(){
 return `<p>两道题分别看了不同的地方。第一题卡在原因是否成立，第二题看同一张照片能不能引出两种利益。作者偏好由实验者模拟，模型同属 DeepSeek 系列。</p><div class="remark"><h3>给得更细，有用在哪里？</h3>停水自由组 12 条里有 6 条写出“排队”，倒推组 12 条都写了。可要求排队动作后，仍有模型让邻居轮流擦同一块车牌。场面被补齐了，下一户为何排队仍不清楚。<a href="#lab/queue">翻看原答</a></div><h3>提前指定一种乐趣</h3><p>婚宴自由组多从令人尴尬的照片出发。增加“有人想删、有人想洗照片”后，出现了司仪和婚庆老板对同一张照片的两种用法。新条件改变了冲突的组织方式，谁更想读还得单独问。<a href="#lab/tension">看两种用途</a></p><h3>旧材料串入新项目了吗？</h3><p>夹带旧例的 12 条都未照搬“兰花”一词。只测了一次、一个标记词，不足以排除更隐蔽的串用。下一步可交换例子，保持题目不变。<a href="#lab/noise">查看夹带组</a></p><h3>计算开销</h3><p>成功返回的 7 对请求中，Flash 共用 3,200 token，平均约 2.56 秒；V4 Pro 共用 3,298 token，平均约 5.57 秒。没有按速度推定质量。<a href="#journal/costs">查看每次用量</a></p><div id="compare">${compare()}</div>`
}

render()
