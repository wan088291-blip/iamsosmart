import { lessons as shortLessons, demos, projects, records, featured, media, collaborationOutputs } from "./course-data.js";
import {longLessons,longIndex,isComplete} from "./long-index.js";
import { mountDemo } from "./demos.js";
import {openLongReader} from "./long-reader.js";

const tracks = {
  art: ["美术史", "从洞壁图像到生成艺术", "#873e2e"],
  photo: ["摄影史", "从感光版到合成影像", "#43616a"],
  music: ["音乐与声音史", "从口传到录音、采样与生成", "#6c514f"],
  design: ["2D 设计史", "从卷轴、印刷到品牌和屏幕", "#7d5d2a"],
  space: ["3D 与空间设计史", "从器物与建筑到可编辑场景", "#516347"],
  hci: ["人机交互史", "从控制面板到人与智能体协作", "#525470"],
  apply: ["应用与缺口", "看真实流程，找出工具与需求之间的空白", "#86483c"],
  ai: ["AI 表达与协作", "把感受、参考和反馈说到可以执行", "#294d45"]
};
const group = id => id.split("-")[0];
const lessons = [...new Map([...shortLessons,...longLessons].map(lesson=>[lesson.id,lesson])).values()]
  .sort((a,b)=>Object.keys(tracks).indexOf(group(a.id))-Object.keys(tracks).indexOf(group(b.id)) || a.id.localeCompare(b.id));
