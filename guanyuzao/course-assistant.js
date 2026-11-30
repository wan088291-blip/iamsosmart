const endpoint="https://api.deepseek.com/chat/completions";
const modes = {
  explain: ["讲懂这一节","像带刚入门的人看作品一样解释这节。先用一句话说明它在问什么，再给三个着眼点。"],
  crosscheck: ["对照图证","按正文主张、图注提供的线索、仍需验证的推断来对照。指出哪一处最值得放大看。"],
  quiz: ["考我两题","提出两个需要回到作品观察才能回答的问题。先等我作答。"]
};

export function mountCourseAssistant() {
  const dialog=document.createElement("dialog");
  dialog.className="course-ai";
  dialog.setAttribute("aria-labelledby","course-ai-title");
  dialog.innerHTML=`<div class="course-ai-head"><div><p>阅读助手</p><h2 id="course-ai-title">DeepSeek</h2></div><button type="button" class="art-mini" data-ai-close aria-label="关闭 DeepSeek 侧栏">关闭</button></div>
  <div class="course-ai-content">
    <p class="ai-context" data-ai-context></p>
    <details class="ai-credentials"><summary>设置 DeepSeek API Key</summary><label>API Key<input type="password" autocomplete="off" spellcheck="false" data-ai-key placeholder="粘贴你的 DeepSeek API Key"></label><p>密钥只用于此页面，刷新后清空。点击提问才会直接向 DeepSeek 发送当前小节的文字、图注与问题，API 用量计入你的账号。</p></details>
    <div class="ai-actions">${Object.entries(modes).map(([id,[name]])=>`<button type="button" class="art-mini" data-ai-mode="${id}">${name}</button>`).join("")}<button type="button" class="art-mini" data-ai-copy>复制给其他 AI</button></div>
    <div class="ai-messages" aria-live="polite" data-ai-messages></div>
    <label class="ai-question">你想追问什么？<textarea rows="3" maxlength="1000" data-ai-prompt placeholder="比如：我该看哪里才能发现山腰是雾？"></textarea></label>
    <div class="ai-actions"><button type="button" class="btn" data-ai-send>发送</button><button type="button" class="art-mini" data-ai-stop hidden>停止</button><button type="button" class="art-mini" data-ai-reset>清空对话</button></div>
    <p class="ai-status" role="status" data-ai-status>依据本节正文与图注回答。可到馆藏原页核对细节。</p>
  </div>`;
  document.body.append(dialog);
  const select=selector=>dialog.querySelector(selector);
  const key=select("[data-ai-key]");
  const status=select("[data-ai-status]");
  const input=select("[data-ai-prompt]");
  const output=select("[data-ai-messages]");
  let context={title:"",paragraphs:[],entries:[]}, latest=context, history=[];
  let pending=null;

  function contextText(source=context) {
    const notes=source.entries.map(figure=>`《${figure.title}》：${figure.caption}`).join("\n");
    return `当前小节：${source.title}\n\n正文：\n${source.paragraphs.join("\n\n")}\n\n图证与图注：\n${notes}${source.reference ? `\n延伸资料：${source.reference[0]} ${source.reference[1]}` : ""}`;
  }
  async function copyContext(button, source=context) {
    const content="请作为美术鉴赏学习助手，依据下列正文和图注，给初学者解释，并指出可核查的图像细节。\n\n"+contextText(source);
    try {
      await navigator.clipboard.writeText(content);
      const label=button.textContent;
      button.textContent="已复制";
      setTimeout(()=>{ if(button.isConnected)button.textContent=label; },1500);
    } catch {
      const manual=document.createElement("textarea");
      manual.className="ai-manual-copy";
      manual.readOnly=true;
      manual.rows=5;
      manual.setAttribute("aria-label","手动复制的正文与图注");
      manual.value=content;
      select(".ai-manual-copy")?.remove();
      status.before(manual);
      status.textContent="请手动复制选中的完整文字。";
      if (!dialog.open) showDrawer();
      manual.focus();
      manual.select();
    }
  }
  function busy(state) {
    for(const button of dialog.querySelectorAll("[data-ai-mode],[data-ai-send],[data-ai-reset]"))button.disabled=state;
    select("[data-ai-stop]").hidden=!state;
  }
  function message(who,text) {
    const item=document.createElement("article");
    const title=document.createElement("strong");
    const body=document.createElement("p");
    item.className=who==="DeepSeek"?"ai-reply":"ai-user";
    title.textContent=who;
    body.textContent=text;
    item.append(title,body);
    if (who==="DeepSeek"){
      const copy=document.createElement("button");
      copy.type="button"; copy.className="art-mini"; copy.textContent="复制回答";
      copy.addEventListener("click",async()=>{
        try{await navigator.clipboard.writeText(text);copy.textContent="已复制";}
        catch{status.textContent="请选中回答后手动复制。";}
      });
      item.append(copy);
    }
    output.append(item);
  }
  async function send(question) {
    if (!question || pending) return;
    const secret=key.value.trim();
    if (!secret){
      select(".ai-credentials").open=true;
      status.textContent="请先在侧栏输入你的 DeepSeek API Key。";
      key.focus();
      return;
    }
    const current=new AbortController();
    pending=current;
    const deadline=setTimeout(()=>current.abort("timeout"),45000);
    busy(true);
    message("你",question);
    input.value="";
    status.textContent="正在向 DeepSeek 发送本节内容…";
    const chat=[{role:"system",content:"你是严谨的中文艺术史阅读助手。区别从图注可观察的内容、解释和历史推断。你没有看到图像本身。只使用给出的资料，不虚构馆藏、引用、网址或图像细节。"},
      {role:"user",content:contextText()},...history.slice(-8),{role:"user",content:question}];
    try{
      const response=await fetch(endpoint,{method:"POST",credentials:"omit",cache:"no-store",
        headers:{Authorization:`Bearer ${secret}`,"Content-Type":"application/json"},
        body:JSON.stringify({model:"deepseek-flash",thinking:{type:"disabled"},messages:chat,max_tokens:1100}),
        signal:current.signal});
      const data=await response.json();
      if(!response.ok){
        status.textContent=({400:"DeepSeek 拒绝了本次请求，请缩短问题后重试。",401:"API Key 未获 DeepSeek 认可，请检查输入。",402:"DeepSeek 账号余额不足。",429:"DeepSeek 当前访问频繁，请稍后重试。"})[response.status]||`DeepSeek 暂时无法响应（${response.status}）。`;
        return;
      }
      const answer=data.choices?.[0]?.message?.content?.trim();
      if(!answer) {status.textContent="DeepSeek 此次未返回可读回答，可以重新提问。";return;}
      history.push({role:"user",content:question},{role:"assistant",content:answer});
      message("DeepSeek",answer);
      status.textContent="回答已返回。图像细节请同时对照作品。";
    }catch{
      status.textContent=current.signal.aborted
        ? (current.signal.reason==="timeout" ? "请求超时，可以重新发送。" : "已停止这次请求。")
        : "未能连上 DeepSeek。也可以复制本节资料，用其他工具阅读。";
    }finally{
      clearTimeout(deadline);
      pending=null;
      busy(false);
    }
  }

  let focusBefore=null;
  function showDrawer(){
    focusBefore=document.activeElement;
    if(matchMedia("(max-width:680px)").matches) dialog.showModal();
    else dialog.show();
    select("[data-ai-close]").focus({preventScroll:true});
  }
  function useContext(next){
    if(context.title===next.title || pending) return;
    context=next;
    select("[data-ai-context]").textContent=`当前小节 · ${next.title}`;
    select(".ai-manual-copy")?.remove();
    output.replaceChildren();
    history=[];
    status.textContent="依据本节正文与图注回答。可到馆藏原页核对细节。";
  }
  dialog.addEventListener("close",()=>{
    if (focusBefore instanceof HTMLElement && focusBefore.isConnected) focusBefore.focus({preventScroll:true});
  });
  dialog.addEventListener("keydown",event=>{
    if(event.key==="Escape" && dialog.open){event.preventDefault();dialog.close();}
  });
  dialog.addEventListener("click",event=>{
    const button=event.target.closest("button");
    if(!button)return;
    if(button.hasAttribute("data-ai-close"))dialog.close();
    if(button.hasAttribute("data-ai-copy"))void copyContext(button);
    if(button.hasAttribute("data-ai-send"))void send(input.value.trim());
    if(button.hasAttribute("data-ai-stop"))pending?.abort();
    if(button.hasAttribute("data-ai-reset")){output.replaceChildren();history=[];status.textContent="本节对话已清空。";}
    if(button.dataset.aiMode)void send(modes[button.dataset.aiMode][1]);
  });
  input.addEventListener("keydown",event=>{
    if((event.ctrlKey||event.metaKey)&&event.key==="Enter"){event.preventDefault();void send(input.value.trim());}
  });
  return {
    open(){
      useContext(latest);
      if(!dialog.open) showDrawer();
    },
    copyContext(button){return copyContext(button,latest);},
    setContext(next){
      latest=next;
      if(!dialog.open) useContext(next);
    },
    dispose(){pending?.abort();key.value="";dialog.remove();}
  };
}
