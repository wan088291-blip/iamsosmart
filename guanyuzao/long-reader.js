import {demos, media} from "./course-data.js";
import {mountDemo} from "./demos.js";
import {mountArtReader} from "./art-reader.js";

const esc = (value = "") => String(value).replace(/[&<>"']/g, ch =>
  ({"&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;"}[ch]));
const shape = {compare:"对照图", timeline:"时间关系", flow:"形成过程", layers:"结构分层", map:"关系图"};
const mediaLabel = {archive:"资料图档", render:"教学图", audio:"聆听资料", video:"本地短片", demo:"互动操作", diagram:"教学示意"};
const archiveCredits = new Map(Object.values(media).map(item => [item.path.replace("./media/", ""), item.credit]));
archiveCredits.set("archive-early-spring.webp","《宋郭熙早春圖軸》 · 國立故宮博物院，臺北 · 故畫000053 · 數位縮圖");
archiveCredits.set("archive-layout-sutra.webp","British Library Board · International Dunhuang Programme · Or.8210/P.2 · 课程缩图");
archiveCredits.set("archive-layout-sutra-colophon.webp","British Library Board · International Dunhuang Programme · Or.8210/P.2 · 课程缩图");

function diagram(figure) {
  const mode = Object.hasOwn(shape,figure.scale) ? figure.scale : "flow";
  return `<div class="study-diagram shape-${mode}" role="img" aria-label="${esc(shape[mode]+ "：" + figure.points.join("、"))}">
    <div class="study-diagram-label">${esc(shape[mode])}</div>
    <div class="diagram-elements" aria-hidden="true">${figure.points.map((point,location)=>
      `<div class="diagram-node"><b>${esc(mode==="layers" ? ["上层","中层","底层"][location] || "层次" : location+1)}</b><span>${esc(point)}</span></div>`).join("")}
    </div>
  </div>`;
}

function exhibition(figure, index, id) {
  const item = "./media/"+encodeURIComponent(figure.key);
  const title = esc(figure.title);
  const credit = figure.credit || archiveCredits.get(figure.key);
  const content = (figure.kind==="archive" || figure.kind==="render") ?
    `<a href="${item}" target="_blank" rel="noopener" aria-label="查看图档：${title}"><img src="${item}" alt="${esc(figure.alt||figure.title)}" loading="lazy" decoding="async"></a>` :
    figure.kind==="audio" ?
    `<div class="listen-plate"><p>本地音频</p><audio controls preload="none" src="${item}" aria-label="${title}"></audio></div>` :
    figure.kind==="video" ?
    `<video class="study-clip" src="${item}" controls playsinline preload="metadata" aria-label="${title}"></video>` :
    figure.kind==="demo" ?
    `<div class="demo-card long-demo"><div class="demo-body" data-plate-demo="${esc(figure.key)}"></div></div>` : diagram(figure);
  return `<figure class="exhibit" id="plate-${id}-${index+1}">${content}
    <figcaption><p class="plate-type">${index+1} · ${mediaLabel[figure.kind]}</p>
      <h4>${title}</h4><p>${esc(figure.caption)}</p>${credit ? `<p class="caption">${esc(credit)}</p>` : ""}</figcaption></figure>`;
}

export async function openLongReader(container, id, summary, registerCleanup) {
  try {
    const {default:chapter} = await import("./long/"+id+".js");
    if (!container.isConnected) return;
    const outline = chapter.sections.map((section,index) =>
      `<li><button type="button" data-jump="reading-${id}-${index}" class="long-jump">${esc(section.title)}</button></li>`).join("");
    const reading = chapter.sections.map((section,index) =>
      `<section class="long-section" id="reading-${id}-${index}" tabindex="-1"><h3>${esc(section.title)}</h3>
        ${section.paragraphs.map(p=>`<p>${esc(p)}</p>`).join("")}</section>`).join("");
    const timing = chapter.lessonPlan.map(item =>
      `<li><strong>${esc(item.label)} · ${item.minutes} 分钟</strong><span>${esc(item.task)}</span></li>`).join("");
    const art = id.startsWith("art-");
    const plan = `<ol class="lesson-timing">${timing}</ol>`;
    container.innerHTML = `<section class="long-plan"><h2>这一课怎么读</h2>
      <p class="caption">${summary.characters.toLocaleString("zh-CN")} 个正文汉字 · ${summary.figures} 项图版与媒体 · ${summary.minutes} 分钟学习安排</p>
      ${art ? `<details class="detail"><summary>展开学习安排</summary>${plan}</details>` : plan}
      <details class="detail"><summary>正文目录</summary><ol class="long-outline">${outline}</ol></details>
      <div class="inline-actions"><button type="button" class="secondary" data-jump="gallery-${id}">直接看图版与媒体</button></div>
      </section>
      ${art ? `<div class="art-read" data-art-reader><div class="long-prose">${reading}</div><aside class="art-evidence" aria-label="本节图证" data-art-evidence></aside></div>` : `<div class="long-prose">${reading}</div>`}
      <section class="long-gallery" id="gallery-${id}" tabindex="-1"><h2>图版与媒体</h2>
      <p class="caption">逐项查看图注中的线索。资料图档、教学图、示意与互动各有标注。</p>
      <div class="exhibit-grid">${chapter.figures.map((figure,index)=>exhibition(figure,index,id)).join("")}</div></section>`;
    for(const target of container.querySelectorAll("[data-plate-demo]")){
      const demo = demos.find(item=>item.id===target.dataset.plateDemo);
      if(demo)registerCleanup(mountDemo(target,demo));
    }
    if (art) registerCleanup(mountArtReader(container, id, chapter, exhibition));
    container.addEventListener("click",event=>{
      const target=event.target.closest("[data-jump]");
      if(!target)return;
      const destination=document.getElementById(target.dataset.jump);
      destination?.focus({preventScroll:true});
      destination?.scrollIntoView({behavior:"instant",block:"start"});
    });
  } catch (error) {
    if(container.isConnected)container.textContent = "这节长课暂时无法加载。请刷新页面再试一次。";
    console.error(error);
  }
}
