// SocioPost web app — vanilla SPA wired to the API. Served by Express at the same origin.
const S = { user: null, accounts: [], credits: null, platforms: [], plans: null, posts: [], tab: "compose", specs: {}, media: [], library: null };
const $ = (id) => document.getElementById(id);
const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

function toast(msg, kind = "info") {
  const t = document.createElement("div");
  t.className = "toast";
  t.innerHTML = `<b class="${kind === "err" ? "" : ""}">${esc(msg)}</b>`;
  document.body.appendChild(t);
  setTimeout(() => t.remove(), 3200);
}

// Any 402 from the API means an allowance is spent -> show the upgrade options.
async function guard(fn) {
  try {
    await fn();
  } catch (e) {
    if (e.status === 402) upgradeModal(e.message);
    else toast(e.message || "Something went wrong", "err");
  }
}

async function upgradeModal(reason) {
  if (!S.plans) S.plans = await API.plans();
  const plans = S.plans.plans.filter((p) => p.monthlyPrice > 0);
  const addons = S.plans.addons.slice(0, 3);
  const o = document.createElement("div");
  o.className = "overlay";
  o.onclick = (e) => { if (e.target === o) o.remove(); };
  o.innerHTML = `<div class="modal">
    <div class="between" style="margin-bottom:6px"><h3 style="font-size:17px">${esc(reason || "Upgrade to continue")}</h3><button class="btn-ghost" onclick="this.closest('.overlay').remove()">✕</button></div>
    <p class="muted tsm" style="margin-bottom:14px">Upgrade your plan or add a bundle to keep going. Manual posting and imports stay free.</p>
    <div class="fl">Move up a plan</div>
    <div class="list" style="margin-bottom:14px">
      ${plans.map((p) => `<div class="between"><div><div class="fb tsm">${esc(p.name)}</div><div class="txs muted3">${p.adaptivePosts} adaptive posts · ${(Number(p.textInTokens) / 1e6).toFixed(1)}M text tokens</div></div><div class="row"><span class="mono fb">$${(p.monthlyPrice / 100).toFixed(0)}/mo</span><button class="btn-primary btn-sm" onclick="doCheckout('subscription','${p.key}')">Upgrade</button></div></div>`).join("")}
    </div>
    <div class="fl">Or top up with an add-on</div>
    <div class="list">
      ${addons.map((a) => `<div class="between"><div><div class="fb tsm">${esc(a.name)}</div><div class="txs muted3">+${a.adaptivePosts} adaptive · +${(Number(a.textInTokens) / 1e6).toFixed(2)}M tokens</div></div><div class="row"><span class="mono fb">$${(a.price / 100).toFixed(2)}</span><button class="btn-sec btn-sm" onclick="doCheckout('addon','${a.key}')">Buy</button></div></div>`).join("")}
    </div>
  </div>`;
  document.body.appendChild(o);
}

async function doCheckout(kind, key) {
  await guard(async () => {
    const r = await API.checkout(kind === "subscription" ? { kind, planKey: key } : { kind, bundleKey: key });
    document.querySelector(".overlay")?.remove();
    if (r.simulated) { toast("Checkout is simulated (no Razorpay keys). In production the webhook grants access."); return; }
    if (r.provider === "razorpay" && r.orderId && window.Razorpay) {
      // Open Razorpay Checkout. We do NOT grant access here — the signed webhook does.
      const rz = new window.Razorpay({
        key: r.keyId, order_id: r.orderId, amount: r.amount, currency: r.currency,
        name: "SocioPost", description: r.name,
        prefill: { email: S.user?.email || "" },
        handler: async () => {
          toast("Payment received — your access updates in a moment.");
          setTimeout(async () => { try { S.credits = await API.aiCredits(); S.library = await API.library(); renderShell(); } catch {} }, 4000);
        },
      });
      rz.on("payment.failed", () => toast("Payment failed or cancelled", "err"));
      rz.open();
    } else if (r.orderId) {
      toast("Payment is initialized but the checkout script didn't load.", "err");
    }
  });
}

