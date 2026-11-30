import {artEvidence} from "./art-evidence.js";
import {landscapeComparisons, landscapeLinks, landscapeWorks} from "./landscape-guide.js";

const esc = text => String(text ?? "").replace(/[&<>"']/g, ch => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"})[ch]);
const mediaPath = file => `./media/${encodeURIComponent(file)}`;
const isImage = figure => ["archive","render"].includes(figure.kind);

function referenceList(references) {
  return references.map(([label,url,note])=>`<li><a href="${esc(url)}" target="_blank" rel="noopener noreferrer">${esc(label)}</a>${note ? `<p>${esc(note)}</p>`:""}</li>`).join("");
}

function landscapeCards(comparison, timeline) {
  return `<div class="art-guide-cards${timeline ? " is-timeline" : ""}">${comparison.map(([key,index])=>{
    const work=landscapeWorks[key], detail=work.details[index];
    const label=detail ? detail.name : `${work.artist} ${work.title}`;
    return `<button type="button" class="art-guide-choice" data-guide-work="${key}"${detail ? ` data-guide-detail="${index}"` : ""}>
      <img src="${mediaPath(work.image)}" alt="" loading="lazy"${detail ? ` class="art-guide-preview" style="object-position:${detail.x}% ${detail.y}%"` : ""}>
      <span class="art-guide-choice-label"><strong>${esc(label)}</strong><small>${esc(detail ? `${work.artist} ${work.title}` : work.date)}</small></span></button>`;
  }).join("")}</div>`;
}

export function artGalleryPlate(figure, index, lesson) {
  const comparison=lesson==="art-03" ? landscapeComparisons[index] : null;
  if(comparison) return {className:index===3 ? " art-guide-timeline" : "", html:`<div class="art-guide-card-title"><h4>${esc(figure.title)}</h4><p>${esc(figure.caption)}</p></div>${landscapeCards(comparison,index===3)}`};

  const trigger=lesson==="art-03" && index===0 ? 'data-guide-work="guo"' : `data-guide-plate="${index}"`;
  if(isImage(figure)) return {imageButton:trigger};
  if (figure.kind==="diagram") return {diagramButton:trigger};
  return {};
}

function markedImage({image,alt,details}) {
  return `<div class="art-gallery-viewport" data-guide-viewport tabindex="0" aria-label="图像查看区域"><div class="art-gallery-image" data-guide-image>
    <img src="${mediaPath(image)}" alt="${esc(alt)}">${details.map((detail,i)=>`<button type="button" class="art-gallery-point" data-guide-point="${i}" style="left:${detail.x}%;top:${detail.y}%" aria-label="${esc(detail.name)}" title="${esc(detail.name)}" aria-pressed="false">${i+1}</button>`).join("")}
  </div></div>`;
}

function zoomButtons() {
  return `<div class="art-gallery-controls" aria-label="图像缩放"><button type="button" data-guide-fit class="art-mini" aria-pressed="true">适合窗口</button><button type="button" data-guide-zoom class="art-mini" aria-pressed="false">放大细看</button></div>`;
}

