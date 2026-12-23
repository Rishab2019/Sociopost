/* SocioPost lightweight product analytics.
 * Loaded by both the landing page and the app. Sends anonymous pageview and
 * click events to /api/track. A per-visitor id lives in localStorage; the
 * signed-in user is identified server-side from the bearer token (never sent in
 * the body). No personal data is collected here. Admins' browsers send nothing. */
(function () {
  try {
    // Site admins are never tracked. The app sets this flag when an admin signs in,
    // so their later visits (signed in or not) from this browser aren't sent either.
    if (localStorage.getItem("sp_notrack") === "1") { window.spTrack = window.spPageview = function () {}; return; }
    var ENDPOINT = location.origin + "/api/track";
    var AREA = location.pathname.indexOf("/app") === 0 ? "app" : "landing";
    var SID_KEY = "sp_sid";
    var sid = localStorage.getItem(SID_KEY);
    if (!sid) {
      sid = (window.crypto && crypto.randomUUID) ? crypto.randomUUID() : String(Date.now()) + Math.random().toString(36).slice(2);
      localStorage.setItem(SID_KEY, sid);
    }
    function authToken() { try { return localStorage.getItem("sociopost_token") || ""; } catch (_) { return ""; } }

    function send(ev) {
      ev.sessionId = sid;
      ev.area = AREA;
      var body = JSON.stringify(ev);
      try {
        var headers = { "Content-Type": "application/json" };
        var t = authToken();
        if (t) headers["Authorization"] = "Bearer " + t;
        fetch(ENDPOINT, { method: "POST", headers: headers, body: body, keepalive: true }).catch(function () {});
      } catch (_) {
        try { navigator.sendBeacon(ENDPOINT, new Blob([body], { type: "application/json" })); } catch (e) {}
      }
    }
    window.spTrack = send;

    function pageview(path) {
      send({ type: "pageview", path: path || (location.pathname + (location.hash || "")), ref: document.referrer || "" });
    }
    window.spPageview = pageview;
    pageview();
    window.addEventListener("hashchange", function () { pageview(); });

    // Delegated click tracking: anything with data-ev, or any link/button.
    document.addEventListener("click", function (e) {
      var el = e.target && e.target.closest ? e.target.closest("[data-ev],a,button") : null;
      if (!el) return;
      var label = el.getAttribute("data-ev") || (el.getAttribute("aria-label") || el.textContent || "").trim().replace(/\s+/g, " ").slice(0, 80);
      if (!label) return;
      send({ type: "click", path: location.pathname, label: label });
    }, true);
  } catch (_) { /* analytics must never break the page */ }
})();
