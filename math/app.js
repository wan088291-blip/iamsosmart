import {units, core, problems} from "./catalog.js";
import {recaps} from "./recaps.js";
import {contextText, copyText, initAssistant, manualCopy} from "./assistant.js";

const main = document.getElementById("main-content");
const assistant = initAssistant(document.getElementById("course-assistant"));
const narrow = matchMedia("(max-width: 960px)");
const storage = "math-workbench:";
const index = new Map(units.flatMap((unit) => unit.lessons.map((item) => [item.id, {...item, unit}])));
const coreSet = new Set(core);
const dataFiles = new Map([
  ["l04", { path: "nist-norris.json", title: "Norris · 36 组臭氧监测仪校准数据" }],
  ["a08", { path: "nist-pontius.json", title: "Pontius · 40 组载荷传感器校准数据" }],
]);
const escapeHtml = (value) => String(value ?? "").replace(/[&<>"']/g, (character) => ({"&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"})[character]);
const hashId = /^[a-z][a-z0-9-]{0,63}$/;

let view = null;
let loading = null;
let catalogView = "home";
let catalogRequest = 0;

function getLocal(key, fallback) {
  try { return JSON.parse(localStorage.getItem(storage + key)) ?? fallback; }
  catch { return fallback; }
}

function setLocal(key, value) {
  try { localStorage.setItem(storage + key, JSON.stringify(value)); return true; }
  catch { return false; }
}

function progress() {
  return getLocal("progress", {completed: {}, last: null});
}

function lessonHref(id, section = "", evidence = "", track = "") {
  const params = new URLSearchParams();
  if (section) params.set("section", section);
  if (evidence) params.set("evidence", evidence);
  if (track === "core") params.set("path", track);
  return `#/lesson/${id}${params.size ? `?${params}` : ""}`;
}

function getRoute() {
  const [path, query = ""] = location.hash.split("?");
  const params = new URLSearchParams(query);
  const course = /^#\/lesson\/([a-z0-9-]+)\/?$/.exec(path);
  if (course) return {name: "lesson", id: course[1], section: params.get("section"), evidence: params.get("evidence"), track: params.get("path") === "core" ? "core" : ""};
  if (path === "#/core") return {name: "core"};
  if (path === "#/courses") return {name: "courses", unit: params.get("unit")};
  if (path === "#/questions") return {name: "questions", problem: params.get("topic")};
  return {name: "home"};
}

function mathText(source, display) {
  const fallback = escapeHtml(source);
  if (!globalThis.katex) return `<code>${fallback}</code>`;
  try {
    return globalThis.katex.renderToString(source, {displayMode: display, trust: false, throwOnError: false, strict: "ignore"});
  } catch {
    return `<code>${fallback}</code>`;
  }
}

function richText(value, section, lesson, track, body = true) {
  const source = String(value ?? "");
  const tokens = /\\\[([\s\S]+?)\\\]|\\\(([\s\S]+?)\\\)|\$\$([\s\S]+?)\$\$|\$([^$\r\n]+?)\$|\*\*([^*]+?)\*\*|`([^`]+?)`|\[证据:([a-z][a-z0-9-]*)\]/g;
  let content = "";
  let start = 0;
  for (const token of source.matchAll(tokens)) {
    content += escapeHtml(source.slice(start, token.index));
    const [, block, inline, dollarBlock, dollarInline, strong, code, evidence] = token;
    if (block !== undefined || dollarBlock !== undefined) content += `<span class="equation">${mathText(block ?? dollarBlock, true)}</span>`;
    else if (inline !== undefined || dollarInline !== undefined) content += mathText(inline ?? dollarInline, false);
    else if (strong !== undefined) content += `<strong>${richText(strong, section, lesson, track, false)}</strong>`;
    else if (code !== undefined) content += `<code>${escapeHtml(code)}</code>`;
    else if (body && section?.evidence.some((item) => item.id === evidence)) {
      const number = section.evidence.findIndex((item) => item.id === evidence) + 1;
      content += `<a class="evidence-ref" href="${escapeHtml(lessonHref(lesson, section.id, evidence, track))}" aria-label="查看证据 ${number}">图证 ${number}</a>`;
    } else content += escapeHtml(token[0]);
    start = token.index + token[0].length;
  }
  return content + escapeHtml(source.slice(start));
}

function paragraphs(items) {
  return items.map((item) => `<p>${richText(item)}</p>`).join("");
}

function currentTitle(page) {
  document.title = page ? `${page}｜数学工作台` : "数学工作台｜从基础到建模与推断";
}

function pageStatus(title, description, action) {
  main.innerHTML = `<section class="wrap page-status"><h1>${escapeHtml(title)}</h1><p>${escapeHtml(description)}</p>${action}</section>`;
  main.setAttribute("aria-busy", "false");
}

function lessonLink(id, track = "") {
  const item = index.get(id);
  return item ? `<a href="${escapeHtml(lessonHref(id, "", "", track))}">${escapeHtml(item.title)}</a>` : "";
}

function completedLabel(id, saved) {
  return saved.completed?.[id] ? `<span class="completion-mark" aria-label="已完成">✓</span>` : "";
}

function catalogLessons(ids, saved, track = "") {
  return ids.map((id) => {
    const item = index.get(id);
    if (!item) return "";
    const tag = track === "core" ? item.unit.title : coreSet.has(id) ? "主干" : "";
    return `<li><a class="catalog-lesson" href="${escapeHtml(lessonHref(id, "", "", track))}"><span>${escapeHtml(item.title)}</span><span class="lesson-meta">${escapeHtml(tag)}${completedLabel(id, saved)}</span></a></li>`;
  }).join("");
}

function renderHome() {
  const saved = progress();
  const last = saved.last && index.get(saved.last.id);
  return `<div class="wrap home-page">
    <section class="intro intro-oil" aria-labelledby="home-intro-title">
      <div class="intro-content">
        <p class="intro-kicker">从基础到建模与推断</p>
        <h1 id="home-intro-title">数学工作台</h1>
        <p class="intro-line">把一个问题算一遍，换个条件，再看原来的结论还成不成立。</p>
        <div class="intro-actions"><a class="action" href="#/core">走一遍 ${core.length} 节主干</a><a class="text-action" href="${lessonHref("l04")}">试读最小二乘 <span aria-hidden="true">→</span></a></div>
        ${last ? `<p class="continue-link">上次读到 <a href="${escapeHtml(lessonHref(last.id, saved.last.section || ""))}">${escapeHtml(last.title)}</a></p>` : ""}
      </div>
      <figure class="intro-art"><img src="../assets/cover-art/snow-ferry-1120.webp" srcset="../assets/cover-art/snow-ferry-640.webp 640w, ../assets/cover-art/snow-ferry-1120.webp 1120w" sizes="(max-width: 840px) calc(100vw - 72px), 45vw" alt="" width="1120" height="747" fetchpriority="high"></figure>
      <div class="intro-questions" aria-label="三种学习入口">
        <a href="#/core"><strong>主干通读</strong><span>从表示、近似和变化走到推断。</span></a>
        <a href="#/courses"><strong>完整目录</strong><span>按六个单元重读，查明先修。</span></a>
        <a href="#/questions"><strong>按问题查找</strong><span>从手头一个问题回到用得上的数学。</span></a>
      </div>
    </section>
    <section class="subject-list" aria-labelledby="subjects-title"><h2 id="subjects-title">课程单元</h2><div class="subjects">${units.map((unit) => `<a href="#/courses?unit=${encodeURIComponent(unit.id)}"><strong>${escapeHtml(unit.title)}</strong><span>${unit.lessons.length} 节</span><p>${escapeHtml(unit.description)}</p></a>`).join("")}</div></section>
  </div>`;
}

function renderCatalog(route) {
  const saved = progress();
  if (route.name === "core") {
    const finished = core.filter((id) => saved.completed?.[id]).length;
    return `<div class="wrap catalog-page"><div class="page-heading"><h1>主干通读</h1><p>${core.length} 节 · 已完成 ${finished} 节</p></div><ol class="lesson-list ordered">${catalogLessons(core, saved, "core")}</ol></div>`;
  }
  if (route.name === "courses") {
    const active = units.find((unit) => unit.id === route.unit);
    return `<div class="wrap catalog-page"><div class="page-heading"><h1>完整目录</h1><p>${index.size} 节长课，分 ${units.length} 个单元。</p></div>
      <nav class="local-nav" aria-label="按单元筛选"><a href="#/courses"${active ? "" : ' aria-current="page"'}>全部</a>${units.map((unit) => `<a href="#/courses?unit=${encodeURIComponent(unit.id)}"${unit === active ? ' aria-current="page"' : ""}>${escapeHtml(unit.title)}</a>`).join("")}</nav>
      <div class="unit-list">${(active ? [active] : units).map((unit) => `<section class="catalog-unit"><h2>${escapeHtml(unit.title)}</h2><p>${escapeHtml(unit.description)}</p><ul class="lesson-list">${catalogLessons(unit.lessons.map((item) => item.id), saved)}</ul></section>`).join("")}</div></div>`;
  }
  if (route.name === "questions") {
    const selected = problems.find((topic) => topic.id === route.problem);
    return `<div class="wrap catalog-page questions-page"><div class="page-heading"><h1>按问题查找</h1><p>从需要判断的事出发，按顺序找到对应课程。</p></div>
      <nav class="local-nav" aria-label="问题类别"><a href="#/questions"${selected ? "" : ' aria-current="page"'}>全部</a>${problems.map((topic) => `<a href="#/questions?topic=${encodeURIComponent(topic.id)}"${selected === topic ? ' aria-current="page"' : ""}>${escapeHtml(topic.title)}</a>`).join("")}</nav>
      <div class="question-list">${(selected ? [selected] : problems).map((topic) => `<section><h2>${escapeHtml(topic.title)}</h2><p>${escapeHtml(topic.description)}</p><ol class="lesson-list ordered">${catalogLessons(topic.lessons, saved)}</ol></section>`).join("")}</div></div>`;
  }
  return renderHome();
}

function evidenceId(section, evidence, mode) {
  return `${mode}-evidence-${section.id}-${evidence.id}`;
}

function evidenceMarkup(item, section, mode) {
  const id = evidenceId(section, item, mode);
  const text = item.text ? `<p>${richText(item.text)}</p>` : "";
  const steps = item.steps?.length ? `<ol class="steps">${item.steps.map((step) => `<li>${richText(step)}</li>`).join("")}</ol>` : "";
  const demo = item.type === "demo" && item.demo ? `<div data-experiment="${escapeHtml(item.demo)}"></div>` : "";
  return `<div class="evidence-content" id="${escapeHtml(id)}" tabindex="-1">${text}${steps}${demo}</div>`;
}

function inlineEvidence(item, section) {
  return `<details class="inline-evidence" data-inline-evidence="${escapeHtml(item.id)}"><summary>${escapeHtml(item.title)}</summary>${evidenceMarkup(item, section, "inline")}</details>`;
}

function sectionMarkup(section, id, track) {
  const shown = new Set();
  const body = section.body.map((item, index) => {
    const paragraph = `<p>${richText(item, section, id, track)}</p>`;
    const refs = [...item.matchAll(/\[证据:([a-z][a-z0-9-]*)\]/g)].map((match) => match[1]);
    const attachments = section.evidence.filter((evidence) => !shown.has(evidence.id) && (refs.includes(evidence.id) || (index === 0 && !section.body.some((line) => line.includes(`[证据:${evidence.id}]`)))));
    attachments.forEach((evidence) => shown.add(evidence.id));
    return paragraph + attachments.map((evidence) => inlineEvidence(evidence, section)).join("");
  }).join("");
  return `<section class="lesson-section" data-section="${escapeHtml(section.id)}" tabindex="-1"><h2>${escapeHtml(section.title)}</h2>${body}<div class="inline-tools"><button type="button" class="control" data-action="ask">问本节</button><button type="button" class="control" data-action="copy">复制本节</button><span class="feedback" role="status" data-copy-state></span></div></section>`;
}

function externalSource(source) {
  try {
    const url = new URL(source.url);
    if (!["http:", "https:"].includes(url.protocol)) return "";
    return `<li><a href="${escapeHtml(url.href)}" target="_blank" rel="noopener noreferrer">${escapeHtml(source.title)}</a>${source.note ? `<p>${richText(source.note)}</p>` : ""}</li>`;
  } catch { return ""; }
}

function getContext(lesson, section) {
  return {
    id: `${lesson.id}/${section.id}`,
    lessonTitle: lesson.title,
    sectionTitle: section.title,
    body: section.body,
    evidence: section.evidence.map((item) => [item.title, item.text, ...(item.steps || [])].filter(Boolean).join("\n"))
  };
}

function navigation(lesson, track) {
  const sequence = track === "core" ? core : index.get(lesson.id).unit.lessons.map((item) => item.id);
  const i = sequence.indexOf(lesson.id);
  const before = i > 0 ? index.get(sequence[i - 1]) : null;
  const after = i >= 0 ? index.get(sequence[i + 1]) : null;
  const item = (arc, label) => arc ? `<a href="${escapeHtml(lessonHref(arc.id, "", "", track))}"><small>${label}</small><strong>${escapeHtml(arc.title)}</strong></a>` : "";
  return `<nav class="lesson-navigation" aria-label="相邻课程">${item(before, "上一课")}${item(after, "下一课")}</nav>`;
}

function exerciseMarkup(exercise) {
  const hints = exercise.hints.map((hint, i) => `<details class="reading-detail"><summary>提示 ${i + 1}</summary><p>${richText(hint)}</p></details>`).join("");
  return `<section class="study-note" id="independent-exercise"><h2>独立练习</h2><p>${richText(exercise.prompt)}</p>${hints}<details class="reading-detail"><summary>核对答案</summary>${paragraphs(exercise.solution)}</details></section>`;
}

function readerMarkup(lesson, track) {
  const entry = index.get(lesson.id);
  const saved = progress();
  const prerequisites = entry.prerequisites.map((id) => lessonLink(id)).filter(Boolean);
  const links = lesson.links.map((item) => index.has(item.id) ? `<li><a href="${lessonHref(item.id)}">${escapeHtml(item.label || index.get(item.id).title)}</a></li>` : "").join("");
  const recall = entry.prerequisites.map((id) => `<li>${lessonLink(id)}<p>${richText(recaps[id])}</p></li>`).join("");
  const sources = lesson.sources.map(externalSource).join("");
  const data = dataFiles.get(lesson.id);
  const dataLink = data ? `<li><a href="./data/${data.path}" download>下载 ${data.title}</a><p>JSON 包含按 x、y 排列的观测数据及认证结果。</p></li>` : "";
  const sourcePanel = sources || dataLink ? `<details class="reading-detail study-note"><summary>阅读来源与进一步查证</summary><ul class="reference-list">${dataLink}${sources}</ul></details>` : "";
  const corePage = track === "core";
  return `<div class="wrap reader"><div class="lesson-heading">
    <div class="crumbs"><a href="${corePage ? "#/core" : `#/courses?unit=${encodeURIComponent(entry.unit.id)}`}">${escapeHtml(corePage ? "主干通读" : entry.unit.title)}</a><span aria-hidden="true">/</span><span>${lesson.minutes} 分钟</span></div>
    <h1>${escapeHtml(lesson.title)}</h1><p>${escapeHtml(lesson.objective)}</p>
    ${prerequisites.length ? `<p class="prerequisites"><strong>先修</strong> ${prerequisites.join(" · ")}</p>` : ""}
    ${recall ? `<details class="reading-detail recall"><summary>先修短讲</summary><ul class="reference-list">${recall}</ul></details>` : ""}
  </div>
  <div class="reader-grid${getLocal("sidebar-collapsed", false) ? " sidebar-collapsed" : ""}">
    <aside class="toc" aria-label="本课目录"><div class="toc-frame"><button class="control toc-toggle" data-action="toggle-sidebar" type="button" aria-expanded="${!getLocal("sidebar-collapsed", false)}" aria-controls="lesson-outline">目录 <span aria-hidden="true">▾</span></button><div class="toc-content" id="lesson-outline"><ol>${lesson.sections.map((section) => `<li><a data-toc="${escapeHtml(section.id)}" href="${escapeHtml(lessonHref(lesson.id, section.id, "", track))}">${escapeHtml(section.title)}</a></li>`).join("")}</ol><a class="toc-practice" href="#independent-exercise">独立练习 <span aria-hidden="true">↓</span></a></div></div></aside>
    <div class="reading-region"><div class="reading-grid"><article class="lesson-body" aria-label="课程正文">${lesson.sections.map((section) => sectionMarkup(section, lesson.id, track)).join("")}</article><aside class="proof" aria-label="对应图证与推导" data-proof></aside></div>
    <div class="lesson-end">${exerciseMarkup(lesson.exercise)}${links ? `<section class="study-note"><h2>换个问题继续学</h2><ul class="reference-list">${links}</ul></section>` : ""}${sourcePanel}
      <section class="study-note" aria-labelledby="notes-title"><h2 id="notes-title">本课笔记</h2><textarea data-note aria-label="本课笔记" rows="5" placeholder="记录你能复算的结论，或留下一条疑问。">${escapeHtml(getLocal(`note:${lesson.id}`, ""))}</textarea><div class="note-actions"><button class="action" type="button" data-action="complete" aria-pressed="${!!saved.completed?.[lesson.id]}">${saved.completed?.[lesson.id] ? "已完成 · 取消标记" : "标记完成"}</button><span class="feedback" role="status" data-note-state></span></div></section>
      ${navigation(lesson, track)}
    </div></div>
  </div></div>`;
}

let experimentModule;
async function mountExample(element) {
  if (!element || element.dataset.mounted) return;
  element.dataset.mounted = "pending";
  try {
    experimentModule ||= import("./experiments.js");
    const {mountExperiment} = await experimentModule;
    if (!element.isConnected) return;
    element.disposeExperiment = mountExperiment(element, element.dataset.experiment);
    element.dataset.mounted = "true";
  } catch {
    experimentModule = null;
    if (element.isConnected) {
      element.textContent = "交互暂未加载。可以用正文给出的数据手工核对。";
      delete element.dataset.mounted;
    }
  }
}

function clearExperiments(container) {
  container.querySelectorAll("[data-experiment]").forEach((element) => element.disposeExperiment?.());
}

function mountReader(lesson, track) {
  main.innerHTML = readerMarkup(lesson, track);
  const reader = main.querySelector(".reader");
  const proof = reader.querySelector("[data-proof]");
  const grid = reader.querySelector(".reader-grid");
  const sections = [...reader.querySelectorAll(".lesson-section")];
  const tocLinks = [...reader.querySelectorAll("[data-toc]")];
  const events = new AbortController();
  const options = {signal: events.signal};
  let active = null;
  let chosen = null;
  let scrollFrame = 0;
  let explicitJump = 0;

  function renderProof(section, evidence) {
    clearExperiments(proof);
    proof.innerHTML = `<div class="proof-header"><div><span class="eyebrow">图证与推导</span><h2>${escapeHtml(section.title)}</h2></div><button type="button" class="control" data-action="ask">问本节</button></div>
      <div class="proof-inner">${section.evidence.length > 1 ? `<label class="field evidence-select">本节材料<select data-proof-select>${section.evidence.map((item) => `<option value="${escapeHtml(item.id)}"${item === evidence ? " selected" : ""}>${escapeHtml(item.title)}</option>`).join("")}</select></label>` : ""}
      ${evidence ? `<h3 class="proof-title">${escapeHtml(evidence.title)}</h3>${evidenceMarkup(evidence, section, "panel")}` : ""}
      <div class="proof-tools"><button type="button" class="control" data-action="copy">复制本节</button><span class="feedback" role="status" data-copy-state></span></div></div>`;
    proof.scrollTop = 0;
    if (!narrow.matches) mountExample(proof.querySelector("[data-experiment]"));
  }

  function select(section, evidenceId) {
    if (!section) return;
    const evidence = section.evidence.find((item) => item.id === evidenceId) || (section === active ? chosen : section.evidence[0]);
    if (active === section && chosen === evidence) return;
    active = section;
    chosen = evidence;
    tocLinks.forEach((link) => {
      if (link.dataset.toc === section.id) link.setAttribute("aria-current", "location");
      else link.removeAttribute("aria-current");
    });
    renderProof(section, evidence);
    const saved = progress();
    setLocal("progress", {...saved, last: {id: lesson.id, section: section.id}});
  }

  function go(sectionId, selectedEvidence) {
    const section = lesson.sections.find((item) => item.id === sectionId) || lesson.sections[0];
    select(section, selectedEvidence);
    if (!sectionId && !selectedEvidence) return;
    explicitJump = performance.now() + 500;
    const target = sections.find((element) => element.dataset.section === section.id);
    if (target) target.scrollIntoView({block: "start", behavior: "instant"});
    if (selectedEvidence && chosen?.id === selectedEvidence) {
      if (narrow.matches) {
        const detail = [...target.querySelectorAll("[data-inline-evidence]")].find((element) => element.dataset.inlineEvidence === selectedEvidence);
        if (detail) {
          detail.open = true;
          mountExample(detail.querySelector("[data-experiment]"));
          detail.scrollIntoView({block: "nearest", behavior: "instant"});
          detail.querySelector("summary").focus({preventScroll: true});
        }
      } else proof.querySelector(".evidence-content")?.focus({preventScroll: true});
    } else target?.focus({preventScroll: true});
  }

  function scrollSync() {
    if (scrollFrame || performance.now() < explicitJump) return;
    scrollFrame = requestAnimationFrame(() => {
      scrollFrame = 0;
      const scanLine = Math.min(window.innerHeight * 0.34, 285);
      let i = 0;
      while (i + 1 < sections.length && sections[i + 1].getBoundingClientRect().top <= scanLine) i += 1;
      select(lesson.sections[i]);
    });
  }

  function alignPanel() {
    if (!narrow.matches) mountExample(proof.querySelector("[data-experiment]"));
    scrollSync();
  }

  function sectionFor(button) {
    const id = button.closest("[data-section]")?.dataset.section;
    return lesson.sections.find((section) => section.id === id) || active;
  }

  reader.addEventListener("click", async (event) => {
    const button = event.target.closest("[data-action]");
    if (!button) return;
    if (button.dataset.action === "toggle-sidebar") {
      const collapsed = grid.classList.toggle("sidebar-collapsed");
      button.setAttribute("aria-expanded", String(!collapsed));
      setLocal("sidebar-collapsed", collapsed);
    }
    if (button.dataset.action === "ask" && sectionFor(button)) assistant.open(getContext(lesson, sectionFor(button)), button);
    if (button.dataset.action === "copy" && sectionFor(button)) {
      const text = contextText(getContext(lesson, sectionFor(button)));
      const response = button.parentElement.querySelector("[data-copy-state]");
      try { await copyText(text); response.textContent = "已复制。"; }
      catch { response.textContent = "请手动复制选中的文字。"; manualCopy(button.parentElement, text); }
    }
    if (button.dataset.action === "complete") {
      const saved = progress();
      const completed = {...saved.completed};
      const finished = !completed[lesson.id];
      if (finished) completed[lesson.id] = true;
      else delete completed[lesson.id];
      const message = reader.querySelector("[data-note-state]");
      if (!setLocal("progress", {...saved, completed})) { message.textContent = "浏览器未能保存完成标记。"; return; }
      button.setAttribute("aria-pressed", String(finished));
      button.textContent = finished ? "已完成 · 取消标记" : "标记完成";
      message.textContent = "已更新完成状态。";
    }
  }, options);
  reader.addEventListener("change", (event) => {
    if (!event.target.matches("[data-proof-select]")) return;
    const selected = event.target.value;
    select(active, selected);
    proof.querySelector("[data-proof-select]")?.focus({preventScroll: true});
    history.replaceState(null, "", lessonHref(lesson.id, active.id, selected, track));
  }, options);
  reader.addEventListener("toggle", (event) => {
    if (event.target.matches(".inline-evidence[open]")) mountExample(event.target.querySelector("[data-experiment]"));
  }, {...options, capture: true});
  reader.querySelector("[data-note]").addEventListener("input", (event) => {
    const stored = setLocal(`note:${lesson.id}`, event.target.value);
    reader.querySelector("[data-note-state]").textContent = stored ? "已保存在此浏览器。" : "浏览器未能保存笔记。";
  }, options);
  window.addEventListener("scroll", scrollSync, {...options, passive: true});
  narrow.addEventListener("change", alignPanel, options);
  select(lesson.sections[0]);

  return {
    id: lesson.id,
    track,
    go,
    destroy() {
      events.abort();
      clearExperiments(reader);
      cancelAnimationFrame(scrollFrame);
    }
  };
}

async function renderRoute() {
  const route = getRoute();
  const nav = route.name === "lesson" ? route.track || "courses" : route.name;
  document.querySelectorAll("[data-nav]").forEach((link) => {
    if (link.dataset.nav === nav) link.setAttribute("aria-current", "page");
    else link.removeAttribute("aria-current");
  });
  if (route.name === "lesson" && view?.id === route.id && view?.track === route.track) {
    assistant.close();
    view.go(route.section, route.evidence);
    return;
  }
  const request = ++catalogRequest;
  assistant.close();
  view?.destroy();
  view = null;
  loading?.abort();
  loading = null;
  if (route.name !== "lesson") {
    main.innerHTML = renderCatalog(route);
    currentTitle({core: "主干通读", courses: "完整目录", questions: "按问题查找"}[route.name]);
    main.setAttribute("aria-busy", "false");
    if (catalogView !== route.name) main.focus({preventScroll: true});
    catalogView = route.name;
    window.scrollTo({top: 0, behavior: "instant"});
    return;
  }
  catalogView = "lesson";
  if (!hashId.test(route.id) || !index.has(route.id)) {
    pageStatus("找不到这节课", "可以从课程目录重新选择。", '<a class="action" href="#/courses">返回完整目录</a>');
    currentTitle("找不到这节课");
    return;
  }
  const controller = new AbortController();
  loading = controller;
  main.innerHTML = '<p class="wrap page-status">正在读取本课…</p>';
  main.setAttribute("aria-busy", "true");
  try {
    const response = await fetch(`./lessons/${route.id}.json`, {signal: controller.signal});
    if (!response.ok) throw new Error(`Lesson ${response.status}`);
    const lesson = await response.json();
    if (request !== catalogRequest) return;
    if (lesson.id !== route.id || !lesson.sections?.length) throw new Error("Invalid course data");
    currentTitle(lesson.title);
    view = mountReader(lesson, route.track);
    main.setAttribute("aria-busy", "false");
    if (route.section || route.evidence) view.go(route.section, route.evidence);
    else {
      window.scrollTo({top: 0, behavior: "instant"});
      main.focus({preventScroll: true});
    }
  } catch {
    if (request === catalogRequest) {
      pageStatus("这节课暂时无法读取", "可以重试，或先从目录打开其他课程。", '<div class="intro-actions"><button class="action" type="button" data-retry>重试</button><a href="#/courses">返回目录</a></div>');
      main.querySelector("[data-retry]").addEventListener("click", renderRoute);
    }
  } finally {
    if (loading === controller) loading = null;
  }
}

document.querySelector(".skip").addEventListener("click", (event) => {
  event.preventDefault();
  main.focus({preventScroll: true});
  main.scrollIntoView({block: "start"});
});
main.addEventListener("click", (event) => {
  const link = event.target.closest("a[href]");
  if (link?.classList.contains("toc-practice")) {
    event.preventDefault();
    const exercise = document.getElementById("independent-exercise");
    exercise?.setAttribute("tabindex", "-1");
    exercise?.focus({preventScroll: true});
    exercise?.scrollIntoView({block: "start", behavior: "instant"});
  } else if (link?.hash && link.hash === location.hash && link.classList.contains("evidence-ref")) {
    event.preventDefault();
    const route = getRoute();
    view?.go(route.section, route.evidence);
  }
});
window.addEventListener("hashchange", renderRoute);
renderRoute();
