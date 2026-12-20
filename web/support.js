// SocioPost support chat: a small button in the corner that opens a chat with
// the support assistant. Visitors who aren't signed in get general answers.
// Signed-in customers can also send a question to the team (the admins), who
// reply to their account email.
(function () {
  if (window.__spSupport) return;
  window.__spSupport = true;

  const KEY = "sociopost_support_chat";
  const TOKEN_KEY = "sociopost_token";
  const GREETING = "Hi! I can answer questions about SocioPost: features, plans, pricing and connecting your networks. What would you like to know?";
  let state = { open: false, busy: false, messages: [{ role: "assistant", content: GREETING }], handoff: null, sent: false, refund: null };
  // refund: null, or { loading, items, error, confirm (purchaseId), working } while the refund panel shows.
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
  .sp-sup-pay{display:flex;flex-direction:column;gap:4px;padding:10px;border:1px solid var(--line,#e5e5df);border-radius:10px;font-size:13px}
  .sp-sup-pay b{font-weight:600}
  .sp-sup-pay .m{color:var(--ink-3,#8a8d96);font-size:12px}
  .sp-sup-pay .sp-sup-go{align-self:flex-start;margin-top:4px}
  body .toast{bottom:78px}
  @media (max-width:520px){.sp-sup-btn span{display:none}.sp-sup-btn{padding:13px}}`;
  const style = document.createElement("style");
  style.textContent = css;
  document.head.appendChild(style);

  const btn = document.createElement("button");
  btn.type = "button";
  btn.className = "sp-sup-btn";
  btn.setAttribute("aria-label", "Open support chat");
  // Lucide "message-circle" icon (ISC licence).
  btn.innerHTML = '<svg viewBox="0 0 24 24"><path d="M2.992 16.342a2 2 0 0 1 .094 1.167l-1.065 3.29a1 1 0 0 0 1.236 1.168l3.413-.998a2 2 0 0 1 1.099.092 10 10 0 1 0-4.777-4.719"/></svg><span>Help</span>';
  const panel = document.createElement("div");
  panel.className = "sp-sup-panel";
  panel.setAttribute("role", "dialog");
  panel.setAttribute("aria-label", "SocioPost support chat");
  document.body.appendChild(panel);
  document.body.appendChild(btn);

  btn.addEventListener("click", () => {
    state.open = !state.open; save(); render();
    if (state.open) { focusInput(); loadAccount().then(() => { if (!signedIn()) state.handoff = null; render(); focusInput(); }); }
  });

  async function get(path) {
    const headers = {};
    const token = localStorage.getItem(TOKEN_KEY);
    if (token) headers.Authorization = `Bearer ${token}`;
    const res = await fetch(`/api/support/${path}`, { headers });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) { const err = new Error(data.error || "Something went wrong. Please try again."); err.status = res.status; throw err; }
    return data;
  }

  async function post(path, body) {
    const headers = { "Content-Type": "application/json" };
    const token = localStorage.getItem(TOKEN_KEY);
    if (token) headers.Authorization = `Bearer ${token}`;
    const res = await fetch(`/api/support/${path}`, { method: "POST", headers, body: JSON.stringify(body) });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) { const err = new Error(data.error || "Something went wrong. Please try again."); err.status = res.status; throw err; }
    return data;
  }

  // Who's chatting: a signed-in customer (with their account email) or a visitor.
  let account = { checked: false, email: "" };
  async function loadAccount() {
    const token = localStorage.getItem(TOKEN_KEY);
    if (!token) { account = { checked: true, email: "" }; return; }
    if (account.checked && account.email) return;
    try {
      const r = await fetch("/api/auth/me", { headers: { Authorization: `Bearer ${token}` } });
      const me = r.ok ? await r.json() : null;
      account = { checked: true, email: (me && (me.email || (me.user && me.user.email))) || "" };
    } catch (e) { account = { checked: true, email: "" }; }
  }
  const signedIn = () => !!account.email;

  function handoffForm() {
    if (state.sent) return `<div class="sp-sup-m note">Thanks, your question is with the SocioPost team. They'll reply by email.</div>`;
    if (!state.handoff || !signedIn()) return "";
    return `<form class="sp-sup-form" id="spSupForm">
      <div style="font-size:13px">The SocioPost team will reply to ${esc(account.email)}.</div>
      <input id="spSupName" type="text" placeholder="Your name (optional)" autocomplete="name">
      ${state.handoff === "asked" && !state.messages.some((m) => m.role === "user") ? '<textarea id="spSupQ" rows="3" required placeholder="What do you need help with?"></textarea>' : ""}
      <input class="sp-sup-hp" id="spSupHp" tabindex="-1" autocomplete="off" aria-hidden="true">
      <div class="sp-sup-row"><button class="sp-sup-go" type="submit">Send to the team</button><button class="sp-sup-link" type="button" id="spSupCancel">Not now</button></div>
      <div id="spSupErr" style="font-size:12px;color:var(--neg,#bd352a)"></div>
    </form>`;
  }

  // ---- 7-day refund: the customer's own payments, checked by the server ----
  const day = (iso) => { try { return new Date(iso).toLocaleDateString(undefined, { day: "numeric", month: "short" }); } catch (e) { return ""; } };
  const dayTime = (iso) => { try { return new Date(iso).toLocaleString(undefined, { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" }); } catch (e) { return ""; } };
  function refundPanel() {
    const r = state.refund;
    if (!r || !signedIn()) return "";
    if (r.loading) return '<div class="sp-sup-dots">Loading your payments…</div>';
    if (r.error) return `<div class="sp-sup-m note">${esc(r.error)}</div>`;
    const items = r.items || [];
    // A lifetime deal is matched to the email it was bought with only after the
    // account confirms that email (so nobody can claim someone else's purchase).
    const confirmNote = r.emailVerified === false
      ? `<div class="sp-sup-m note">Bought a lifetime deal with this email? It shows here once you confirm your email. Use the link in our confirmation email, or send it again from Settings in the app.</div>`
      : "";
    if (!items.length) return `${confirmNote}<div class="sp-sup-m note">I don't see any plan or lifetime deal payments on your account in the last 30 days, so there's nothing to refund here. <button class="sp-sup-link" type="button" data-refund-close>Close</button></div>`;
    return confirmNote + items.map((it) => {
      const head = `<b>${esc(it.item)}</b><span>${esc(it.amountLabel)}${it.workspace ? ` · ${esc(it.workspace)}` : ""}</span>`;
      if (r.confirm === it.ref) {
        return `<div class="sp-sup-pay">${head}
          <span>Refund ${esc(it.amountLabel)}? It goes back to the PayPal account or card you paid with${it.kind === "lifetime" ? ", the lifetime code stops working, and a workspace using it moves to the Free plan" : ", and this workspace moves to the Free plan"}. Each account can get one refund.</span>
          <div class="sp-sup-row"><button class="sp-sup-go" type="button" data-refund-go="${esc(it.ref)}" ${r.working ? "disabled" : ""}>${r.working ? "Refunding…" : `Yes, refund ${esc(it.amountLabel)}`}</button><button class="sp-sup-link" type="button" data-refund-back ${r.working ? "disabled" : ""}>Not now</button></div>
        </div>`;
      }
      const when = it.eligible ? `Paid ${day(it.paidAt)} · refundable until ${dayTime(it.deadline)}` : `Paid ${day(it.paidAt)}`;
      return `<div class="sp-sup-pay">${head}<span class="m">${when}</span>
        ${it.eligible ? `<button class="sp-sup-go" type="button" data-refund-pick="${esc(it.ref)}">Refund ${esc(it.amountLabel)}</button>` : `<span class="m">${esc(it.message || "This payment can't be refunded.")}</span>`}
      </div>`;
    }).join("") + '<button class="sp-sup-link" type="button" data-refund-close style="align-self:flex-start;font-size:12px">Hide payments</button>';
  }

  async function openRefund() {
    await loadAccount();
    if (!signedIn()) { state.refund = null; state.messages.push({ role: "assistant", content: "Every paid plan can be refunded in full within 7 days of paying, no questions asked. Sign in to your SocioPost account and ask here again, and I'll show your payments." }); save(); render(); return; }
    state.refund = { loading: true }; state.handoff = null; render();
    try {
      const d = await get("refund");
      state.refund = { items: d.items || [], emailVerified: d.emailVerified !== false };
    } catch (e) {
      state.refund = { error: e.message || "I couldn't load your payments. Please try again." };
    }
    save(); render();
  }

  async function doRefund(ref) {
    const r = state.refund;
    if (!r || r.working) return;
    r.working = true; render();
    try {
      const out = await post("refund", { ref, confirm: true });
      state.refund = null;
      state.messages.push({ role: "assistant", content: out.status === "completed"
        ? `Done. ${out.amountLabel} for your ${out.item} is on its way back to the PayPal account or card you paid with. PayPal usually shows it within a few days; a card can take up to 10 business days.${out.kind === "lifetime" ? " The lifetime code no longer works." : ""}${out.movedToFree ? " Your workspace is now on the Free plan, and your posts and connected accounts are kept." : ""} A confirmation is in your email.`
        : `Your refund of ${out.amountLabel} for your ${out.item} is accepted and PayPal is processing it now.${out.movedToFree ? " Your workspace is now on the Free plan." : ""} A confirmation is in your email.` });
      if (out.movedToFree) { try { window.dispatchEvent(new CustomEvent("sociopost:plan-changed")); } catch (e) { /* old browser */ } }
    } catch (e) {
      state.refund = null;
      if (e.status === 401) account = { checked: true, email: "" };
      state.messages.push({ role: "assistant", content: e.message || "The refund didn't go through. Please try again." });
    }
    save(); render();
  }

  function render() {
    btn.style.display = state.open ? "none" : "flex";
    panel.classList.toggle("on", state.open);
    if (!state.open) return;
    const typed = panel.querySelector("#spSupMsg");
    const draft = typed ? typed.value : "";
    panel.innerHTML = `
      <div class="sp-sup-head"><div>SocioPost help<small>${signedIn() ? "Answers from our assistant, or a person by email" : "Answers from our assistant"}</small></div><button class="sp-sup-x" type="button" aria-label="Close">×</button></div>
      <div class="sp-sup-log" aria-live="polite">
        ${state.messages.map((m) => `<div class="sp-sup-m ${m.role === "user" ? "u" : "a"}">${esc(m.content)}</div>`).join("")}
        ${state.busy ? '<div class="sp-sup-dots">Typing…</div>' : ""}
        ${refundPanel()}
        ${handoffForm()}
      </div>
      <div class="sp-sup-in"><textarea id="spSupMsg" placeholder="Ask a question…" aria-label="Your question" maxlength="1500"></textarea><button class="sp-sup-send" type="button" ${state.busy ? "disabled" : ""}>Send</button></div>
      <div class="sp-sup-foot">${footLink()}Please don't share passwords or keys here.</div>`;
    panel.querySelector(".sp-sup-x").onclick = () => { state.open = false; save(); render(); btn.focus(); };
    panel.querySelector(".sp-sup-send").onclick = send;
    const ta = panel.querySelector("#spSupMsg");
    if (draft && !state.busy) ta.value = draft;
    ta.addEventListener("keydown", (e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); send(); } });
    panel.querySelectorAll("[data-refund-pick]").forEach((b) => { b.onclick = () => { state.refund.confirm = b.getAttribute("data-refund-pick"); render(); }; });
    panel.querySelectorAll("[data-refund-back]").forEach((b) => { b.onclick = () => { state.refund.confirm = null; render(); }; });
    panel.querySelectorAll("[data-refund-go]").forEach((b) => { b.onclick = () => doRefund(b.getAttribute("data-refund-go")); });
    panel.querySelectorAll("[data-refund-close]").forEach((b) => { b.onclick = () => { state.refund = null; save(); render(); }; });
    const refundLink = panel.querySelector("#spSupRefund");
    if (refundLink) refundLink.onclick = openRefund;
    const human = panel.querySelector("#spSupHuman");
    if (human) human.onclick = () => { state.handoff = "asked"; save(); render(); };
    const form = panel.querySelector("#spSupForm");
    if (form) {
      form.addEventListener("submit", submitHandoff);
      panel.querySelector("#spSupCancel").onclick = () => { state.handoff = null; save(); render(); };
    }
    const log = panel.querySelector(".sp-sup-log");
    log.scrollTop = log.scrollHeight;
  }
  function footLink() {
    if (!account.checked) return "";
    if (!signedIn()) return location.pathname.startsWith("/app") ? "" : '<a class="sp-sup-link" href="/app">Sign in</a> for help from our team · ';
    return (state.handoff || state.sent ? "" : '<button class="sp-sup-link" type="button" id="spSupHuman">Talk to a person</button> · ') + (state.refund ? "" : '<button class="sp-sup-link" type="button" id="spSupRefund">Refund</button> · ');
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
      if (r.signedIn === false && signedIn()) account = { checked: true, email: "" }; // signed out meanwhile
      if (r.handoff) { await loadAccount(); state.handoff = signedIn() ? r.reason || "unanswered" : null; }
      if (r.refund) { state.busy = false; await openRefund(); }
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
      if (ex.status === 401) { account = { checked: true, email: "" }; state.handoff = null; state.messages.push({ role: "assistant", content: ex.message }); save(); render(); return; }
      go.disabled = false; err.textContent = ex.message;
    }
  }

  // Lets the app open the chat straight at the refund step (Settings > Plan & billing).
  window.SocioPostSupport = {
    openRefund() { state.open = true; save(); render(); openRefund(); },
  };

  render();
  if (state.open) loadAccount().then(() => { if (!signedIn()) state.handoff = null; render(); });
})();