// ---------- Auth ----------
let authMode = "login";
const validEmail = (v) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);
function authError(msg) { const el = $("authErr"); if (el) el.textContent = msg || ""; }
function renderAuth() {
  const isReg = authMode === "register";
  document.body.innerHTML = `<div class="auth"><div class="card">
    <h1 style="font-size:22px;margin-bottom:4px">✦ SocioPost</h1>
    <p class="muted tsm" style="margin-bottom:16px">${isReg ? "Create your free account." : "Welcome back — sign in to continue."}</p>
    <form id="authForm" novalidate>
      ${isReg ? `<div class="fg"><label class="fl">Name</label><input id="name" type="text" placeholder="Your name" autocomplete="name"></div>` : ""}
      <div class="fg"><label class="fl">Email</label><input id="email" type="email" placeholder="you@email.com" autocomplete="email"></div>
      <div class="fg"><label class="fl">Password</label><input id="pw" type="password" placeholder="${isReg ? "At least 8 characters" : "Your password"}" autocomplete="${isReg ? "new-password" : "current-password"}"></div>
      ${isReg ? `<div class="fg"><label class="fl">Workspace name <span class="muted3">(optional)</span></label><input id="wsname" type="text" placeholder="My workspace"></div>` : ""}
      <div id="authErr" class="txs" style="color:#c0392b;min-height:18px;margin:2px 0 8px"></div>
      <button class="btn-primary" type="submit" style="width:100%">${isReg ? "Create account" : "Log in"}</button>
    </form>
    <p class="txs muted3" style="margin-top:14px">${isReg ? "Already have an account?" : "New to SocioPost?"} <a href="#" id="authToggle" style="color:var(--accent);font-weight:600">${isReg ? "Sign in" : "Create one"}</a></p>
  </div></div>`;
  $("authToggle").addEventListener("click", (e) => { e.preventDefault(); authMode = isReg ? "login" : "register"; renderAuth(); });
  $("authForm").addEventListener("submit", (e) => { e.preventDefault(); isReg ? doRegister() : doLogin(); });
}
async function doLogin() {
  const email = ($("email").value || "").trim();
  const pw = $("pw").value || "";
  if (!validEmail(email)) return authError("Enter a valid email address.");
  if (!pw) return authError("Enter your password.");
  authError("");
  try {
    const r = await API.login({ email, password: pw });
    API.setToken(r.token); API.setWs(r.workspaces[0]?.id);
    await loadApp();
  } catch (e) {
    authError(e.status === 401 ? "Wrong email or password." : (e.message || "Couldn't sign in — please try again."));
  }
}
async function doRegister() {
  const name = ($("name").value || "").trim();
  const email = ($("email").value || "").trim();
  const pw = $("pw").value || "";
  const ws = ($("wsname").value || "").trim();
  if (!name) return authError("Please enter your name.");
  if (!validEmail(email)) return authError("Enter a valid email address.");
  if (pw.length < 8) return authError("Password must be at least 8 characters.");
  authError("");
  try {
    const r = await API.register({ email, password: pw, name, workspaceName: ws || "My workspace" });
    API.setToken(r.token); API.setWs(r.workspaces[0]?.id);
    await loadApp();
  } catch (e) {
    authError(e.status === 409 ? "That email is already registered — try signing in." : (e.message || "Couldn't create account — please try again."));
  }
}
function logout() { API.setToken(""); API.setWs(""); renderAuth(); }

