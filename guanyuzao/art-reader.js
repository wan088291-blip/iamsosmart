import {artEvidence} from "./art-evidence.js";
import {mountCourseAssistant} from "./course-assistant.js";

const esc = text => String(text ?? "").replace(/[&<>"']/g, ch => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"})[ch]);
const viewpoints = {
  fangyi: ["旋转看器物","查看礼器的盖、侧面和足。切到俯视，找容器开口。"],
  cave: ["转动看窟室结构","教学模型。比较站在入口与从上方看时，能不能同时看到墙面和窟顶。"],
  landscape: ["转动看前、中、远三层","教学空间示意。用侧视辨认三层深度，再回正面看它们怎样叠起来。"],
  relief: ["比较正光和掠射光","教学浮雕。在相同机位换光，找阴影勾出的高边、刻痕与凹处。"],
  lighting: ["在群像空间里切换布光","教学空间示意。保持人物位置，比较均匀光与侧向集中布光。"],
  gallery: ["在小展厅里换观看位置","教学空间示意。在三处视角看画面尺度、读图距离与前后遮挡。"],
  print: ["依次叠印三层色版","教学模拟。试着错开上层，看套准变化在哪些边缘露出。"]
};
const details = {
  "spring-middle": [0,30,100,40,"山腰与浅地"],
  "spring-bottom": [0,57,100,43,"近景树石"],
  "spring-top": [0,0,100,45,"主峰与上部"],
  "night-center": [27,31,52,53,"中央人物与手势"],
  "tuke-material": [10,38,80,59,"毛皮、金链与手套"],
  "monet-water": [14,44,74,53,"倒影与水面色点"]
};

function referenceBlock(reference) {
  if (!reference) return "";
  const [name,url,instruction]=reference;
  return `<li><a href="${esc(url)}" target="_blank" rel="noopener noreferrer">${esc(name)}</a><p>${esc(instruction)}</p></li>`;
}

