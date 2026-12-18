// SocioPost support chat: a small button in the corner that opens a chat with
// the support assistant. When it can't answer, or the visitor asks for a
// person, it asks for an email and sends the question to the admins.
(function () {
  if (window.__spSupport) return;
  window.__spSupport = true;

  const KEY = "sociopost_support_chat";
  const TOKEN_KEY = "sociopost_token";
  const GREETING = "Hi! I can answer questions about SocioPost: features, plans, pricing and connecting your networks. What would you like to know?";
  let state = { open: false, busy: false, messages: [{ role: "assistant", content: GREETING }], handoff: null, sent: false };
  try { const saved = JSON.parse(sessionStorage.getItem(KEY) || "null"); if (saved && Array.isArray(saved.messages)) state = { ...state, ...saved, busy: false }; } catch (e) { /* fresh chat */ }
  const save = () => { try { sessionStorage.setItem(KEY, JSON.stringify({ messages: state.messages.slice(-30), handoff: state.handoff, sent: state.sent, open: state.open })); } catch (e) { /* private mode */ } };
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  const css = `
  .sp-sup-btn{position:fixed;right:20px;bottom:20px;z-index:150;display:flex;align-items:center;gap:8px;border:0;border-radius:999px;padding:12px 16px;background:var(--accent,#1f45ff);color:#fff;font:600 14px/1 var(--sans,'Inter',system-ui,sans-serif);box-shadow:0 6px 24px rgba(20,21,26,.18);cursor:pointer}
  .sp-sup-btn svg{width:18px;height:18px;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}
  .sp-sup-panel{position:fixed;right:20px;bottom:76px;z-index:160;width:min(370px,calc(100vw - 24px));height:min(540px,calc(100vh - 110px));display:none;flex-direction:column;background:var(--surface,#fff);color:var(--ink,#14151a);border:1px solid var(--line,#e5e5df);border-radius:14px;box-shadow:0 18px 48px rgba(20,21,26,.2);font:14px/1.45 var(--sans,'Inter',system-ui,sans-serif);overflow:hidden}
  .sp-sup-panel.on{display:flex}
  .sp-sup-head{display:flex;align-items:center;justify-content:space-between;padding:12px 14px;border-bottom:1px solid var(--line,#e5e5df);font-weight:600}
  .sp-sup-head small{display:block;font-weight:400;color:var(--ink-3,#8a8d96);font-size:12px}
  .sp-sup-x{border:0;background:none;font-size:22px;line-height:1;color:var(--ink-2,#565962);cursor:pointer;padding:2px 6px}
  .sp-sup-log{flex:1;overflow-y:auto;padding:12px 14px;display:flex;flex-direction:column;gap:8px}
  .sp-sup-m{max-width:86%;padding:8px 11px;border-radius:12px;white-space:pre-wrap;word-wrap:break-word}
  .sp-sup-m.a{align-self:flex-start;background:var(--surface-2,#f2f2ee)}
  .sp-sup-m.u{align-self:flex-end;background:var(--accent,#1f45ff);color:#fff}
  .sp-sup-m.note{align-self:stretch;max-width:100%;background:var(--accent-wash,#edefff);font-size:13px}
  .sp-sup-form{display:flex;flex-direction:column;gap:6px;padding:10px;border:1px solid var(--line,#e5e5df);border-radius:10px}
  .sp-sup-form input,.sp-sup-form textarea{width:100%;box-sizing:border-box;padding:8px 10px;border:1px solid var(--line-2,#d4d4cc);border-radius:8px;font:inherit;background:var(--surface,#fff);color:inherit}
  .sp-sup-row{display:flex;gap:6px;align-items:center}
  .sp-sup-in{display:flex;gap:6px;padding:10px;border-top:1px solid var(--line,#e5e5df)}
  .sp-sup-in textarea{flex:1;resize:none;height:40px;max-height:110px;padding:9px 10px;border:1px solid var(--line-2,#d4d4cc);border-radius:9px;font:inherit;background:var(--surface,#fff);color:inherit}
  .sp-sup-send,.sp-sup-go{border:0;border-radius:9px;padding:0 14px;min-height:38px;background:var(--accent,#1f45ff);color:#fff;font:600 13px var(--sans,'Inter',system-ui,sans-serif);cursor:pointer}
  .sp-sup-send:disabled,.sp-sup-go:disabled{opacity:.55;cursor:default}
  .sp-sup-foot{padding:0 14px 10px;font-size:12px;color:var(--ink-3,#8a8d96)}
  .sp-sup-link{border:0;background:none;padding:0;color:var(--accent,#1f45ff);font:inherit;cursor:pointer;text-decoration:underline}
  .sp-sup-dots{align-self:flex-start;color:var(--ink-3,#8a8d96);font-size:13px}
  .sp-sup-hp{position:absolute;left:-9999px;width:1px;height:1px;opacity:0}
  body .toast{bottom:78px}
  @media (max-width:520px){.sp-sup-btn span{display:none}.sp-sup-btn{padding:13px}}`;
  const style = document.createElement("style");
  style.textContent = css;
  document.head.appendChild(style);

  const btn = document.createElement("button");
  btn.type = "button";
  btn.className = "sp-sup-btn";
  btn.setAttribute("aria-label", "Open support chat");
  btn.innerHTML = '<svg viewBox="0 0 24 24"><path d="M21 11.5a8 8 0 0 1-11.6 7.1L3 21l2.4-6.4A8 8 0 1 1 21 11.5z"/></svg><span>Help</span>';
  const panel = document.createElement("div");
  panel.className = "sp-sup-panel";
  panel.setAttribute("role", "dialog");
  panel.setAttribute("aria-label", "SocioPost support chat");
  document.body.appendChild(panel);
  document.body.appendChild(btn);

  btn.addEventListener("click", () => { state.open = !state.open; save(); render(); if (state.open) focusInput(); });

  async function post(path, body) {
    const headers = { "Content-Type": "application/json" };
    const token = localStorage.getItem(TOKEN_KEY);
    if (token) headers.Authorization = `Bearer ${token}`;
    const res = await fetch(`/api/support/${path}`, { method: "POST", headers, body: JSON.stringify(body) });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.error || "Something went wrong. Please try again.");
    return data;
  }

  let prefillEmail = "";
  async function loadEmail() {
    if (prefillEmail || !localStorage.getItem(TOKEN_KEY)) return;
    try {
      const r = await fetch("/api/auth/me", { headers: { Authorization: `Bearer ${localStorage.getItem(TOKEN_KEY)}` } });
      if (r.ok) { const me = await r.json(); prefillEmail = (me && (me.email || (me.user && me.user.email))) || ""; }
    } catch (e) { /* not signed in */ }
  }

  function handoffForm() {
    if (state.sent) return `<div class="sp-sup-m note">Thanks, your question is with the SocioPost team. They'll reply by email.</div>`;
    if (!state.handoff) return "";
    return `<form class="sp-sup-form" id="spSupForm">
      <div style="font-size:13px">Leave your email and the SocioPost team will reply there.</div>
      <input id="spSupEmail" type="email" required placeholder="you@example.com" value="${esc(prefillEmail)}" autocomplete="email">
      <input id="spSupName" type="text" placeholder="Your name (optional)" autocomplete="name">
      ${state.handoff === "asked" && !state.messages.some((m) => m.role === "user") ? '<textarea id="spSupQ" rows="3" required placeholder="What do you need help with?"></textarea>' : ""}
      <input class="sp-sup-hp" id="spSupHp" tabindex="-1" autocomplete="off" aria-hidden="true">
      <div class="sp-sup-row"><button class="sp-sup-go" type="submit">Send to the team</button><button class="sp-sup-link" type="button" id="spSupCancel">Not now</button></div>
      <div id="spSupErr" style="font-size:12px;color:var(--neg,#bd352a)"></div>
    </form>`;
  }

  function render() {
    btn.style.display = state.open ? "none" : "flex";
    panel.classList.toggle("on", state.open);
    if (!state.open) return;
    panel.innerHTML = `
      <div class="sp-sup-head"><div>SocioPost help<small>Answers from our assistant, or a person by email</small></div><button class="sp-sup-x" type="button" aria-label="Close">×</button></div>
      <div class="sp-sup-log" aria-live="polite">
        ${state.messages.map((m) => `<div class="sp-sup-m ${m.role === "user" ? "u" : "a"}">${esc(m.content)}</div>`).join("")}
        ${state.busy ? '<div class="sp-sup-dots">Typing…</div>' : ""}
        ${handoffForm()}
      </div>
      <div class="sp-sup-in"><textarea id="spSupMsg" placeholder="Ask a question…" aria-label="Your question" maxlength="1500"></textarea><button class="sp-sup-send" type="button" ${state.busy ? "disabled" : ""}>Send</button></div>
      <div class="sp-sup-foot">${state.handoff || state.sent ? "" : '<button class="sp-sup-link" type="button" id="spSupHuman">Talk to a person</button> · '}Please don't share passwords or keys here.</div>`;
    panel.querySelector(".sp-sup-x").onclick = () => { state.open = false; save(); render(); btn.focus(); };
    panel.querySelector(".sp-sup-send").onclick = send;
    const ta = panel.querySelector("#spSupMsg");
    ta.addEventListener("keydown", (e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); send(); } });
    const human = panel.querySelector("#spSupHuman");
    if (human) human.onclick = () => { state.handoff = "asked"; save(); loadEmail().then(render); };
    const form = panel.querySelector("#spSupForm");
    if (form) {
      form.addEventListener("submit", submitHandoff);
      panel.querySelector("#spSupCancel").onclick = () => { state.handoff = null; save(); render(); };
    }
    const log = panel.querySelector(".sp-sup-log");
    log.scrollTop = log.scrollHeight;
  }
  function focusInput() { const ta = panel.querySelector("#spSupMsg"); if (ta) ta.focus(); }

  async function send() {
    const ta = panel.querySelector("#spSupMsg");
    const text = (ta && ta.value || "").trim();
    if (!text || state.busy) return;
    state.messages.push({ role: "user", content: text.slice(0, 1500) });
    state.busy = true; state.sent = false; render();
    try {
      const r = await post("chat", { messages: state.messages.slice(-30), page: location.pathname });
      state.messages.push({ role: "assistant", content: r.reply || "Sorry, I didn't catch that." });
      if (r.handoff) { state.handoff = r.reason || "unanswered"; await loadEmail(); }
    } catch (e) {
      state.messages.push({ role: "assistant", content: e.message || "I couldn't reach the server. Please try again." });
    }
    state.busy = false; save(); render(); focusInput();
  }

  async function submitHandoff(e) {
    e.preventDefault();
    const go = panel.querySelector(".sp-sup-go");
    const err = panel.querySelector("#spSupErr");
    const q = panel.querySelector("#spSupQ");
    const body = {
      email: panel.querySelector("#spSupEmail").value.trim(),
      name: panel.querySelector("#spSupName").value.trim() || undefined,
      question: q ? q.value.trim() : undefined,
      reason: state.handoff === "asked" ? "asked" : "unanswered",
      messages: state.messages.slice(-30),
      page: location.pathname,
      company_site: panel.querySelector("#spSupHp").value,
    };
    go.disabled = true; err.textContent = "";
    try {
      await post("handoff", body);
      state.sent = true; state.handoff = null; save(); render();
    } catch (ex) {
      go.disabled = false; err.textContent = ex.message;
    }
  }

  render();
})();