// ---------- App shell ----------
async function loadApp() {
  const me = await API.me();
  S.user = me.user;
  if (!API.getWs() && me.workspaces[0]) API.setWs(me.workspaces[0].id);
  await refreshData();
  renderShell();
}
async function refreshData() {
  const [accounts, credits, platforms] = await Promise.all([API.accounts(), API.aiCredits(), API.platforms()]);
  S.accounts = accounts; S.credits = credits; S.platforms = platforms;
  if (!Object.keys(S.specs).length) { try { S.specs = (await API.specs()).specs || {}; } catch { S.specs = {}; } }
  try { S.library = await API.library(); } catch { S.library = { items: [], quota: { limit: 0, used: 0, remaining: 0 } }; }
}
function creditsPill() {
  const c = S.credits || {};
  const prem = Number(c.premiumTextOutRemaining || 0);
  return `<span class="pill">adaptive <b>${c.adaptiveRemaining ?? "–"}</b></span>
    <span class="pill">text <b>${Math.round(Number(c.textOutRemaining || 0) / 1000)}k</b></span>
    ${prem > 0 ? `<span class="pill">premium <b>${Math.round(prem / 1000)}k</b></span>` : ""}
    <span class="pill">images <b>${c.economyImages ?? 0}+${c.advancedImages ?? 0}</b></span>`;
}
function renderShell() {
  document.body.innerHTML = `
    <div class="topbar">
      <span class="brand">✦ SocioPost</span>
      <div class="row" style="margin-left:auto">${creditsPill()}
        <span class="muted tsm">${esc(S.user.email)}</span>
        <button class="btn-ghost btn-sm" onclick="logout()">Log out</button>
      </div>
    </div>
    <div class="wrap">
      <div class="nav" id="nav"></div>
      <div id="view"></div>
    </div>`;
  renderNav();
  renderTab();
}
function renderNav() {
  const tabs = [["compose", "Compose"], ["accounts", "Accounts"], ["library", "Library"], ["ai", "AI Studio"], ["posts", "Posts"], ["analytics", "Analytics"], ["billing", "Plans"]];
  $("nav").innerHTML = tabs.map(([k, l]) => `<button class="${S.tab === k ? "on" : ""}" onclick="go('${k}')">${l}</button>`).join("");
}
function go(tab) { S.tab = tab; renderNav(); renderTab(); }

function renderTab() {
  const v = $("view");
  if (S.tab === "compose") return renderCompose(v);
  if (S.tab === "accounts") return renderAccounts(v);
  if (S.tab === "library") return renderLibrary(v);
  if (S.tab === "ai") return renderAI(v);
  if (S.tab === "posts") return renderPosts(v);
  if (S.tab === "analytics") return renderAnalytics(v);
  if (S.tab === "billing") return renderBilling(v);
}

