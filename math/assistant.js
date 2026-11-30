const endpoint = "https://api.deepseek.com/chat/completions";
const modes = {
  explain: "解释我指的小节或推导步骤。先说明用了哪条定义或定理，再用一个小例子检验。",
  check: "逐步检查我写的推导，指出第一个不成立的步骤，并描述修订方向。",
  hint: "只给一个能帮助我独立继续的下一步提示。暂时不要给最终答案。"
};

export function copyText(text) {
  return navigator.clipboard?.writeText(text) ?? Promise.reject(new Error("Clipboard unavailable"));
}

export function manualCopy(container, text) {
  container.querySelector(".manual-copy")?.remove();
  const field = document.createElement("textarea");
  field.className = "manual-copy";
  field.readOnly = true;
  field.value = text;
  field.rows = 4;
  field.setAttribute("aria-label", "选中并手动复制这段文字");
  container.append(field);
  field.focus();
  field.select();
}

export function contextText(context) {
  if (!context) return "";
  return [
    `课程：${context.lessonTitle}`,
    `当前小节：${context.sectionTitle} [${context.id}]`,
    "正文", ...context.body,
    "对应推导与图证", ...context.evidence
  ].join("\n\n");
}

export function initAssistant(drawer) {
  const find = (name) => drawer.querySelector(`[data-ai-${name}]`);
  const key = find("key");
  const prompt = find("prompt");
  const sendButton = find("send");
  const stopButton = find("stop");
  const status = find("status");
  const answer = find("answer");
  const contextLabel = find("context");
  const close = find("close");
  const modeButtons = [...drawer.querySelectorAll("[data-mode]")];
  let section = null;
  let selectedMode = "explain";
  let activeRequest = null;
  let previousFocus = null;

  function setBusy(busy) {
    sendButton.disabled = busy;
    stopButton.hidden = !busy;
    modeButtons.forEach((button) => { button.disabled = busy; });
  }

  function cancel(reason) {
    if (!activeRequest) return;
    activeRequest.abort(reason);
    activeRequest = null;
    setBusy(false);
  }

  function chooseMode(mode) {
    selectedMode = mode;
    modeButtons.forEach((button) => button.setAttribute("aria-pressed", String(button.dataset.mode === mode)));
    prompt.placeholder = mode === "check" ? "贴出你的推导，最好标出存疑的一步" : "可以点名公式、材料或想追问的条件";
  }

  async function send() {
    if (!section || activeRequest) return;
    const accessKey = key.value.trim();
    if (!accessKey) {
      status.textContent = "请先填写自己的 API Key。也可以复制上下文。";
      key.focus();
      return;
    }
    if (selectedMode === "check" && !prompt.value.trim()) {
      status.textContent = "请先贴出想检查的推导。";
      prompt.focus();
      return;
    }
    const snapshot = section;
    const question = [modes[selectedMode], prompt.value.trim()].filter(Boolean).join("\n\n");
    const controller = new AbortController();
    activeRequest = controller;
    const timeout = setTimeout(() => controller.abort("timeout"), 45000);
    answer.hidden = true;
    answer.textContent = "";
    drawer.querySelector(".manual-copy")?.remove();
    status.textContent = `正在发送「${snapshot.sectionTitle}」…`;
    setBusy(true);
    try {
      const response = await fetch(endpoint, {
        method: "POST",
        credentials: "omit",
        cache: "no-store",
        headers: {Authorization: `Bearer ${accessKey}`, "Content-Type": "application/json"},
        body: JSON.stringify({
          model: "deepseek-flash",
          thinking: {type: "disabled"},
          max_tokens: 1600,
          messages: [
            {role: "system", content: "你是中文数学学习助手。用给定材料核对概念和条件，逐步解释。遇到题目或材料不足时说明缺少了什么。不要把图注以外的图形细节说成已观察。"},
            {role: "user", content: contextText(snapshot)},
            {role: "user", content: question}
          ]
        }),
        signal: controller.signal
      });
      if (activeRequest !== controller) return;
      if (!response.ok) {
        const failures = {
          400: "DeepSeek 无法处理这次请求。可以缩短问题后重试。",
          401: "DeepSeek 未认可这个 Key，请检查输入。",
          402: "DeepSeek 账号余额不足。",
          429: "DeepSeek 请求过于频繁，请稍后重试。"
        };
        status.textContent = failures[response.status] || "DeepSeek 暂时无法响应。可复制本节资料继续。";
        return;
      }
      const data = await response.json();
      if (activeRequest !== controller) return;
      const reply = data.choices?.[0]?.message?.content?.trim();
      if (!reply) {
        status.textContent = "这次没有可读的回复，可以重新发送。";
        return;
      }
      answer.textContent = reply;
      answer.hidden = false;
      status.textContent = `已收到「${snapshot.sectionTitle}」的回复。`;
    } catch {
      if (activeRequest === controller) {
        status.textContent = controller.signal.reason === "timeout"
          ? "请求超时。可以重试或复制本节资料。"
          : "未能连接 DeepSeek。可以复制本节资料继续。";
      }
    } finally {
      clearTimeout(timeout);
      if (activeRequest === controller) {
        activeRequest = null;
        setBusy(false);
      }
    }
  }

  chooseMode(selectedMode);
  for (const button of modeButtons) button.addEventListener("click", () => chooseMode(button.dataset.mode));
  sendButton.addEventListener("click", send);
  close.addEventListener("click", () => drawer.close());
  stopButton.addEventListener("click", () => {
    cancel("stopped");
    status.textContent = "这次请求已停止。";
  });
  find("copy").addEventListener("click", async () => {
    if (!section) return;
    const text = contextText(section);
    try {
      await copyText(text);
      status.textContent = "已复制当前小节和对应材料。";
    } catch {
      status.textContent = "请手动复制下方选中的文字。";
      manualCopy(drawer, text);
    }
  });
  drawer.addEventListener("close", () => {
    cancel("closed");
    if (previousFocus instanceof HTMLElement && previousFocus.isConnected) previousFocus.focus({preventScroll: true});
  });

  return {
    open(context, trigger) {
      cancel("context changed");
      if (context.id !== section?.id) {
        prompt.value = "";
        answer.textContent = "";
        answer.hidden = true;
        drawer.querySelector(".manual-copy")?.remove();
      }
      section = context;
      status.textContent = "";
      contextLabel.textContent = `${context.lessonTitle} · ${context.sectionTitle}`;
      previousFocus = trigger;
      if (!drawer.open) drawer.showModal();
      prompt.focus();
    },
    close() {
      cancel("navigation");
      if (drawer.open) drawer.close();
    }
  };
}
