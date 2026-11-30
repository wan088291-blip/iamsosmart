import {demos, media} from "./course-data.js";
import {mountDemo} from "./demos.js";
import {mountArtReader} from "./art-reader.js";
import {artGalleryPlate, mountArtGallery} from "./art-gallery.js";

const esc = (value = "") => String(value).replace(/[&<>"']/g, ch =>
  ({"&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;"}[ch]));
const shape = {compare:"对照图", timeline:"时间关系", flow:"形成过程", layers:"结构分层", map:"关系图"};
const mediaLabel = {archive:"资料图档", render:"教学图", audio:"聆听资料", video:"本地短片", demo:"互动操作", diagram:"教学示意"};
const archiveCredits = new Map(Object.values(media).map(item => [item.path.replace("./media/", ""), item.credit]));
archiveCredits.set("archive-early-spring.webp","《宋郭熙早春圖軸》 · 國立故宮博物院，臺北 · 故畫000053 · 數位縮圖");
archiveCredits.set("archive-layout-sutra.webp","British Library Board · International Dunhuang Programme · Or.8210/P.2 · 课程缩图");
archiveCredits.set("archive-layout-sutra-colophon.webp","British Library Board · International Dunhuang Programme · Or.8210/P.2 · 课程缩图");

function diagram(figure, trigger) {
  const mode = Object.hasOwn(shape,figure.scale) ? figure.scale : "flow";
  return `<div class="study-diagram shape-${mode}"${trigger ? "" : ` role="img" aria-label="${esc(shape[mode]+ "：" + figure.points.join("、"))}"`}>
    <div class="study-diagram-label">${esc(shape[mode])}</div>
    <div class="diagram-elements"${trigger ? "" : ' aria-hidden="true"'}>${figure.points.map((point,location)=>{
      const content=`${trigger ? "" : `<b>${esc(mode==="layers" ? ["上层","中层","底层"][location] || "层次" : location+1)}</b>`}<span>${esc(point)}</span>`;
      return trigger ? `<button type="button" class="diagram-node art-diagram-trigger" ${trigger} data-guide-node="${location}" aria-label="展开线索：${esc(point)}">${content}</button>` : `<div class="diagram-node">${content}</div>`;
    }).join("")}
    </div>
  </div>`;
}

function exhibition(figure, index, id, guide={}) {
  const item = "./media/"+encodeURIComponent(figure.key);
  const title = esc(figure.title);
  const credit = figure.credit || archiveCredits.get(figure.key);
  const plateId = `plate-${id}-${index+1}`;
  if (guide.html) return `<div class="exhibit art-guide-card${guide.className}" id="${plateId}">${guide.html}</div>`;
  const bitmap = `<img src="${item}" alt="${esc(figure.alt||figure.title)}" loading="lazy" decoding="async">`;
  const content = (figure.kind==="archive" || figure.kind==="render") ?
    (guide.imageButton ? `<button type="button" class="art-plate-image" ${guide.imageButton} aria-label="放大并查看导读：${title}">${bitmap}<span aria-hidden="true">放大并看导读</span></button>` : `<a href="${item}" target="_blank" rel="noopener" aria-label="查看图档：${title}">${bitmap}</a>`) :
    figure.kind==="audio" ?
    `<div class="listen-plate"><p>本地音频</p><audio controls preload="none" src="${item}" aria-label="${title}"></audio></div>` :
    figure.kind==="video" ?
    `<video class="study-clip" src="${item}" controls playsinline preload="metadata" aria-label="${title}"></video>` :
    figure.kind==="demo" ?
    `<div class="demo-card long-demo"><div class="demo-body" data-plate-demo="${esc(figure.key)}"></div></div>` : diagram(figure,guide.diagramButton);
  return `<figure class="exhibit" id="${plateId}">${content}
    <figcaption><p class="plate-type">${index+1} · ${mediaLabel[figure.kind]}</p>
      <h4>${title}</h4><p>${esc(figure.caption)}</p>${credit ? `<p class="caption">${esc(credit)}</p>` : ""}${guide.diagramButton ? `<button type="button" class="art-mini art-plate-open" ${guide.diagramButton}>展开图版与导读</button>` : ""}</figcaption></figure>`;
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
    const renderExhibit = (figure,index,identifier) => {
      const position=chapter.figures.indexOf(figure);
      return exhibition(figure,index,identifier,art && position!==-1 ? artGalleryPlate(figure,position,id) : undefined);
    };
    const featured = id==="art-03" ? 3 : -1;
    const gallery = chapter.figures.map((figure,index)=>index===featured ? "" : renderExhibit(figure,index,id)).join("");
    const lead = featured===-1 ? "" : renderExhibit(chapter.figures[featured],featured,id);
    const plan = `<ol class="lesson-timing">${timing}</ol>`;
    container.innerHTML = `<section class="long-plan"><h2>这一课怎么读</h2>
      <p class="caption">${summary.characters.toLocaleString("zh-CN")} 个正文汉字 · ${summary.figures} 项图版与媒体 · ${summary.minutes} 分钟学习安排</p>
      ${art ? `<details class="detail"><summary>展开学习安排</summary>${plan}</details>` : plan}
      <details class="detail"><summary>正文目录</summary><ol class="long-outline">${outline}</ol></details>
      <div class="inline-actions"><button type="button" class="secondary" data-jump="gallery-${id}">直接看图版与媒体</button></div>
      </section>
      ${art ? `<div class="art-read" data-art-reader><div class="long-prose">${reading}</div><aside class="art-evidence" aria-label="本节图证" data-art-evidence></aside></div>` : `<div class="long-prose">${reading}</div>`}
      <section class="long-gallery" id="gallery-${id}" tabindex="-1"><h2>图版与媒体</h2>
      <p class="caption">${art ? "点作品放大看，点示意里的线索读导读。" : "逐项查看图注中的线索。资料图档、教学图、示意与互动各有标注。"}</p>
      ${lead}<div class="exhibit-grid">${gallery}</div></section>`;
    for(const target of container.querySelectorAll("[data-plate-demo]")){
      const demo = demos.find(item=>item.id===target.dataset.plateDemo);
      if(demo)registerCleanup(mountDemo(target,demo));
    }
    if (art) {
      registerCleanup(mountArtReader(container, id, chapter, renderExhibit));
      registerCleanup(mountArtGallery(container, chapter, id));
    }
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