// ---------- Compose ----------
function renderCompose(v) {
  const connected = S.accounts.filter((a) => a.status === "connected");
  v.innerHTML = `<div class="card">
    <div class="between" style="margin-bottom:10px"><h2 style="font-size:16px">Compose</h2><span class="badge b-accent">1 adaptive post per publish</span></div>
    <div class="fg"><label class="fl">Destinations</label>
      ${connected.length ? connected.map((a) => `<label class="chk"><input type="checkbox" class="dest" value="${a.id}" checked onchange="refreshMediaHint()"><span class="fb tsm">${esc(a.handle)}</span><span class="txs muted3">${esc(a.platform.name)}</span></label>`).join("") : `<p class="muted tsm">No connected accounts yet — add one under Accounts.</p>`}
    </div>
    <div class="fg"><label class="fl">Content (shared caption)</label><textarea id="ctext" placeholder="What do you want to say?"></textarea></div>
    <div class="fg"><label class="fl">Media</label>
      <div id="mstrip" class="mstrip"></div>
      <input type="file" id="mfile" accept="image/*,video/*" multiple hidden onchange="onPickFiles(this.files)">
      <div class="row"><button class="btn-sec btn-sm" onclick="document.getElementById('mfile').click()">+ Add image / video</button></div>
      <div id="mhint" class="txs muted3" style="margin-top:6px"></div>
    </div>
    <div id="vres"></div>
    <div class="row" style="margin-top:10px">
      <button class="btn-sec" onclick="doValidate()">Preflight check</button>
      <button class="btn-sec" onclick="doPublish('draft')">Save draft</button>
      <button class="btn-sec" onclick="doPublish('schedule')">Schedule</button>
      <button class="btn-primary" onclick="doPublish('publish')">Publish now</button>
    </div>
  </div>`;
  renderMediaStrip();
  refreshMediaHint();
}
function selectedDests() { return [...document.querySelectorAll(".dest:checked")].map((c) => c.value); }
function selectedPlatformKeys() {
  const ids = new Set(selectedDests());
  return S.accounts.filter((a) => ids.has(a.id)).map((a) => a.platform.key);
}
function renderMediaStrip() {
  const el = $("mstrip"); if (!el) return;
  if (!S.media.length) { el.innerHTML = `<span class="txs muted3">No media attached — text-only post. Files aren't stored; they're kept only until the post publishes.</span>`; return; }
  const canSave = (S.library?.quota?.limit ?? 0) > 0;
  el.innerHTML = S.media.map((m, i) => `<div class="mthumb">${m.kind === "image"
    ? `<img src="${m.url}" alt="">`
    : `<div class="mvid">▶ video</div>`}<button class="mx" title="Remove" onclick="removeMedia(${i})">✕</button>${
    canSave && m.id ? `<button class="msave ${m.saved ? "on" : ""}" title="${m.saved ? "Saved to library" : "Save to library"}" onclick="saveToLibrary(${i})">${m.saved ? "★" : "☆"}</button>` : ""
  }</div>`).join("");
}
async function saveToLibrary(i) {
  const m = S.media[i];
  if (!m || !m.id || m.saved) return;
  await guard(async () => {
    await API.mediaSave(m.id); // 402 here -> upgrade modal via guard()
    m.saved = true;
    try { S.library = await API.library(); } catch {}
    toast("Saved to library");
    renderMediaStrip();
  });
}
// Advisory, per selected platform: media requirement + image cap, from the backend specs.
function refreshMediaHint() {
  const el = $("mhint"); if (!el) return;
  const keys = selectedPlatformKeys();
  const imgs = S.media.filter((m) => m.kind === "image").length;
  const hasVideo = S.media.some((m) => m.kind === "video");
  const lines = [];
  for (const k of keys) {
    const s = S.specs[k]; if (!s) continue;
    if (s.mediaRequired && !S.media.length) lines.push(`${k}: needs ${s.mediaTypes.join("/")} — add media to publish here.`);
    if (hasVideo && !s.mediaTypes.includes("video")) lines.push(`${k}: won't accept video.`);
    if (s.maxImages > 0 && imgs > s.maxImages) lines.push(`${k}: allows ${s.maxImages} image(s); extras are dropped.`);
    if (s.maxImages === 0 && imgs > 0 && !s.mediaTypes.includes("image")) lines.push(`${k}: is video-only.`);
  }
  el.innerHTML = lines.length
    ? lines.map((l) => `⚠ ${esc(l)}`).join("<br>")
    : (S.media.length ? `${imgs} image(s)${hasVideo ? " + video" : ""} attached.` : "");
}
async function onPickFiles(fileList) {
  const files = [...(fileList || [])];
  if (!files.length) return;
  for (const f of files) {
    const kind = f.type.startsWith("video") ? "video" : "image";
    if (f.size > 25 * 1024 * 1024) { toast(`${f.name} is over 25 MB`, "err"); continue; }
    try {
      // 1) ask the API for a presigned PUT; 2) upload bytes straight to storage; 3) register the asset.
      const { uploadUrl, key } = await API.mediaSign({ filename: f.name.replace(/[^\w.\-]/g, "_"), contentType: f.type || "application/octet-stream", kind });
      const put = await fetch(uploadUrl, { method: "PUT", body: f, headers: { "Content-Type": f.type || "application/octet-stream" } });
      if (!put.ok) throw new Error(`upload failed (${put.status})`);
      let dims = {};
      if (kind === "image") dims = await imageDims(f).catch(() => ({}));
      const asset = await API.mediaRegister({ key, kind, bytes: f.size, ...dims, transient: true });
      S.media.push({ key, id: asset.id, kind, url: URL.createObjectURL(f), bytes: f.size, saved: false });
    } catch (e) {
      if (e.status === 503) toast("Object storage isn't configured on this server — set S3/R2 env vars to upload.", "err");
      else toast(`Couldn't upload ${f.name}: ${e.message}`, "err");
    }
  }
  $("mfile").value = "";
  renderMediaStrip();
  refreshMediaHint();
}
function removeMedia(i) { S.media.splice(i, 1); renderMediaStrip(); refreshMediaHint(); }