const existing = new Map(lessons.map(lesson => [lesson.id, lesson]));
const primary = new Set(featured.filter(id => existing.has(id)));
const main = document.getElementById("content");
const show = (value = "") => String(value).replace(/[&<>"']/g, ch => ({"&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;"}[ch]));
const lessonLink = id => `#/lesson/${id}`;
const routes = path => "#/" + path;
let cleanups = [];

function trackProgress(track) {
  const count = longLessons.filter(lesson=>group(lesson.id)===track).length;
  return count + " / " + (track==="apply" ? 16 : 10) + " 节长课";
}

function getSaved(id) {
  try { return localStorage.getItem("guanyuzao-note:" + id) || ""; }
  catch { return ""; }
}

function options(values, selected) {
  return values.map(([value, name]) => `<option value="${show(value)}" ${value === selected ? "selected" : ""}>${show(name)}</option>`).join("");
}

function tags(lesson) {
  return `<div class="taglist">${[...lesson.regions, ...lesson.tags].map(tag => `<a class="tag" href="#/works?q=${encodeURIComponent(tag)}">${show(tag)}</a>`).join("")}</div>`;
}

function head(kicker, title, description) {
  return `<div class="page-head"><p class="kicker">${show(kicker)}</p><h1>${show(title)}</h1><p>${show(description)}</p></div>`;
}

function caseCard(work, lesson, library = false) {
  const image = media[work.url] || media[work.title];
  return `<article class="case-card">
    ${image?.path.endsWith(".mp3") ? `<p class="caption">${show(image.title || work.title)}</p><audio controls preload="none" src="${show(image.path)}" aria-label="${show(image.title || work.title)}"></audio>` :
      image ? `<a href="${show(image.path)}" target="_blank" rel="noopener" aria-label="打开原尺寸图像：${show(image.title || work.title)}"><img loading="lazy" src="${show(image.path)}" alt="${show(image.alt)}"></a>` : ""}
    <p class="caption">${show(work.kind)} · ${show(work.year)}</p>
    <h3>${show(work.title)}</h3>
    <p class="caption">${show(work.creator)}</p><p>${show(work.note)}</p>
    ${image ? `<p class="caption">${show(image.credit)}</p>` : ""}
    <p class="source">资料出处 · ${show(work.provider)}</p>
    ${library ? `<a class="caption" href="${lessonLink(lesson.id)}">课程 · ${show(lesson.title)}</a>` : ""}
  </article>`;
}

function lessonCard(lesson) {
  const long=longIndex[lesson.id];
  return `<a class="lesson-card" href="${lessonLink(lesson.id)}"><span class="caption">${show(lesson.period)}${primary.has(lesson.id) ? " · 主干课" : ""}</span><strong>${show(lesson.title)}</strong><p class="muted">${show(lesson.intro)}</p>${long ? `<span class="pill-study">${long.minutes} 分钟 · ${long.figures} 项图版与媒体</span>` : ""}</a>`;
}

function sectionTitle(title, text, link, label) {
  return `<div class="section-head"><div><h2>${show(title)}</h2>${text ? `<p>${show(text)}</p>` : ""}</div>${link ? `<a href="${link}">${show(label)}</a>` : ""}</div>`;
}

const workEntries = [];
const seen = new Set();
for (const lesson of lessons) {
  for (const work of lesson.cases) {
    const key = work.title.replace(/[《》〈〉\s]/g, "").toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    workEntries.push({ work, lesson });
  }
}

function home() {
  return `<div class="wrap">
    <section class="hero hero-oil" aria-labelledby="home-hero-title">
      <div class="hero-oil-copy"><p class="kicker">艺术鉴赏 · 设计史 · 人机协作</p><h1 id="home-hero-title">从看懂作品<span>到表达创意</span></h1>
        <p class="hero-lead">沿六条历史线，从早期图像、录音和印刷走到数字空间与 AI。看原作，听录音，转动模型，把自己的判断做成一组能比较的作品。</p>
        <div class="hero-actions"><a class="btn" href="#/course?path=long">打开长课目录</a><a class="secondary" href="#/timeline">打开时间线</a></div>
      </div>
      <img class="hero-oil-image" src="../assets/cover-art/rain-bridge-1440.webp" srcset="../assets/cover-art/rain-bridge-720.webp 720w, ../assets/cover-art/rain-bridge-1440.webp 1440w" sizes="(max-width: 650px) calc(100vw - 30px), min(1280px, calc(100vw - 48px))" alt="" width="1440" height="960" fetchpriority="high">
    </section>
    <div class="metric-line"><div><strong>${longLessons.length}</strong><span>节${isComplete ? "完整" : "已扩写"}长课</span></div><div><strong>${Object.values(longIndex).reduce((n,l)=>n+l.figures,0)}</strong><span>项长课图版与媒体</span></div><div><strong>${demos.length}</strong><span>个互动实验</span></div></div>
    ${!isComplete ? `<p class="edition-note">扩编进度　${longLessons.length} / 86 节。课程目录中带学习时长的条目已经扩写。</p>` : ""}
    <section class="section home-section">
      ${sectionTitle("从八个主题进入", "先从媒介的起点学鉴赏，也可以直接进入当代应用和 AI 表达练习。", "#/course", "全部课程")}
      <div class="track-grid">${Object.entries(tracks).map(([id,[title,summary,color]]) => `<a class="track-card" style="--tone:${color}" href="#/course?track=${id}"><h3>${title}</h3><p>${summary}</p><small>${trackProgress(id)}</small></a>`).join("")}</div>
    </section>
    <section class="feature"><div><p class="kicker">贯通样章</p><h2>一张照片如何成为证据</h2><p>从第一批感光影像、纪实组照和手机图像，读到生成修改与来源凭证。试改取景和图注，看看观众的判断怎样改变。</p></div><a class="btn" href="${lessonLink("apply-03")}">进入样章</a></section>
    <section class="section">${sectionTitle("把历史带回今天", "从作品走向真实使用，分析工具能力和需求之间的缺口。", "#/course?track=apply", "近现代应用")}
      <div class="card-grid">${[["看见更多，也理解更多","设计一段数字展览，验证比例、视角和说明有没有帮到观众。","#/lesson/apply-01"],["做出来以后如何改","练习把一句感受转成局部、可逆、可验收的修改。","#/course?track=ai"],["在浏览器里试一次","并排看图、切换音轨、转动 Blender 场景，观察变量的影响。","#/studio"]].map(([title,text,link]) => `<article class="card"><h3>${title}</h3><p>${text}</p><a href="${link}">进入${title === "在浏览器里试一次" ? "实验室" : "课程"}</a></article>`).join("")}</div>
    </section>
  </div>`;
}

function filterForm(page, query, settings = {}) {
  const trackOptions = [["","全部媒介"], ...Object.entries(tracks).map(([id,item]) => [id,item[0]])];
  const regions = [...new Set(lessons.flatMap(lesson => lesson.regions))].sort((a,b) => a.localeCompare(b,"zh-CN"));
  return `<form class="filter" data-filter="${page}" role="search">
    <label class="search-term">关键词<input type="search" name="q" value="${show(query.get("q") || "")}" placeholder="例如：空间、节奏、地图"></label>
    <label>媒介<select name="track">${options(trackOptions, query.get("track"))}</select></label>
    ${settings.region ? `<label>地区<select name="region">${options([["","全部地区"], ...regions.map(name => [name,name])], query.get("region"))}</select></label>` : ""}
    ${settings.path ? `<label>路线<select name="path">${options([["","全部课程"],["long","已扩写长课"],["core","24 节主干课"]], query.get("path"))}</select></label>` : ""}
    ${settings.archive ? `<label>材料<select name="archive">${options([["","全部作品"],["local","收录图像或录音"]], query.get("archive"))}</select></label>`: ""}
    <button class="secondary" type="submit">筛选</button><a href="#/${page}">清除</a>
  </form>`;
}

function matches(lesson, query, work) {
  const q = (query.get("q") || "").trim().toLowerCase();
  const target = [lesson.title, lesson.intro, lesson.period, ...lesson.regions, ...lesson.tags, work?.title, work?.creator, work?.note].filter(Boolean).join(" ").toLowerCase();
  return (!query.get("track") || group(lesson.id) === query.get("track")) &&
    (!query.get("region") || lesson.regions.includes(query.get("region"))) &&
    (query.get("path") !== "core" || primary.has(lesson.id)) &&
    (query.get("path") !== "long" || Boolean(longIndex[lesson.id])) && (!q || q.split(/\s+/).every(token => target.includes(token)));
}

function course(query) {
  const visible = lessons.filter(lesson => matches(lesson,query));
  const byTrack = Object.entries(tracks).map(([id,[title, lead]]) => {
    const items = visible.filter(lesson => group(lesson.id) === id);
    if (!items.length) return "";
    return `<section class="section">${sectionTitle(title, lead + " · " + trackProgress(id))}<div class="course-list">${items.map(lessonCard).join("")}</div></section>`;
  }).join("");
  return `<div class="wrap">${head("课程","艺术、设计与表达","历史与鉴赏、当代应用、人机协作。可以按媒介浏览长课，也可以从主干课顺次学习。")}${filterForm("course", query, {path:true})}<p class="result-count">${visible.length} 节课程</p>${byTrack || '<p class="empty">没有找到符合条件的课程。</p>'}</div>`;
}

function timeline(query) {
  const visible = lessons.filter(lesson => !["ai","apply"].includes(group(lesson.id)) && matches(lesson,query)).sort((a,b) => a.year-b.year || a.id.localeCompare(b.id));
  return `<div class="wrap">${head("历史与鉴赏","六条历史线","同一时期，各地的材料、用途和审美传统有不同的发展。用地区和媒介筛选，观察它们何时并行、相遇。")}${filterForm("timeline",query,{region:true})}<p class="result-count">${visible.length} 个历史课题 · 按所述时期的代表年份排序</p>${visible.length ? `<ol class="timeline-list">${visible.map(item => `<li><time>${show(item.period)}</time><div><p class="caption">${show(tracks[group(item.id)][0])} · ${show(item.regions.join("、"))}</p><a href="${lessonLink(item.id)}">${show(item.title)}</a><p>${show(item.intro)}</p></div></li>`).join("")}</ol>` : '<p class="empty">没有找到符合条件的条目。应用与表达课程可从课程目录进入。</p>'}</div>`;
}

function works(query) {
  const selected = new Map();
  for (const lesson of lessons.filter(item => matches(item, query) || query.get("q"))) {
    for (const work of lesson.cases) {
      const key = work.title.replace(/[《》〈〉\s]/g, "").toLowerCase();
      if (!selected.has(key) && matches(lesson, query, work) && (!query.get("archive") || media[work.url] || media[work.title])) selected.set(key, {work,lesson});
    }
  }
  const visible = [...selected.values()];
  return `<div class="wrap">${head("观看与聆听","作品库","读作品背景和观察提示。随教材收录的图像或录音可在这里直接查看。")}
    ${filterForm("works",query,{region:true,archive:true})}<p class="result-count">${visible.length} 件作品与案例</p>
    ${visible.length ? `<div class="case-grid case-index">${visible.map(({work,lesson}) => caseCard(work,lesson,true)).join("")}</div>` : '<p class="empty">没有找到符合条件的作品。</p>'}</div>`;
}

function demoMarkup(demo) {
  return `<article id="demo-${demo.id}" class="demo-card"><p class="kicker">${show(demo.label)}</p><h3>${show(demo.title)}</h3><p class="muted">${show(demo.question)}</p><div class="demo-body" data-demo="${demo.id}"></div><p class="caption">${show(demo.takeaway)}</p></article>`;
}

function studio(query) {
  const options = [...new Set(demos.map(demo => demo.label))];
  const visible = demos.filter(demo => !query.get("kind") || query.get("kind") === demo.label);
  return `<div class="wrap">${head("动手观察","实验室","比较只改动一个条件的版本。先写下你察觉到的差异，再读每个实验的观察提示。")}
    <div class="inline-actions"><a class="secondary" href="#/studio">全部</a>${options.map(label => `<a class="${query.get("kind")===label ? "btn" : "secondary"}" href="#/studio?kind=${encodeURIComponent(label)}">${show(label)}</a>`).join("")}</div>
    <div class="section studio-grid">${visible.map(demoMarkup).join("")}</div></div>`;
}

function recordMarkup(record) {
  return `<details class="detail"><summary>${show(record.title)}</summary><dl class="transcript">
    <dt>制作简报</dt><dd>${show(record.input)}</dd>
    <dt>第一轮输出</dt><dd>${show(record.first)} <a href="./${show(collaborationOutputs[record.id].first)}">打开第一轮产物</a></dd>
    <dt>审阅与修改要求</dt><dd>${show(record.feedback)}</dd>
    <dt>第二轮输出</dt><dd>${show(record.second)} <a href="./${show(collaborationOutputs[record.id].second)}">打开第二轮产物</a></dd>
    <dt>验收与可继续验证的条件</dt><dd>${show(record.check)}</dd>
  </dl></details>`;
}

function lessonPage(id) {
  const lesson = existing.get(id);
  if (!lesson) return `<div class="wrap">${head("课程","找不到这节课","请从课程目录选择现有章节。")}<a class="btn" href="#/course">打开课程目录</a></div>`;
  const track = group(id);
  const unit = lessons.filter(item => group(item.id)===track);
  const isSample = id==="apply-03";
  const linked = demos.filter(demo => demo.lessons.includes(id));
  const extended=longIndex[id];
  const after = lessons[lessons.indexOf(lesson)+1];
  const before = lessons[lessons.indexOf(lesson)-1];
  const nextCore = primary.has(id) ? featured[featured.indexOf(id)+1] : null;
  const prevCore = primary.has(id) && featured.indexOf(id)>0 ? featured[featured.indexOf(id)-1] : null;
  return `<div class="wrap course-layout${track==="art" ? " art-course" : ""}">
    <aside class="side" aria-label="本单元目录"><a class="side-back" href="#/course?track=${track}">回到${show(tracks[track][0])}课程目录</a><strong>${show(tracks[track][0])}</strong><ul>${unit.map(item => `<li><a ${item.id===id ? 'aria-current="page"' : ''} href="${lessonLink(item.id)}">${show(item.title)}</a></li>`).join("")}</ul></aside>
    <article class="lesson">
      <p class="kicker">${show(tracks[track][0])} · ${show(lesson.period)}${primary.has(id) ? " · 主干课" : ""}</p>
      <h1>${show(lesson.title)}</h1><p class="intro">${show(lesson.intro)}</p>${tags(lesson)}
      <div class="reading">${extended ? `<div data-long-reader="${id}"><p role="status">正在打开本地长课。</p></div>` : `<h2>${track==="apply" ? "案例与问题" : track==="ai" ? "方法与取舍" : "历史脉络"}</h2>${lesson.body.map(p => `<p>${show(p)}</p>`).join("")}`}
        ${isSample ? `<div class="practice"><p><strong>沿历史前后读</strong></p><p><a href="#/lesson/photo-01">早期感光版</a> · <a href="#/lesson/photo-05">纪实摄影</a> · <a href="#/lesson/photo-07">手机影像</a> · <a href="#/lesson/apply-04">来源与图注实验</a></p></div>` : ""}
        <h2>看作品，听声音，查档案</h2><div class="case-grid">${lesson.cases.map(work => caseCard(work,lesson)).join("")}</div>
        <h2>观察任务</h2><p>${show(lesson.observe)}</p><h2>动手试</h2><div class="practice"><p>${show(lesson.practice)}</p></div>
        <h2>${track==="apply" ? "技术与需求的缺口" : "接到今天"}</h2><p>${show(lesson.bridge)}</p>
        ${lesson.next?.length ? `<p><strong>关联课</strong> ${lesson.next.filter(item => existing.has(item)).map(item => `<a href="${lessonLink(item)}">${show(existing.get(item).title)}</a>`).join(" · ")}</p>` : track!=="apply" && track!=="ai" ? `<p><a href="${lessonLink(({art:"apply-01",photo:"apply-03",music:"apply-05",design:"apply-07",space:"apply-11",hci:"apply-15"})[track])}">沿这条线读近现代应用</a></p>` : ""}
        ${track==="ai" ? records.filter(record => record.lessons.includes(id)).map(recordMarkup).join("") : ""}
        ${linked.length ? `<section><h2>配套实验</h2><div class="studio-grid">${linked.map(demoMarkup).join("")}</div></section>` : ""}
        <div class="notes"><label for="lesson-note">我的观察</label><textarea class="scratch" id="lesson-note" data-note="${show(id)}" placeholder="先写看到或听到的细节，再写你的解释。">${show(getSaved(id))}</textarea><p class="live" id="note-status" role="status">笔记保存在当前浏览器。</p></div>
        ${primary.has(id) ? `<nav class="pager" aria-label="主干课程前后页">${prevCore ? `<a href="${lessonLink(prevCore)}">上一节主干课</a>` : '<a href="#/course?path=core">主干课目录</a>'}${nextCore ? `<a href="${lessonLink(nextCore)}">下一节主干课 · ${show(existing.get(nextCore).title)}</a>` : '<a href="#/projects">完成主干，选择项目</a>'}</nav>` : ""}
        <nav class="pager" aria-label="完整课程前后页">${before ? `<a href="${lessonLink(before.id)}">上一课 · ${show(before.title)}</a>` : '<a href="#/course">查看课程目录</a>'}${after ? `<a href="${lessonLink(after.id)}">下一课 · ${show(after.title)}</a>` : '<a href="#/projects">选择一个项目</a>'}</nav>
      </div>
    </article>
  </div>`;
}

function projectsPage() {
  return `<div class="wrap">${head("十分钟起步 · 一周项目","项目练习","从一个小问题开始，用作品、试用或实际测量检验你的判断。")}<div class="card-grid">
    ${projects.map(item => `<article class="project-box"><h3>${show(item.title)}</h3><p>${show(item.goal)}</p>
    <p><strong>十分钟试做</strong> ${show(item.try)}</p><p><strong>一周走法</strong> ${show(item.week)}</p>
    <p><strong>验收</strong> ${show(item.check)}</p><p><a href="${lessonLink(item.lesson)}">打开配套课</a></p></article>`).join("")}</div></div>`;
}

function about() {
  return `<div class="wrap">${head("使用说明","如何读这些材料","把史实、作品观察、解释与今天的应用放在一起比较。")}<div class="reading">
    <h2>年代和地区</h2><p>时间线使用课程所述时期的代表年份排序。地区指作品或案例涉及的历史语境，可以跨多个区域。</p>
    <h2>每课的用时</h2><p>页首预计时间包含正文阅读、看图或聆听、动手练习与记录。可以按「这一课怎么读」分段完成。</p>
    <h2>图像、声音及模型</h2><p>图档、音频、模型和实验由本站加载。作品旁列出创作者、年代和资料机构。部分作品收录原档，其余以中文导读或标明出处的教学示意呈现。声音实验中的合成练习与历史原声分别标注。</p>
    <h2>实际产物与历史解释</h2><p>表达课的工作记录整理了本课程制作中的简报、修改理由和实际交付文件。实验用于比较特定变量，结论仍要结合你的作品、设备和观众。</p>
    <h2>笔记</h2><p>每节课的笔记保存在当前浏览器。换设备、浏览器或从离线版转到网页版时，可复制文字带走。</p>
    <h2>来源索引</h2><p><a href="./records/sources.txt" download>保存馆藏图档与录音出处</a> · <a href="./records/long-sources.txt" download>保存长课参考书目</a></p>
  </div></div>`;
}

function route() {
  const [path, search = ""] = (location.hash.startsWith("#/") ? location.hash.slice(2) : "").split("?");
  const [page, id] = path.split("/");
  return {page,id,query:new URLSearchParams(search)};
}

function render(focus = false) {
  cleanups.forEach(cleanup => cleanup());
  cleanups = [];
  const {page,id,query} = route();
  const pages = {timeline,course,works,studio,projects:projectsPage,about};
  main.innerHTML = page==="lesson" ? lessonPage(id) : (pages[page] || home)(query);
  document.querySelectorAll("[data-nav]").forEach(link => {
    if (link.dataset.nav===(page==="lesson" ? "course" : page)) link.setAttribute("aria-current","page");
    else link.removeAttribute("aria-current");
  });
  const heading = main.querySelector("h1");
  document.title = page && heading ? heading.textContent + "｜观与造" : "观与造｜艺术鉴赏、设计与 AI 表达";
  main.querySelectorAll("[data-demo]").forEach(target => {
    const demo = demos.find(item => item.id === target.dataset.demo);
    if (demo) cleanups.push(mountDemo(target,demo));
  });
  main.querySelectorAll("[data-long-reader]").forEach(target=>openLongReader(target,target.dataset.longReader,longIndex[target.dataset.longReader],cleanup=>cleanups.push(cleanup)));
  if (focus) { window.scrollTo(0,0); main.focus({preventScroll:true}); }
}

function filter(form) {
  const data = new FormData(form);
  const next = new URLSearchParams();
  for (const [key,value] of data) {
    if (value.trim()) next.set(key,value.trim());
  }
  location.hash = routes(form.dataset.filter) + (next.size ? "?" + next : "");
}

main.addEventListener("submit", event => {
  if (!event.target.matches("[data-filter]")) return;
  event.preventDefault();
  filter(event.target);
});
main.addEventListener("change", event => {
  if (event.target.matches("[data-filter] select")) filter(event.target.form);
});
main.addEventListener("input", event => {
  if (!event.target.matches("[data-note]")) return;
  const status = document.getElementById("note-status");
  try {
    localStorage.setItem("guanyuzao-note:" + event.target.dataset.note,event.target.value);
    status.textContent = "笔记已在当前浏览器保存。";
  } catch { status.textContent = "浏览器暂时无法保存。可以复制这段笔记。"; }
});
document.querySelector(".skip").addEventListener("click", event => {event.preventDefault(); main.focus(); main.scrollIntoView();});
window.addEventListener("hashchange", () => render(true));
render();
