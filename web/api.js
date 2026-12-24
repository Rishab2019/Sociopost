// Tiny API client for the SocioPost backend. Same-origin (served by Express),
// so no CORS config is needed. Stores JWT + active workspace in localStorage.
const API = (() => {
  const TOKEN_KEY = "sociopost_token";
  const WS_KEY = "sociopost_ws";

  const getToken = () => localStorage.getItem(TOKEN_KEY) || "";
  const setToken = (t) => (t ? localStorage.setItem(TOKEN_KEY, t) : localStorage.removeItem(TOKEN_KEY));
  const getWs = () => localStorage.getItem(WS_KEY) || "";
  const setWs = (w) => (w ? localStorage.setItem(WS_KEY, w) : localStorage.removeItem(WS_KEY));

  async function req(method, path, body, useWs = true) {
    const headers = { "Content-Type": "application/json" };
    const token = getToken();
    if (token) headers.Authorization = `Bearer ${token}`;
    if (useWs && getWs()) headers["x-workspace-id"] = getWs();
    let res;
    try {
      res = await fetch(`/api${path}`, { method, headers, body: body ? JSON.stringify(body) : undefined });
    } catch (_) {
      // Offline, DNS, or the server restarting: status 0 tells callers it's the connection.
      const err = new Error("Couldn't reach SocioPost. Check your internet connection and try again.");
      err.status = 0;
      throw err;
    }
    const text = await res.text();
    let data = {};
    // A proxy error page (HTML) during a deploy is not JSON; don't crash on it.
    try { data = text ? JSON.parse(text) : {}; } catch (_) { data = {}; }
    if (!res.ok) {
      const err = new Error(data.error || (res.status >= 500 ? "Something went wrong on our side. Please try again in a moment." : `Request failed (${res.status})`));
      err.status = res.status; // 402 => upgrade needed
      err.data = data;
      throw err;
    }
    return data;
  }

  return {
    getToken, setToken, getWs, setWs,
    isAuthed: () => !!getToken(),
    health: () => req("GET", "/health", null, false),
    register: (b) => req("POST", "/auth/register", b, false),
    login: (b) => req("POST", "/auth/login", b, false),
    verifyCode: (b) => req("POST", "/auth/verify-code", b, false),
    resendCode: (b) => req("POST", "/auth/resend-code", b, false),
    forgotPassword: (b) => req("POST", "/auth/forgot-password", b, false),
    checkReset: (token) => req("POST", "/auth/reset-password/check", { token }, false),
    resetPassword: (b) => req("POST", "/auth/reset-password", b, false),
    googleStatus: () => req("GET", "/auth/google/status", null, false),
    googleExchange: (code) => req("POST", "/auth/google/exchange", { code }, false),
    me: () => req("GET", "/auth/me", null, false),
    updateMe: (b) => req("PATCH", "/auth/me", b, false),
    changePassword: (b) => req("POST", "/auth/change-password", b, false),
    logoutAll: () => req("POST", "/auth/logout-all", {}, false),
    resendVerification: () => req("POST", "/auth/resend-verification", {}, false),
    platforms: () => req("GET", "/accounts/platforms", null, false),
    accounts: () => req("GET", "/accounts"),
    connectManual: (b) => req("POST", "/accounts/connect", b),
    blueskyConnect: (b) => req("POST", "/accounts/bluesky/connect", b),
    lemmyConnect: (b) => req("POST", "/accounts/lemmy/connect", b),
    accountDelete: (id) => req("DELETE", `/accounts/${id}`),
    oauthStart: (platform) => req("GET", `/oauth/${platform}/start`),
    oauthPending: (id) => req("GET", `/oauth/pending/${encodeURIComponent(id)}`),
    oauthChoose: (id, ids) => req("POST", `/oauth/pending/${encodeURIComponent(id)}/choose`, { ids }),
    aiCredits: () => req("GET", "/ai/credits"),
    aiText: (b) => req("POST", "/ai/text", b),
    aiAdapt: (b) => req("POST", "/ai/adapt", b),
    aiImage: (b) => req("POST", "/ai/image", b),
    aiFromUrl: (b) => req("POST", "/ai/from-url", b),
    aiLinkImage: (b) => req("POST", "/ai/link-image", b),
    aiKeys: () => req("GET", "/ai/keys"),
    aiKeySet: (b) => req("PUT", "/ai/keys", b),
    aiKeyRemove: (p) => req("DELETE", `/ai/keys/${p}`),
    brandGet: () => req("GET", "/brand"),
    brandSave: (b) => req("PUT", "/brand", b),
    brandAnalyze: () => req("POST", "/brand/analyze", {}),
    brandGenerate: (b) => req("POST", "/brand/generate", b || {}),
    validatePost: (b) => req("POST", "/posts/validate", b),
    createPost: (b) => req("POST", "/posts", b),
    updatePost: (id, b) => req("PATCH", `/posts/${id}`, b),
    deletePost: (id) => req("DELETE", `/posts/${id}`),
    mediaSign: (b) => req("POST", "/media/sign", b),
    mediaRegister: (b) => req("POST", "/media/register", b),
    specs: () => req("GET", "/posts/specs"),
    mediaSign: (b) => req("POST", "/media/sign", b),
    mediaRegister: (b) => req("POST", "/media/register", b),
    library: () => req("GET", "/media/library"),
    mediaSave: (id) => req("POST", `/media/${id}/save`),
    mediaDelete: (id) => req("DELETE", `/media/${id}`),
    posts: (status) => req("GET", `/posts${status ? "?status=" + status : ""}`),
    plans: () => req("GET", "/plans", null, false),
    redeem: (code) => req("POST", "/appsumo/redeem", { code }),
    analytics: () => req("GET", "/analytics"),
    automations: () => req("GET", "/automations"),
    automationCreate: (b) => req("POST", "/automations", b),
    automationUpdate: (id, b) => req("PATCH", `/automations/${encodeURIComponent(id)}`, b),
    automationDelete: (id) => req("DELETE", `/automations/${encodeURIComponent(id)}`),
    checkout: (b) => req("POST", "/billing/checkout", b),
    razorpayConfirm: (b) => req("POST", "/billing/razorpay/confirm", b),
    razorpayAccess: () => req("GET", "/billing/razorpay/access"),
    paypalCreateOrder: (b) => req("POST", "/billing/paypal/create-order", b),
    paypalCapture: (orderId) => req("POST", "/billing/paypal/capture", { orderId }),
    // auto-renewing plans (PayPal subscriptions)
    paypalSubscribe: (b) => req("POST", "/billing/paypal/subscription", b),
    paypalConfirmSubscription: (subscriptionId) => req("POST", "/billing/paypal/subscription/confirm", { subscriptionId }),
    billingStatus: () => req("GET", "/billing/subscription"),
    billingPayments: () => req("GET", "/billing/payments"),
    cancelAutoRenew: () => req("POST", "/billing/subscription/cancel", {}),
    // admin (role=admin only; backend enforces)
    adminUsage: () => req("GET", "/admin/usage", null, false),
    adminUsers: () => req("GET", "/admin/users", null, false),
    adminPayments: () => req("GET", "/admin/payments", null, false),
    adminRzpTestOrder: () => req("POST", "/admin/razorpay/test-order", {}),
    adminRzpTestConfirm: (b) => req("POST", "/admin/razorpay/test-confirm", b),
    adminTestLogin: (b) => req("POST", "/admin/test-logins", b, false),
    adminDuplicates: () => req("GET", "/admin/duplicate-emails", null, false),
    adminCodes: () => req("GET", "/admin/codes", null, false),
    adminGenCodes: (b) => req("POST", "/admin/codes/generate", b, false),
    adminRevokeCode: (id) => req("POST", `/admin/codes/${id}/revoke`, {}, false),
    adminEnquiries: () => req("GET", "/admin/enquiries", null, false),
    // range: a number of days, or { days }, { hours } or { from, to } (ISO times)
    adminAnalytics: (range) => {
      const r = typeof range === "object" && range ? range : { days: range || 14 };
      const q = Object.keys(r).filter((k) => r[k] != null).map((k) => `${k}=${encodeURIComponent(r[k])}`).join("&");
      return req("GET", `/admin/analytics?${q}`, null, false);
    },
    adminFunnel: (days) => req("GET", `/admin/analytics/funnel?days=${days||30}`, null, false),
    adminEngagement: () => req("GET", "/admin/analytics/engagement", null, false),
    adminPeople: (q) => req("GET", `/admin/analytics/people${q ? "?q=" + encodeURIComponent(q) : ""}`, null, false),
    adminPerson: (id) => req("GET", `/admin/analytics/people/${encodeURIComponent(id)}`, null, false),
    adminWaitlist: () => req("GET", "/admin/waitlist", null, false),
    adminSupport: () => req("GET", "/admin/support", null, false),
    adminRefunds: () => req("GET", "/admin/refunds", null, false),
    adminSupportHandled: (id, handled = true) => req("POST", `/admin/support/${id}/handled`, { handled }, false),
    adminArticles: () => req("GET", "/admin/articles", null, false),
    adminArticleUpdate: (id, data) => req("PATCH", `/admin/articles/${id}`, data, false),
    adminArticleCreate: (data) => req("POST", "/admin/articles", data, false),
    adminArticleGenerate: (data) => req("POST", "/admin/articles/generate", data, false),
    adminIndexNowSendAll: () => req("POST", "/admin/indexnow/send-all", {}, false),
  };
})();