// ---------- Library (saved, reusable media — plan-gated) ----------
async function renderLibrary(v) {
  const q = S.library?.quota || { limit: 0, used: 0, remaining: 0 };
  const items = S.library?.items || [];
  if (q.limit === 0) {
    v.innerHTML = `<div class="card"><h2 style="font-size:16px;margin-bottom:6px">Media library</h2>
      <p class="muted tsm">Your plan doesn't include saved media. Images attached to a post are used once and then deleted. Upgrade to keep a reusable library.</p>
      <div class="row" style="margin-top:12px"><button class="btn-primary" onclick="go('billing')">See plans</button></div></div>`;
    return;
  }
  v.innerHTML = `<div class="card">
    <div class="between" style="margin-bottom:10px"><h2 style="font-size:16px">Media library</h2>
      <div class="row"><span class="badge ${q.remaining ? "b-accent" : "b-warn"}">${q.used} / ${q.limit} saved</span>${
        q.mbLimit ? `<span class="badge b-gray">${q.mbUsed ?? 0} / ${q.mbLimit} MB</span>` : ""}</div></div>
    <p class="muted tsm" style="margin-bottom:12px">Reusable images and videos. Attach them to any post — they aren't deleted after publishing. Delete one to free a slot.</p>
    ${items.length ? `<div class="lib-grid">${items.map((a) => `<div class="lib-card">
      ${a.kind === "image" && a.url ? `<img src="${esc(a.url)}" alt="">` : `<div class="mvid">▶ ${esc(a.kind)}</div>`}
      <div class="lib-act"><button class="btn-sec btn-sm" onclick="attachFromLibrary('${a.id}')">Attach</button>
      <button class="btn-ghost btn-sm" onclick="deleteLibrary('${a.id}')">Delete</button></div></div>`).join("")}</div>`
      : `<p class="muted tsm">Nothing saved yet. In Compose, upload an image and tap ☆ to keep it here.</p>`}
  </div>`;
}
async function attachFromLibrary(id) {
  const a = (S.library?.items || []).find((x) => x.id === id);
  if (!a) return;
  if (S.media.some((m) => m.id === id)) { toast("Already attached"); return; }
  S.media.push({ key: a.storageKey, id: a.id, kind: a.kind, url: a.url, saved: true });
  toast("Attached to composer");
  go("compose");
}
async function deleteLibrary(id) {
  await guard(async () => {
    await API.mediaDelete(id);
    S.media = S.media.filter((m) => m.id !== id);
    S.library = await API.library();
    renderTab();
  });
}
function imageDims(file) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve({ width: img.naturalWidth, height: img.naturalHeight });
    img.onerror = reject;
    img.src = URL.createObjectURL(file);
  });
}
async function doValidate() {
  await guard(async () => {
    const ids = selectedDests();
    if (!ids.length) return toast("Select at least one account");
    const mediaCount = S.media.length;
    const r = await API.validatePost({ sharedText: $("ctext").value, destinations: ids.map((id) => ({ accountId: id, mediaCount })) });
    $("vres").innerHTML = `<div class="list" style="margin-top:8px">${r.results.map((x) => `<div><div class="between"><span class="fb tsm">${esc(x.platform || "")} ${esc(x.handle || "")}</span><span class="badge ${x.ok ? "b-pos" : "b-neg"}">${x.ok ? "OK" : "Blocked"}</span></div>
      ${(x.errors || []).map((e) => `<div class="err-line">✕ ${esc(e)}</div>`).join("")}
      ${(x.warnings || []).map((w) => `<div class="warn-line">⚠ ${esc(w)}</div>`).join("")}
      ${x.adaptedText && x.adaptedText !== $("ctext").value ? `<div class="txs muted3" style="margin-top:3px">Adapted: ${esc(x.adaptedText.slice(0, 120))}${x.adaptedText.length > 120 ? "…" : ""}</div>` : ""}</div>`).join("")}</div>`;
  });
}
async function doPublish(action) {
  await guard(async () => {
    const ids = selectedDests();
    if (!ids.length) return toast("Select at least one account");
    const mediaKeys = S.media.map((m) => m.key);
    await API.createPost({ sharedText: $("ctext").value, action, destinations: ids.map((id) => ({ accountId: id, mediaKeys })) });
    toast(action === "publish" ? "Publishing…" : action === "schedule" ? "Scheduled" : "Draft saved");
    if (action !== "draft") S.media = [];
    S.credits = await API.aiCredits();
    renderShell();
  });
}