export function mountArtGallery(container, chapter, lesson) {
  const dialog=document.createElement("dialog");
  dialog.className="art-gallery-dialog";
  dialog.setAttribute("aria-labelledby","art-gallery-heading");
  dialog.innerHTML=`<header class="art-gallery-head"><h2 id="art-gallery-heading"></h2><button type="button" class="art-mini" data-guide-close autofocus>关闭图版</button></header><div data-guide-body class="art-gallery-body"></div>`;
  container.append(dialog);
  const title=dialog.querySelector("h2"), body=dialog.querySelector("[data-guide-body]");
  const close=dialog.querySelector("[data-guide-close]");
  let invoker=null, activeWork=null;

  function setNotice(container,heading,text) {
    container.querySelector("strong").textContent=heading;
    container.querySelector("p").textContent=text;
  }

  function setZoom(zoomed, location) {
    const viewport=body.querySelector("[data-guide-viewport]");
    if(!viewport) return;
    viewport.classList.toggle("is-zoomed",zoomed);
    body.querySelector("[data-guide-fit]").setAttribute("aria-pressed",!zoomed);
    body.querySelector("[data-guide-zoom]").setAttribute("aria-pressed",zoomed);
    if(!zoomed){viewport.scrollTo(0,0);return;}
    const image=viewport.querySelector("[data-guide-image]");
    const align=()=>viewport.scrollTo({left:image.offsetWidth*(location?.x??50)/100-viewport.clientWidth/2,top:image.offsetTop+image.offsetHeight*(location?.y??50)/100-viewport.clientHeight/2});
    const bitmap=image.querySelector("img");
    if(bitmap.naturalWidth) align();
    else bitmap.addEventListener("load",align,{once:true});
  }

  function selectDetail(index) {
    const detail=activeWork?.details[index];
    if(!detail) return;
    setNotice(body.querySelector("[data-guide-notice]"),detail.name,detail.text);
    for(const button of body.querySelectorAll("[data-guide-point]")) button.setAttribute("aria-pressed",Number(button.dataset.guidePoint)===index);
    setZoom(true,detail);
  }

  function showWork(key, detailIndex) {
    const work=landscapeWorks[key];
    if(!work) return;
    activeWork=work;
    title.textContent=`${work.artist} ${work.title}`;
    body.innerHTML=`<div class="art-gallery-visual">${markedImage({image:work.image,alt:`${work.artist}${work.title}馆藏全幅`,details:work.details})}${zoomButtons()}</div>
      <section class="art-gallery-reading"><p class="art-gallery-meta">${esc(work.date)} · ${esc(work.size)}</p>
      <p>${esc(work.intro)}</p><div class="art-gallery-notice" data-guide-notice aria-live="polite"><strong>从哪里看起</strong><p>点画面上的位置，或从下方选一处。放大后可以在图上滚动查看。</p></div>
      <div class="art-gallery-detail-buttons" aria-label="查看画面局部">${work.details.map((detail,i)=>`<button type="button" class="art-mini" data-guide-point="${i}" aria-pressed="false">${esc(detail.name)}</button>`).join("")}</div>
      <details class="art-gallery-date"><summary>这个年份是怎么知道的</summary><p>${esc(work.dateNote)}</p></details>
      <p class="art-gallery-credit">${esc(work.title)}。国立故宫博物院，台北 · ${esc(work.accession)}${work.credit ? ` · ${esc(work.credit)}` : ""}</p>
      <ul class="art-gallery-links">${referenceList(landscapeLinks(work))}</ul><div class="art-gallery-swap" aria-label="切换其他挂轴">${Object.entries(landscapeWorks).filter(([id])=>id!==key).map(([id,other])=>`<button type="button" class="art-mini" data-guide-switch="${id}">看${esc(other.artist)}${esc(other.title)}</button>`).join("")}</div></section>`;
    body.scrollTop=0;
    if(Number.isInteger(detailIndex)) selectDetail(detailIndex);
  }

  function showPlate(index, pointIndex) {
    const figure=chapter.figures[index];
    if(!figure) return;
    activeWork=null;
    title.textContent=figure.title;
    const near=chapter.sections.findIndex((_,i)=>artEvidence(lesson,i).figures.includes(index));
    const section=chapter.sections[near];
    const {reference,extra,figures}=artEvidence(lesson,near);
    const imageFigure=isImage(figure) ? figure : figures.map(item=>typeof item==="number" ? chapter.figures[item] : item).find(item=>item?.kind==="archive");
    const point=figure.points?.[pointIndex];
    const points=figure.points?.map((text,i)=>`<li${i===pointIndex ? ' class="is-current"' : ""}>${esc(text)}</li>`).join("");
    const image=imageFigure && markedImage({image:imageFigure.key,alt:imageFigure.alt||imageFigure.title,details:[]});
    body.innerHTML=`${image ? `<div class="art-gallery-visual">${image}${zoomButtons()}${imageFigure!==figure ? `<p class="art-gallery-credit">相关图档 · ${esc(imageFigure.title)}</p>` : ""}</div>` : ""}
      <section class="art-gallery-reading">${point ? `<p class="art-gallery-meta">${esc(point)}</p>` : ""}<p>${esc(figure.caption)}</p>
      ${points ? `<ul class="art-gallery-points">${points}</ul>` : ""}
      ${section ? `<details class="art-gallery-date"${!image ? " open" : ""}><summary>相关正文 · ${esc(section.title)}</summary><p>${esc(section.paragraphs[0])}</p></details>` : ""}
      ${reference||extra ? `<ul class="art-gallery-links">${referenceList([reference,extra].filter(Boolean))}</ul>` : ""}
      ${isImage(figure) ? `<p><a href="${mediaPath(figure.key)}" target="_blank" rel="noopener">打开课内图档</a></p>` : ""}</section>`;
    body.scrollTop=0;
  }

  function open(event) {
    const button=event.target.closest("[data-guide-work],[data-guide-plate]");
    if(!button||dialog.open) return;
    invoker=button;
    // Open first so a selected image detail has measured dimensions when it moves the viewport.
    dialog.showModal();
    if(button.dataset.guideWork) showWork(button.dataset.guideWork,Number(button.dataset.guideDetail));
    else showPlate(Number(button.dataset.guidePlate),Number(button.dataset.guideNode));
    close.focus({preventScroll:true});
  }

  container.addEventListener("click",open);
  dialog.addEventListener("click",event=>{
    const button=event.target.closest("button");
    if(!button) return;
    if(button.hasAttribute("data-guide-close")) dialog.close();
    if(button.hasAttribute("data-guide-zoom")) setZoom(true);
    if(button.hasAttribute("data-guide-fit")){
      setZoom(false);
      body.querySelectorAll("[data-guide-point]").forEach(point=>point.setAttribute("aria-pressed","false"));
      if(activeWork) setNotice(body.querySelector("[data-guide-notice]"),"看回全图",activeWork.intro);
    }
    if(button.hasAttribute("data-guide-point")) selectDetail(Number(button.dataset.guidePoint));
    if(button.dataset.guideSwitch){showWork(button.dataset.guideSwitch);close.focus({preventScroll:true});}
  });
  dialog.addEventListener("close",()=>{if(invoker?.isConnected) invoker.focus({preventScroll:true});});
  return ()=>{
    container.removeEventListener("click",open);
    dialog.remove();
  };
}
