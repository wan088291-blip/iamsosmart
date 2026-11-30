const h = value => String(value ?? "").replace(/[&<>"']/g, ch => ({"&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;"}[ch]));
const buttons = choices => `<div class="controls">${choices.map((choice,i)=> `<button type="button" data-choice="${i}" aria-pressed="${i===0}">${h(choice)}</button>`).join("")}</div>`;
const live = '<p class="live" role="status"></p>';

function select(target, index) {
  target.querySelectorAll("[data-choice]").forEach(btn => btn.setAttribute("aria-pressed", String(+btn.dataset.choice===index)));
}

function imageStudy(target,demo) {
  target.innerHTML = `${buttons(demo.variants.map(item=>item.name))}
    <figure class="media-frame"><img loading="lazy" alt=""><figcaption aria-live="polite"></figcaption></figure>`;
  const image = target.querySelector("img");
  const caption = target.querySelector("figcaption");
  function show(index) {
    const item = demo.variants[index];
    image.src = item.file;
    image.alt = item.alt;
    caption.textContent = item.caption;
    select(target,index);
  }
  image.addEventListener("error",()=>{caption.textContent += " 图档未能打开，可在课程正文阅读观察提示。";});
  target.addEventListener("click",e=>{if(e.target.matches("[data-choice]"))show(+e.target.dataset.choice);});
  show(0);
}

function compositionStudy(target,demo) {
  target.innerHTML = `${buttons(demo.variants.map(item=>item.name))}
    <div class="demo-image" role="img" aria-label=""></div>${live}`;
  const frame = target.querySelector(".demo-image");
  const status = target.querySelector(".live");
  function show(index) {
    const item = demo.variants[index];
    frame.innerHTML = item.fields.map(([background,chip,scale,y]) => `<div class="comparison-field" style="background:${background}"><span class="comparison-chip" style="background:${chip};transform:translateY(${y || 0}px) scale(${scale || 1})"></span></div>`).join("");
    frame.setAttribute("aria-label",item.caption);
    status.textContent = item.caption;
    select(target,index);
  }
  target.addEventListener("click",e=>{if(e.target.matches("[data-choice]"))show(+e.target.dataset.choice);});
  show(0);
}

function audioStudy(target,demo) {
  target.innerHTML = `${buttons(demo.variants.map(item=>item.name))}
    ${demo.video ? `<video muted playsinline preload="none" poster="./media/desk-focused.webp" src="${h(demo.video)}" aria-label="原创阅读角的无声镜头"></video>` : ""}
    <div class="sound-visual" aria-hidden="true"></div>
    <audio controls preload="none" aria-label="${h(demo.title)}"></audio>${live}`;
  const audio = target.querySelector("audio");
  const clip = target.querySelector("video");
  const status = target.querySelector(".live");
  const visual = target.querySelector(".sound-visual");
  function show(index,play) {
    const item = demo.variants[index];
    audio.src = item.file;
    if (clip) {clip.pause(); clip.currentTime=0;}
    status.textContent = item.caption;
    visual.innerHTML = item.rhythm.map(v=>`<span style="height:${v}px"></span>`).join("");
    select(target,index);
    if (play) audio.play().catch(()=>{status.textContent += " 点击播放器可开始。";});
  }
  target.addEventListener("click",e=>{if(e.target.matches("[data-choice]"))show(+e.target.dataset.choice,true);});
  audio.addEventListener("error",()=>{status.textContent = "无法播放此音频；可以使用课内文字导读。";});
  if (clip) {
    const syncClip = () => {
      if (clip.readyState>0 && Math.abs(clip.currentTime-audio.currentTime)>.12) clip.currentTime=audio.currentTime;
    };
    audio.addEventListener("play",()=>{syncClip();clip.play().catch(()=>{});});
    audio.addEventListener("pause",()=>clip.pause());
    audio.addEventListener("timeupdate",syncClip);
    audio.addEventListener("seeked",syncClip);
    clip.addEventListener("playing",syncClip);
  }
  show(0,false);
  return ()=>{audio.pause(); clip?.pause();};
}

function layoutStudy(target,demo) {
  target.innerHTML = `${buttons(demo.variants.map(item=>item.name))}<article class="demo-poster"></article>${live}`;
  const board = target.querySelector(".demo-poster");
  const status = target.querySelector(".live");
  function show(index) {
    const item = demo.variants[index];
    board.dataset.style = item.style;
    board.innerHTML = `<b>${h(item.headline)}</b><span class="demo-date">${h(item.date)}</span><span>${h(item.detail)}</span>`;
    status.textContent = item.caption;
    select(target,index);
  }
  target.addEventListener("click",e=>{if(e.target.matches("[data-choice]"))show(+e.target.dataset.choice);});
  show(0);
}

function interactionStudy(target,demo) {
  target.innerHTML = `<div class="hci-stage"></div><div class="controls">${demo.actions.map((label,i)=>`<button type="button" data-action="${i}">${h(label)}</button>`).join("")}</div>${live}`;
  const board = target.querySelector(".hci-stage");
  const status = target.querySelector(".live");
  const controls = [...target.querySelectorAll("[data-action]")];
  let index = 0;
  function show() {
    const state = demo.states[index];
    board.innerHTML = state.rows.map(([text,changed])=>`<div class="${changed?"changed":""}">${h(text)}</div>`).join("");
    status.textContent = state.status;
    controls.forEach((button,i) => {button.disabled = state.transitions[i] === null;});
  }
  target.addEventListener("click",e=>{
    if(!e.target.matches("[data-action]"))return;
    const next = demo.states[index].transitions[+e.target.dataset.action];
    if(next!==null){index=next;show();}
  });
  show();
}

function spaceStudy(target,demo) {
  const abort = new AbortController();
  const download = demo.source ? `<a href="${h(demo.source)}" download>保存可编辑 Blender 文件</a>` : "";
  target.innerHTML = `<div class="canvas-view"><img loading="lazy" src="${h(demo.poster)}" alt="${h(demo.alt)}"></div>
    <div class="controls"><button type="button" data-launch>载入三维模型</button></div>
    <div hidden data-settings>${buttons(demo.variants.map(item=>item.name))}
      <div class="controls"><button type="button" data-camera="main">斜视复位</button><button type="button" data-camera="top">顶视</button></div>
    </div>${live}<div class="inline-actions"><a href="${h(demo.model)}" download>保存网页模型 GLB</a>${download}</div>`;
  const button = target.querySelector("[data-launch]");
  const frame = target.querySelector(".canvas-view");
  const settings = target.querySelector("[data-settings]");
  const status = target.querySelector(".live");
  let viewer;
  button.addEventListener("click", async ()=>{
    button.disabled = true;
    status.textContent = "正在从教材文件夹载入模型。";
    try {
      const {buildViewer} = await import("./space.js");
      if (abort.signal.aborted) return;
      viewer = await buildViewer(frame,demo,abort.signal);
      if (!viewer) return;
      frame.querySelector("img").hidden=true;
      button.hidden=true;
      settings.hidden=false;
      status.textContent = demo.variants[0].caption;
    } catch {
      status.textContent = "本浏览器暂时无法显示 WebGL。可看上面的静态图，或保存模型在 Blender 打开。";
      button.disabled = false;
    }
  });
  settings.addEventListener("click",e=>{
    if(e.target.matches("[data-choice]")){
      const index=+e.target.dataset.choice;
      viewer.setState(index);
      status.textContent=demo.variants[index].caption;
      select(target,index);
    }
    if(e.target.matches("[data-camera]")){viewer.chooseCamera(e.target.dataset.camera);status.textContent=e.target.textContent;}
  });
  return ()=>{abort.abort();viewer?.dispose();};
}

export function mountDemo(target,demo) {
  const renderers = {image:imageStudy,composition:compositionStudy,sound:audioStudy,layout:layoutStudy,hci:interactionStudy,space:spaceStudy};
  return renderers[demo.type](target,demo) || (()=>{});
}