export function mountArtReader(container,id,chapter,exhibition) {
  const workspace=container.querySelector("[data-art-reader]");
  const panel=workspace.querySelector("[data-art-evidence]");
  const sections=[...workspace.querySelectorAll(".long-section")];
  const figureAt=entry=>typeof entry==="number" ? chapter.figures[entry] : entry;
  const assistant=mountCourseAssistant(workspace);
  let active=-1, frame=0, cleanupModel=()=>{}, dispose=false, pinned=false, mobileTrigger=null;
  let selectedByJump=false;
  let modelState=0;

  function update(index) {
    if (dispose || index===active) return;
    cleanupModel();
    cleanupModel=()=>{};
    modelState++;
    active=index;
    const {figures,reference,model,detail,extra}=artEvidence(id,index);
    const entries=figures.map(figureAt).filter(Boolean);
    const section=chapter.sections[index];
    const source=entries[0];
    const options=entries.map((item,i)=>`<option value="${i}">${esc(item.title)}</option>`).join("");
    const [viewTitle,viewHint]=viewpoints[model]||[];
    sections.forEach((element,i)=>element.classList.toggle("is-reading",i===index));
    panel.innerHTML=`<div class="art-evidence-bar"><div><p>图证 · ${index+1} / ${sections.length}</p><h3>${esc(section.title)}</h3></div><button type="button" class="art-mini art-panel-close" data-art-action="close">关闭</button><button type="button" class="art-mini" data-art-action="ask" aria-label="向 DeepSeek 提问">问 AI</button></div>
      <div class="art-evidence-body">
        <label class="art-select">本节材料<select data-art-select>${options}</select></label>
        <div class="art-proof" data-art-proof></div>
        ${detail ? `<div class="art-detail-controls"><button class="art-mini" type="button" data-art-action="detail" aria-pressed="false">放大局部</button><button class="art-mini" type="button" data-art-action="whole" aria-pressed="true">查看全图</button></div>`:""}
        ${model ? `<div class="art-model-area"><button type="button" class="art-mini art-model-button" data-art-action="model" aria-expanded="false">${esc(viewTitle)}</button><p>${esc(viewHint)}</p><div data-art-model></div></div>`:""}
        ${reference||extra ? `<details class="art-references" open><summary>到原馆进一步看</summary><ul>${referenceBlock(reference)}${referenceBlock(extra)}</ul></details>`:""}
        <button class="art-mini art-copy-button" type="button" data-art-action="copy">复制本节与图注</button>
      </div>`;
    setFigure(source);
    if(details[detail]) zoomDetail(details[detail]);
    panel.scrollTop=0;
    assistant.setContext({title:section.title,paragraphs:section.paragraphs,entries,reference});
    const phone=sections[index].querySelector("[data-art-mobile]");
    if (phone) phone.querySelector("summary").textContent="查看本节图证与延伸作品";
  }

  function setFigure(figure) {
    const proof=panel.querySelector("[data-art-proof]");
    proof.innerHTML=figure ? exhibition(figure,0,`focus-${id}-${active}`).replace('<p class="plate-type">1 · ','<p class="plate-type">') : "";
    proof.querySelector("img")?.setAttribute("loading","eager");
    panel.querySelector("[data-art-action=detail]")?.setAttribute("aria-pressed","false");
    panel.querySelector("[data-art-action=whole]")?.setAttribute("aria-pressed","true");
  }

  function zoomDetail([x,y,w,h,name]) {
    const proof=panel.querySelector("[data-art-proof]");
    const img=proof.querySelector("img");
    if(!img) return;
    const link=img.parentElement;
    const sizeCrop=()=>{
      if(!img.naturalWidth) return;
      link.classList.add("art-crop");
      link.style.setProperty("--crop-ratio",String(img.naturalWidth*w/(img.naturalHeight*h)));
      img.style.width=`${10000/w}%`;
      img.style.left=`${-100*x/w}%`;
      img.style.top=`${-100*y/h}%`;
    };
    if(img.complete) sizeCrop();
    else img.addEventListener("load",sizeCrop,{once:true});
    proof.querySelector("h4").textContent+=" · "+name;
    panel.querySelector("[data-art-action=detail]").setAttribute("aria-pressed","true");
    panel.querySelector("[data-art-action=whole]").setAttribute("aria-pressed","false");
  }

  function onScroll() {
    if(frame || pinned || selectedByJump || panel.contains(document.activeElement) || workspace.offsetWidth===0) return;
    frame=requestAnimationFrame(()=>{
      frame=0;
      if(pinned || selectedByJump || panel.contains(document.activeElement)) return;
      const scanLine=Math.min(window.innerHeight*.4,310);
      let index=0;
      for(let i=0;i<sections.length;i++){
        if(sections[i].getBoundingClientRect().top<=scanLine) index=i;
        else break;
      }
      update(index);
    });
  }

  function onReadingInput(event) {
    if(panel.contains(event.target) || event.target.closest?.("dialog")) return;
    if(event.type==="keydown" && !["PageDown","PageUp","ArrowDown","ArrowUp","Home","End"," "].includes(event.key)) return;
    selectedByJump=false;
    if(panel.contains(document.activeElement)) document.activeElement.blur();
  }

  container.addEventListener("click",event=>{
    const jump=event.target.closest("[data-jump]")?.dataset.jump;
    const index=sections.findIndex(section=>section.id===jump);
    if(index===-1) return;
    selectedByJump=true;
    update(index);
  });

  for(let i=0;i<sections.length;i++){
    const {figures,reference,extra}=artEvidence(id,i);
    const figure=figureAt(figures[0]);
    sections[i].querySelector("p").insertAdjacentHTML("afterend",`<div class="art-mobile" data-art-mobile><details open><summary>本节图证与延伸作品</summary>
      ${figure ? exhibition(figure,0,`narrow-${id}-${i}`).replace('<p class="plate-type">1 · ','<p class="plate-type">') : ""}
      <ul>${referenceBlock(reference)}${referenceBlock(extra)}</ul>
      <button type="button" class="art-mini" data-art-phone-model="${i}">使用图证和互动面板</button></details></div>`);
  }
  workspace.insertAdjacentHTML("beforeend",'<button type="button" class="art-mini art-float" data-art-action="ask">问 DeepSeek</button>');

  panel.addEventListener("change",event=>{
    if(!event.target.matches("[data-art-select]")) return;
    const selected=artEvidence(id,active).figures[Number(event.target.value)];
    setFigure(figureAt(selected));
  });
  workspace.addEventListener("click",async event=>{
    const narrow=event.target.closest("[data-art-phone-model]");
    if(narrow){
      const i=Number(narrow.dataset.artPhoneModel);
      pinned=true;
      mobileTrigger=narrow;
      update(i);
      panel.classList.add("show-art-panel");
      panel.querySelector("[data-art-action=close]").focus({preventScroll:true});
      return;
    }
    const button=event.target.closest("[data-art-action]");
    if(!button) return;
    const {figures,model,detail}=artEvidence(id,active);
    if(button.dataset.artAction==="close"){
      panel.classList.remove("show-art-panel");
      pinned=false;
      mobileTrigger?.focus({preventScroll:true});
      mobileTrigger=null;
      onScroll();
    }
    if(button.dataset.artAction==="ask") assistant.open();
    if(button.dataset.artAction==="copy") await assistant.copyContext(button);
    if(button.dataset.artAction==="whole") setFigure(figureAt(figures[Number(panel.querySelector("[data-art-select]").value)]));
    if(button.dataset.artAction==="detail" && detail){
      setFigure(figureAt(figures[0]));
      panel.querySelector("select").value="0";
      zoomDetail(details[detail]);
    }
    if(button.dataset.artAction==="model" && model){
      const target=panel.querySelector("[data-art-model]");
      if(target.childElementCount){modelState++;cleanupModel();cleanupModel=()=>{};target.replaceChildren();button.setAttribute("aria-expanded","false");return;}
      const token=++modelState;
      button.setAttribute("aria-expanded","true");
      target.innerHTML='<p role="status">正在载入互动…</p>';
      try {
        const {mountArtStudy}=await import("./art-study.js");
        if (dispose || modelState!==token || !target.isConnected || button.getAttribute("aria-expanded")!=="true") return;
        const unmount=await mountArtStudy(target,model);
        if (dispose || modelState!==token || !target.isConnected || button.getAttribute("aria-expanded")!=="true") unmount();
        else cleanupModel=unmount;
      } catch {
        if (target.isConnected) target.textContent="互动暂时无法载入。请查看本节图版或原馆链接。";
      }
    }
  });
  update(0);
  window.addEventListener("scroll",onScroll,{passive:true});
  window.addEventListener("resize",onScroll,{passive:true});
  const readingEvents=["wheel","touchmove","keydown","pointerdown"];
  for(const type of readingEvents) window.addEventListener(type,onReadingInput,{passive:true});
  return ()=>{
    dispose=true;
    cancelAnimationFrame(frame);
    cleanupModel();
    assistant.dispose();
    window.removeEventListener("scroll",onScroll);
    window.removeEventListener("resize",onScroll);
    for(const type of readingEvents) window.removeEventListener(type,onReadingInput);
  };
}
