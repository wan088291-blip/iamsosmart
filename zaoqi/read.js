(() => {
  const doc = document.documentElement;
  const read = key => {
    try { return JSON.parse(localStorage.getItem('zaoqi.' + key)); } catch { return null; }
  };
  const write = (key, data) => {
    try { localStorage.setItem('zaoqi.' + key, JSON.stringify(data)); } catch {}
  };
  const el = id => document.getElementById(id);
  const chapter = Number(doc.dataset.chapter);
  const catalog = el('catalog');
  const links = [...catalog.querySelectorAll("li a")];
  const paragraphs = [...document.querySelectorAll('.text p')];
  const narrow = matchMedia('(max-width:860px)');
  const header = document.querySelector('header');
  const top = () => header.offsetHeight + 14;
  const firstVisible = () => {
    let a = 0, b = paragraphs.length - 1;
    while (a < b) {
      const mid = Math.floor((a+b)/2);
      if (paragraphs[mid].getBoundingClientRect().bottom < top()) a = mid + 1;
      else b = mid;
    }
    return a;
  };
  const theme = el('theme');
  const size = () => parseInt(getComputedStyle(doc).getPropertyValue('--type'),10);
  function reflect() {
    el('smaller').disabled = size() <= 16;
    el('larger').disabled = size() >= 26;
    const night = !!doc.dataset.night;
    theme.setAttribute('aria-pressed', String(night));
    theme.title = night ? '切换日间阅读' : '切换夜间阅读';
    document.querySelector('meta[name="theme-color"]').content = night ? '#202420' : '#f9f5ec';
  }
  function preference(delta) {
    const current = paragraphs[firstVisible()];
    const before = current.getBoundingClientRect().top;
    if (delta) doc.style.setProperty('--type', Math.min(26, Math.max(16, size()+delta))+'px');
    else if (doc.dataset.night) delete doc.dataset.night;
    else doc.dataset.night = 'true';
    reflect();
    if (before < top()+12) window.scrollBy(0,current.getBoundingClientRect().top-before);
    write('prefs',{size:size(),night:!!doc.dataset.night});
    progress();
  }
  el('smaller').onclick = () => preference(-2);
  el('larger').onclick = () => preference(2);
  theme.onclick = () => preference(0);
  reflect();

  const menu = el('menu');
  function centerLink() {
    const active = links[chapter-1];
    if (active.offsetTop + active.offsetHeight > catalog.clientHeight)
      catalog.scrollTop = active.offsetTop - catalog.clientHeight/2;
  }
  function toggle(open) {
    catalog.classList.toggle('open',open);
    menu.setAttribute('aria-expanded',String(open));
    el('shade').hidden = !open;
    for (const target of [document.querySelector('main'), header, document.querySelector('.banner'),el('resume'),document.querySelector('.skip')]) {
      if (target) target.inert = open;
    }
    doc.style.overflow = open ? 'hidden' : '';
    if (open) {
      catalog.setAttribute('role','dialog');
      catalog.setAttribute('aria-modal','true');
      centerLink();
      el('close').focus({preventScroll:true});
    } else {
      catalog.removeAttribute('role');
      catalog.removeAttribute('aria-modal');
      if (narrow.matches) menu.focus({preventScroll:true});
    }
  }
  if (!narrow.matches) centerLink();
  menu.onclick = () => toggle(true);
  el('shade').onclick = el('close').onclick = () => toggle(false);
  narrow.addEventListener('change',() => { toggle(false); centerLink(); });
  document.addEventListener('keydown',e => {
    if (!catalog.classList.contains('open')) return;
    if (e.key === 'Escape') toggle(false);
    if (e.key === 'Tab') {
      if (e.shiftKey && document.activeElement === el('close')) {
        e.preventDefault(); links.at(-1).focus();
      } else if (!e.shiftKey && document.activeElement === links.at(-1)) {
        e.preventDefault(); el('close').focus();
      }
    }
  });
  // Only the book index offers to resume. A shared chapter link always opens at its title.
  const resume = el('resume');
  const mark = read('bookmark');
  const titleOf = link => link.lastChild.textContent;
  if (chapter === 1 && mark && Number.isInteger(mark.chapter) && Number.isInteger(mark.p)
      && mark.chapter > 0 && mark.p >= 0 && (mark.chapter > 1 || mark.p > 0)) {
    let index = mark.chapter - 1;
    let offset = mark.p;
    if (mark.title) {
      const match = links.findIndex(link => titleOf(link) === mark.title);
      if (match >= 0) index = match;
    } else {
      // Bookmarks saved before 笨功夫 and 明年 were inserted used chapter numbers only.
      if (mark.chapter >= 5 && mark.chapter <= 12) index += 2;
      if (mark.chapter === 4 && mark.p >= 71) { index = 3; offset = 71; }
    }
    const dest = links[index];
    if (dest) {
      resume.href = dest.getAttribute('href') + '#p' + (offset+1);
      resume.querySelector('span').textContent = '继续阅读　' + dest.firstElementChild.textContent + '　' + titleOf(dest);
      resume.hidden = false;
    }
  }
  paragraphs.forEach((p,i) => {p.id = 'p' + (i+1);});
  if (/^#p[0-9]+$/.test(location.hash)) {
    const target = el(location.hash.slice(1));
    if (target) target.scrollIntoView();
  }
  const progressBar = el('progress');
  function progress() {
    const range = doc.scrollHeight - innerHeight;
    progressBar.style.transform = 'scaleX(' + Math.max(0, Math.min(1,scrollY/Math.max(1,range))) + ')';
  }
  let moved = false, timer;
  function save() {
    if (moved && paragraphs[0].getBoundingClientRect().top < top() + 10) {
      write('bookmark',{chapter, title:titleOf(links[chapter-1]), p:firstVisible()});
      moved = false;
    }
  }
  addEventListener('scroll',() => {
    progress();
    moved = true;
    clearTimeout(timer);
    timer = setTimeout(save,200);
  },{passive:true});
  addEventListener('pagehide',save);
  document.addEventListener('visibilitychange',() => {if (document.hidden) save();});
  addEventListener('resize',progress);
  addEventListener('pageshow',progress);
  progress();
})();
