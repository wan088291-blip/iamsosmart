const shortBook={A:'我适应一切',B:'恐怖垂钓',C:'雨中君子',D:'沐王爷',E:'女主你发力啊',F:'附身千年',G:'表白被拒',H:'穿书兼职',I:'合成诡异'};
const resultsBook={
 E:['部分','女孩在第七章改变了处境，但她原来就有与男孩并肩的目标。第五章另一个获救孩子的志向，尚未看到后果。','未见','第九章口头提及可以给武器。许诺、交货与使用要分三笔记。'],
 F:['成立','第九章重查史料后提出改变过去的做法，第十章已经着手学。历史是否改变仍未知。','未见','后面再次起作用的是学不进去的习惯。没有看到翻墙再度解决问题。'],
 G:['部分','第六章口头答应牵线，后四章转向求助与开店。有人愿来消费不等于已经介绍到员工。','成立','第十章再表白，发起者先离场，验收者面对一群停工围观的人。'],
 H:['成立','第六章发现人数改变，第九章同桌座次改变判断，第十章福利发给多人，问题却只落在一人身上。','未见','第十章谈起旧关系，不能把起因擅自补成有人看了已经隐藏的记录。'],
 I:['成立','第七章掉两件，第八章重谈能拿几件、谁先挑。','成立','第七章沿用拍打唤醒的办法。以前是弱者叫醒战力，现在先让普通人醒来一起救人。']
};
const regQs={E:['获救者会改变目标','两件装备中一件交给女孩使用'],F:['用后世资料提前准备','翻墙再次用于实战'],G:['遭拒后仍得到招聘帮助','再度表白惹出问题'],H:['饭局人数会改变对目标的判断','被删或隐藏的社交记录被人利用'],I:['特殊报酬再被议价','再用耳光唤醒别人']};
const studyOrder='IGEFHDBCA'.split('');
function miniTable(head,rows){return `<div class="scroll"><table><thead><tr>${head.map(s=>`<th>${s}</th>`).join('')}</tr></thead><tbody>${rows.map(r=>`<tr>${r.map(c=>`<td>${c}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`}
function bookFind(q){
 let found=[];
 for(let k of studyOrder){
 const b=readings.books[k];
 const word=q.trim().toLowerCase();
 const hit=b.events.map((t,i)=>[i,t,readings.pts[k+(i+1)]||[]]).filter(([i,t,p])=>[t,...p.map(x=>x[1])].join(' ').toLowerCase().includes(word));
 if(!word||hit.length||[...b.ins,b.index,b.name,k].join(' ').toLowerCase().includes(word)){
 found.push(`<section class="row"><small>${k}　${b.ins[1]}　·　三日 +${b.gain/10000} 万</small><h3><a href="#books/${k}">${b.ins[0]} →</a></h3><p>${esc(b.ins[3])}</p><p class="muted">${esc(b.name)}${word&&hit.length?'　命中第 '+hit.map(x=>x[0]+1).join('、')+' 章':''}</p></section>`)
 }}
 return found.join('')||'<p>没有命中。可以换成物件或动作，例如“锅”“拒绝”。</p>'
}
function bookOverview(){
 return `<div class="kicker">拆书手记　·　2026.12.22　/　含剧透</div><h2>隔了几章，才看懂前面那一下</h2>
 <div class="tally"><span><b class="stat">9</b>本新书</span><span><b class="stat">90</b>章对照</span><span><b class="stat">40</b>章新增</span><span><b class="stat">459</b>处动作定位</span></div>
 <div class="remark"><h3>先看这三处</h3><p>写谈判，看<a href="#books/I">多掉的一件东西</a>怎样让履约变难。写喜剧，看<a href="#books/G">一口蛋糕</a>怎么打断求救。写关心，看<a href="#books/E">两个说谎的人</a>为什么得分两种顺序揭穿。</p></div>
 <p>前四本沿用前十章笔记，后五本从原来的第一、四章补齐前十章。每本都可展开原章链接、条件、试删反例和另一条读法。<a href="#books/test">看七种索引实测</a> · <a href="#books/sample">选书与语言统计</a></p>
 <input id="bookq" type="search" aria-label="查找拆书素材" placeholder="查人物动作、物件或用途，如交易、反击、尴尬…" class="spaced"><div id="booklist">${bookFind('')}</div>`
}
function bookOne(k){
 const b=readings.books[k],v=b.ins,z=resultsBook[k];
 const links=s=>s.split(',').map(i=>ext(b.chap[+i-1][1],'第'+i+'章')).join('　');
 return `<div class="kicker">${k}　/　${v[1]}　·　含剧透</div><h2>${v[0]}</h2><p>${ext(b.url,b.name)}　<small>三日 +${b.gain/10000} 万 · 同榜并列第 ${b.rank}</small></p>
 <h3>跨章看</h3><p class="lead">${v[3]}</p><p class="muted">${links(v[2])}</p><div class="callout"><h3>试删或替换后，会丢掉什么？</h3>${v[4]}</div>
 <h3>我会怎么借</h3><p>${v[5]}</p><div class="remark"><h3>再看一处</h3>${v[7]}<p class="muted">${links(v[6])}</p></div>
 ${z?`<h3>拿第七至十章复查</h3><p class="muted">读后四章正文前写下的问题，当时已看过章节标题。只对照这一段，未见不等于以后不会发生。</p>${[0,1].map(j=>`<p><b>${regQs[k][j]}　·　${z[j*2]}</b><br>${z[j*2+1]}</p>`).join('')}`:''}
 <hr><h3>前十章 · 动作与结果</h3><p class="muted">点击章名看原作。${z?'新增八章附网页自然段起点。编号取本次公开页，改版可能移动。':'来自前次阅读记录，第十一章仅有预览，未纳入。'}</p>
 ${b.events.map((text,i)=>{let pts=readings.pts[k+(i+1)];return `<section class="row">${ext(b.chap[i][1],b.chap[i][0])}<p>${esc(text)}</p>${pts?`<details><summary>${pts.length} 个动作定位</summary>${pts.map(([n,t])=>`<div><span class="num">§ ${num(n)}</span>${esc(t)}</div>`).join('')}</details>`:''}</section>`}).join('')}
 <div class="flex"><a href="#books">← 全部拆书</a><a href="#books/${studyOrder[(studyOrder.indexOf(k)+1)%9]}">下一本 →</a></div>
 ${note('book'+k,shortBook[k]+' · 跨章笔记','break')}`
}
function samplePage(){
 return `<div class="kicker">取样与复算　/　2026 年 12 月</div><h2>怎么选的这九本？</h2><p>沿用 12 月 21 日已有样本。18 日和 21 日同时在男频新书榜的 419 本，按在读展示数差额重算名次，严格高于该书的本数加一。只按当时的笔名页筛可见作品不超过三部、创作天数不超过 365 天。A—D 沿用前轮作者信息，E—I 为后补样本。</p>
 <p class="muted">这是指定的九例，不是增长榜前九，也不能由可见作品数判定作者真实资历。展示差额可能取整，不能当成新增独立读者、完读或某种写法的因果证据。</p><p>${ext('https://github.com/Ethan-Tangtang/fanqie-male-tracker/tree/7c46a00d4ee9bec5647349e1a7e0690c3e1f5ccd/data/snapshots','固定快照 · new_books')}</p>
 ${miniTable(['书','三日增量','名次','来源'],Object.values(readings.books).sort((a,b)=>b.gain-a.gain).map(b=>[`<a href="#books/${b.id}">${shortBook[b.id]}</a>`,'+'+b.gain/10000+' 万',b.rank,ext(b.author,'作者')]))}
 <h3>只看两章，容易误判对话的多少</h3><p>按各组以左双引号开头的段数除以非空段数。这里统计形式，不能直接换算为对白字数、换人次数或阅读速度。</p>
 ${miniTable(['书','1、4 章','2、3、5、6 章','7—10 章','前十章'],Object.values(readings.books).filter(b=>b.density).map(b=>[shortBook[b.id],...b.density.map(x=>x+'%')]))}
 <p class="line">新增 40 章的 89,107 个非空字符、3,508 段中，920 段以左双引号开始。旧样本剔除独立题外话等，新样本取公开正文容器内非空段，边界略异。章节权重随段数变化。</p>
 <div class="remark">E 的中间四章约 42.2%，后四章约 22.4%。同一本书，人物争取家人同意和遇袭反击需要的写法就不同。找对话材料应按场面找，别把全书平均数当限制。</div>
 <details><summary>展开 50 章分母和计数</summary>${miniTable(['章号','非空字符','非空段','左引号起段'],Object.values(readings.books).filter(b=>b.num).flatMap(b=>b.num.map((v,i)=>[b.id+(i+1),...v])))}</details>`
}
function testPage(){
 const r=readings;
 return `<div class="kicker">工作流验证　/　同一批书，七种索引</div><h2>搜得到旧素材，接得上新情节吗？</h2>
 <div class="remark"><h3>我的取舍</h3>查具体事情先用逐章动作，抽象问题再补冲突与爽点。删改反例留给看中之后展开。需要接续时带上明确的书号、人物、物件与未结承诺。光凭一句匿名情节，七种卡都容易认错。</div>
 <p>运行 ${ext('https://github.com/ysy2003/novel-workbench/blob/d500c9793161226d20fd760372a8580f09a1723f/novel/analysis.py','Novel Workbench 拆解模块')}，给九份匿名逐章笔记各生成一张十三字段卡。另以相同笔记生成压缩动作索引与试删说明。下面比较能否找回预先登记的来源书，答别的书即计失配，即使也能借用。</p>
 <h3>三轮检索 · 命中次数</h3>
 ${miniTable(['材料','新题 /108','旧标签 /72','后文 /80'],r.scores.map(x=>x.slice(1,5)))}
 <p class="line">新题 27 条、昨天已有的桥段标签 18 条、后续章节匿名提要 20 条。每批 Flash 和 V4 Pro 分别按同一随机书序及倒序各答一次。同批问题合并请求，故四次回答有相关性。无效编号也算错。工作台三字段取冲突、爽点和可借鉴。</p>
 <h3>一个最容易上当的结果</h3><p>手工卡是我看过新题后整理的，105 次命中看起来最好，换旧标签只剩 25 次。另一个例子是只保留“可借鉴”，细节容易先丢掉。九本里有相近手法，命中只说明找回出处，不代表读者喜欢。</p>
 <p>后文检索用 E—I 的第七至十章，不给人名与书名，在九份材料里找前文。A—D 的索引含十章，E—I 只含前六章，只有五本可能成为答案。删去身份、原文和部分关联线索后，任务比常规搜索难。将四章合起来再找，每种方法共 20 次，原动作命中 3 次，压缩索引 8 次，加试删 1 次。样本很小。</p>
 <h3>花多少，顺序会不会干扰答案？</h3>${miniTable(['材料','新题平均输入 token','换序改答 /54'],r.scores.map(x=>[x[1],x[6],x[7]]))}
 <p class="line">平均输入含整批 27 个问题与九书卡。换序改答按两个模型各 27 对，换算回书名后比较。它也可能来自模型本身的随机波动。</p>
 <details><summary>65 条问题逐题查 · 每项最多 4 次</summary><p>各列依次按上表七种材料。只看同一题在换材料后能否定位到原书。</p>${r.cases.map((arr,j)=>`<h3>${['本轮新题','历史标签','新章节'][j]}</h3>${arr.map(([k,q,s])=>`<div class="row">${esc(q)}<p class="muted"><a href="#books/${k}">${shortBook[k]}</a>　${s.join('　')}</p></div>`).join('')}`).join('')}</details>
 <details><summary>不用模型，直接按关键词能找到几本？</summary><p>本地对连续两个汉字做 BM25，按排位前 3 是否含原书统计，无共同词不返回。无需模型检索费，制卡成本另计。仅作低成本候选试验。</p>${miniTable(['材料','新题 /27','旧标签 /18','后文 /20'],r.scores.map(x=>[x[1],...['','2','3'].map(y=>r.bm[y][x[0]][1])]))}</details>
 <details><summary>计算投入、工具边界和复测</summary>${miniTable(['环节','请求','输入','输出'],r.uses)}
 <p>合计 114 次成功返回，398,969 token，按接口用量相加，含重复输入。未计网页读取、人工整理和本地程序。分组重复是为了检验方法，日常检索不需要这样跑。</p>
 <p>只运行了工作台分析模块和存储、分析测试。上游原版 Windows 环境 30/31，备份连接未释放；隔离副本显式关闭连接后 31/31。这个测试只验证程序行为。</p>
 <p>${ext(refs.writer[1],'Webnovel Writer')} 借用了动作与结果分离、聚合相同目的的办法。40 章分别记录 10 至 13 处，保留原段位置，不存原文引句。未执行其全书深拆程序。${ext(handbook[107],'手册 107')} 用于控制输入范围，${ext(handbook[117],'117')} 和 ${ext(handbook[122],'122')} 用于追喜剧重复和交易条件。试删是手工反事实判断，没有改写或给读者投放。</p></details><p><a href="#books">回到九书拆解 →</a></p>`
}
function readBooks(id){
 const k=studyOrder.includes(id)||['sample','test'].includes(id)?id:'home';
 layout(sidebar('九书拆解',[['books/home','跨章发现'],['books/test','方法实测'],['books/sample','取样与语言'],...studyOrder.map(i=>['books/'+i,shortBook[i]])],'books/'+k),k==='home'?bookOverview():k==='sample'?samplePage():k==='test'?testPage():bookOne(k))
}
document.addEventListener('input',e=>{if(e.target.id==='bookq')$('#booklist').innerHTML=bookFind(e.target.value)});