// ---------- Accounts ----------
// Networks that post for real with NO platform approval and no central API key —
// each user supplies their own credential. These work today.
const READY_NOW = ["bs", "ms", "tg", "dc"];
// Per-network connect form: the fields to collect and how to send them.
const CONNECT_SPECS = {
  bs: {
    help: "In the Bluesky app: Settings → App Passwords → Add App Password. Paste that here (not your main password).",
    fields: [
      { id: "bs_id", label: "Handle", placeholder: "name.bsky.social" },
      { id: "bs_pw", label: "App password", placeholder: "xxxx-xxxx-xxxx-xxxx", type: "password" },
    ],
    submit: () => API.blueskyConnect({ identifier: val("bs_id"), appPassword: val("bs_pw") }),
  },
  ms: {
    help: "In Mastodon (web): Preferences → Development → New application → give it write scope → copy 'Your access token'.",
    fields: [
      { id: "ms_inst", label: "Instance", placeholder: "mastodon.social" },
      { id: "ms_tok", label: "Access token", placeholder: "paste token", type: "password" },
      { id: "ms_handle", label: "Handle (display)", placeholder: "@you@mastodon.social" },
    ],
    submit: () => API.connectManual({ platformKey: "ms", handle: val("ms_handle") || val("ms_inst"), externalId: val("ms_inst").replace(/^https?:\/\//, ""), accessToken: val("ms_tok") }),
  },
  tg: {
    help: "Create a bot with @BotFather to get a bot token. Add the bot to your channel as an admin, then enter the channel as @name (or a numeric chat id).",
    fields: [
      { id: "tg_tok", label: "Bot token", placeholder: "123456:ABC-DEF…", type: "password" },
      { id: "tg_chat", label: "Channel / chat", placeholder: "@mychannel" },
    ],
    submit: () => API.connectManual({ platformKey: "tg", handle: val("tg_chat"), externalId: val("tg_chat"), accessToken: val("tg_tok") }),
  },
  dc: {
    help: "In Discord: Server/Channel settings → Integrations → Webhooks → New Webhook → Copy Webhook URL. Paste it here.",
    fields: [
      { id: "dc_hook", label: "Webhook URL", placeholder: "https://discord.com/api/webhooks/…", type: "password" },
      { id: "dc_handle", label: "Name (display)", placeholder: "My Discord channel" },
    ],
    submit: () => API.connectManual({ platformKey: "dc", handle: val("dc_handle") || "Discord channel", accessToken: val("dc_hook") }),
  },
};
const val = (id) => ($(id)?.value || "").trim();

function renderAccounts(v) {
  const ready = S.platforms.filter((p) => READY_NOW.includes(p.key));
  const approval = S.platforms.filter((p) => !READY_NOW.includes(p.key));
  v.innerHTML = `<div class="card">
    <h2 style="font-size:16px;margin-bottom:10px">Connected accounts</h2>
    <div class="list">${S.accounts.length ? S.accounts.map((a) => `<div class="between"><div><span class="fb tsm">${esc(a.handle)}</span> <span class="txs muted3">${esc(a.platform.name)}</span></div><div class="row"><span class="badge ${a.status === "connected" ? "b-pos" : "b-warn"}">${esc(a.status)}</span><button class="btn-ghost btn-sm" onclick="removeAccount('${a.id}')">Remove</button></div></div>`).join("") : `<p class="muted tsm">None yet — connect one below.</p>`}</div>
  </div>
  <div class="card">
    <div class="between" style="margin-bottom:6px"><h2 style="font-size:16px">Connect a network — ready now</h2><span class="badge b-pos">no approval needed</span></div>
    <p class="muted tsm" style="margin-bottom:10px">These publish for real right away using your own account credential. Nothing is shared with other users.</p>
    <div class="fg"><label class="fl">Network</label><select id="rnplat" onchange="renderConnectFields()">${ready.map((p) => `<option value="${p.key}">${esc(p.name)}</option>`).join("")}</select></div>
    <div id="connectFields"></div>
    <div id="connectHelp" class="txs muted3" style="margin:4px 0 10px"></div>
    <div class="row"><button class="btn-primary" onclick="doReadyConnect()">Connect</button></div>
  </div>
  <div class="card">
    <h2 style="font-size:16px;margin-bottom:8px">Other networks</h2>
    <p class="muted tsm">${approval.map((p) => esc(p.name)).join(", ")} need an approved developer app (platform review) before they can post. They switch on here automatically once approval is in place.</p>
  </div>`;
  renderConnectFields();
}
function renderConnectFields() {
  const key = $("rnplat")?.value || READY_NOW[0];
  const spec = CONNECT_SPECS[key]; if (!spec) return;
  $("connectFields").innerHTML = spec.fields.map((f) => `<div class="fg"><label class="fl">${esc(f.label)}</label><input id="${f.id}" type="${f.type || "text"}" placeholder="${esc(f.placeholder || "")}"></div>`).join("");
  $("connectHelp").innerHTML = "ℹ " + esc(spec.help);
}
async function doReadyConnect() {
  const key = $("rnplat")?.value; const spec = CONNECT_SPECS[key]; if (!spec) return;
  const missing = spec.fields.find((f) => !val(f.id));
  if (missing) return toast(`Enter ${missing.label}`);
  await guard(async () => {
    await spec.submit();
    S.accounts = await API.accounts();
    toast("Connected — you can post to it from Compose");
    renderTab();
  });
}
async function removeAccount(id) {
  await guard(async () => { await API.accountDelete(id); S.accounts = await API.accounts(); toast("Removed"); renderTab(); });
}

// ---------- AI ----------
function renderAI(v) {
  v.innerHTML = `<div class="grid2">
    <div class="card"><h2 style="font-size:16px;margin-bottom:10px">AI text</h2>
      <div class="fg"><textarea id="aiprompt" placeholder="Brief…">New scheduling feature that saves 10 hours a week</textarea></div>
      ${(S.credits?.premiumTextOutRemaining && Number(S.credits.premiumTextOutRemaining) > 0)
        ? `<label class="chk" style="margin-bottom:8px"><input type="checkbox" id="aiprem"><span class="fb tsm">Use premium model</span><span class="txs muted3">higher quality · separate budget</span></label>` : ""}
      <button class="btn-primary" onclick="genText()">Generate</button>
      <div id="aiout" class="txs" style="white-space:pre-wrap;margin-top:12px"></div>
    </div>
    <div class="card"><h2 style="font-size:16px;margin-bottom:10px">AI image</h2>
      <div class="fg"><textarea id="imgprompt" placeholder="Describe the image…">Minimal flat-lay of a desk in morning light</textarea></div>
      <button class="btn-primary" onclick="genImage()">Generate (3 credits)</button>
      <div id="imgout" style="margin-top:12px"></div>
    </div>
  </div>`;
}
async function genText() {
  await guard(async () => {
    const tier = $("aiprem") && $("aiprem").checked ? "premium" : "economy";
    const r = await API.aiText({ prompt: $("aiprompt").value, tier });
    S.credits = await API.aiCredits(); renderShell(); S.tab = "ai"; renderTab();
    $("aiout").textContent = r.text;
  });
}
async function genImage() {
  await guard(async () => {
    const r = await API.aiImage({ prompt: $("imgprompt").value });
    $("imgout").innerHTML = `<img src="${r.url}" style="width:100%;border-radius:8px;border:1px solid var(--line)">`;
    S.credits = await API.aiCredits();
  });
}

// ---------- Posts ----------
async function renderPosts(v) {
  v.innerHTML = `<div class="card"><p class="muted tsm">Loading…</p></div>`;
  const posts = await API.posts();
  v.innerHTML = `<div class="card"><h2 style="font-size:16px;margin-bottom:10px">Posts</h2>
    <div class="list">${posts.length ? posts.map((p) => `<div><div class="between"><span class="tsm">${esc((p.sharedText || "").slice(0, 80))}</span><span class="badge b-gray">${esc(p.status)}</span></div>
      <div class="row" style="margin-top:4px">${p.destinations.map((d) => `<span class="badge ${d.status === "PUBLISHED" ? "b-pos" : d.status === "FAILED" ? "b-neg" : d.status === "ACTION_REQUIRED" ? "b-warn" : "b-gray"}">${esc(d.socialAccount?.platform?.key || "")}: ${esc(d.status)}</span>`).join("")}</div>
      ${p.destinations.some((d) => d.lastError) ? `<div class="warn-line">${esc(p.destinations.find((d) => d.lastError)?.lastError || "")}</div>` : ""}</div>`).join("") : `<p class="muted tsm">No posts yet.</p>`}</div>
  </div>`;
}

// ---------- Analytics ----------
async function renderAnalytics(v) {
  v.innerHTML = `<div class="card"><p class="muted tsm">Loading…</p></div>`;
  const a = await API.analytics();
  const r = a.rollup || {};
  v.innerHTML = `<div class="card"><h2 style="font-size:16px;margin-bottom:12px">Analytics</h2>
    <div class="row">${[["Followers", r.followers], ["Reach", r.reach], ["Engagements", r.engagements], ["Clicks", r.clicks]].map(([l, n]) => `<div class="pill">${l} <b>${n ?? 0}</b></div>`).join("")}</div>
    <p class="muted txs" style="margin-top:12px">Metrics are API-sourced only — zeros until a network insights fetcher is connected and a sync has run.</p>
  </div>`;
}

// ---------- Billing ----------
async function renderBilling(v) {
  if (!S.plans) S.plans = await API.plans();
  v.innerHTML = `<div class="card"><h2 style="font-size:16px;margin-bottom:12px">Plans</h2>
    <div class="list">${S.plans.plans.map((p) => { const custom = p.features && p.features.custom; const priceLabel = custom ? "Custom" : (p.monthlyPrice ? "$" + (p.monthlyPrice / 100).toFixed(0) + "/mo" : "Free"); return `<div class="between"><div><span class="fb tsm">${esc(p.name)}</span> <span class="txs muted3">${custom ? "unlimited posting" : p.adaptivePosts + " adaptive"} · ${p.maxAccounts} accounts</span></div><div class="row"><span class="mono fb">${priceLabel}</span>${custom ? "" : (p.monthlyPrice ? `<button class="btn-sec btn-sm" onclick="doCheckout('subscription','${p.key}')">Choose</button>` : "")}</div></div>`; }).join("")}</div>
  </div>
  <div class="card"><h2 style="font-size:16px;margin-bottom:10px">Redeem AppSumo code</h2>
    <div class="row"><input id="code" placeholder="AS-SOCIOPOST-DEMO01" style="max-width:240px"><button class="btn-primary" onclick="doRedeem()">Redeem</button></div>
  </div>`;
}
async function doRedeem() {
  await guard(async () => {
    const r = await API.redeem($("code").value);
    toast(r.alreadyRedeemed ? "Already redeemed" : `Redeemed: ${r.tier}`);
    await refreshData(); renderShell();
  });
}

// ---------- boot ----------
window.go = go; window.logout = logout; window.doLogin = doLogin; window.doRegister = doRegister;
window.doValidate = doValidate; window.doPublish = doPublish;
window.renderConnectFields = renderConnectFields; window.doReadyConnect = doReadyConnect; window.removeAccount = removeAccount;
window.genText = genText; window.genImage = genImage;
window.doRedeem = doRedeem; window.doCheckout = doCheckout;
window.onPickFiles = onPickFiles; window.removeMedia = removeMedia; window.refreshMediaHint = refreshMediaHint;
window.saveToLibrary = saveToLibrary; window.attachFromLibrary = attachFromLibrary; window.deleteLibrary = deleteLibrary;
(async () => {
  if (API.isAuthed()) {
    try { await loadApp(); } catch { renderAuth(); }
  } else renderAuth();
})();
