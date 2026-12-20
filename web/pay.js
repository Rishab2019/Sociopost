/* SocioPay — shared PayPal + Google Pay helper for the landing page and the app.
 * Razorpay (India) stays inline where it's used. This module adds PayPal and a
 * standalone Google Pay button (Google Pay routed through PayPal, so no extra
 * processor). Entitlements are granted server-side on capture — the browser only
 * creates the order and relays approval. Exposes window.SocioPay. */
(function () {
  const S = {
    config: null,
    _sdkPromise: null,
    _subPromise: null,
  };

  function loadScript(src, attrs) {
    return new Promise((resolve, reject) => {
      const el = document.createElement("script");
      el.src = src;
      el.async = true;
      if (attrs) Object.keys(attrs).forEach((k) => el.setAttribute(k, attrs[k]));
      el.onload = () => resolve();
      el.onerror = () => reject(new Error("Failed to load " + src));
      document.head.appendChild(el);
    });
  }

  // Fetch runtime config (PayPal client id, currency, env) once.
  S.loadConfig = async function () {
    if (S.config) return S.config;
    try {
      S.config = await (await fetch("/api/public/config")).json();
    } catch (_) {
      S.config = {};
    }
    return S.config;
  };

  // Load the PayPal JS SDK (buttons + googlepay) and the Google Pay JS, once.
  // Resolves to true when PayPal is available, false if not configured.
  S.loadSdk = async function () {
    if (S._sdkPromise) return S._sdkPromise;
    S._sdkPromise = (async () => {
      const c = await S.loadConfig();
      if (!c || !c.paypalClientId) return false;
      const cur = c.paypalCurrency || "USD";
      const sdkUrl =
        "https://www.paypal.com/sdk/js?client-id=" +
        encodeURIComponent(c.paypalClientId) +
        "&currency=" + encodeURIComponent(cur) +
        "&intent=capture&components=buttons,googlepay";
      // Ad blockers, privacy extensions and some networks block PayPal's script.
      // Report "not available" so the page can say so instead of showing nothing.
      try { await loadScript(sdkUrl); } catch (_) { S._sdkPromise = null; return false; }
      // Google Pay JS is best-effort — PayPal buttons still work without it.
      try { await loadScript("https://pay.google.com/gp/p/js/pay.js"); } catch (_) {}
      return !!window.paypal;
    })();
    return S._sdkPromise;
  };

  // A second copy of the PayPal SDK for auto-renewing plans. Subscriptions need
  // vault=true&intent=subscription, which can't share a script with one-time
  // orders, so it loads under its own name (window.paypalSubscriptions).
  S.loadSubSdk = async function () {
    if (S._subPromise) return S._subPromise;
    S._subPromise = (async () => {
      const c = await S.loadConfig();
      if (!c || !c.paypalClientId) return false;
      const sdkUrl =
        "https://www.paypal.com/sdk/js?client-id=" +
        encodeURIComponent(c.paypalClientId) +
        "&vault=true&intent=subscription&components=buttons";
      try { await loadScript(sdkUrl, { "data-namespace": "paypalSubscriptions" }); } catch (_) { S._subPromise = null; return false; }
      return !!window.paypalSubscriptions;
    })();
    return S._subPromise;
  };

  /* Render PayPal subscribe buttons into `container`. Resolves true when shown.
   * opts = { createSubscription: async ()=>subscriptionId, onApprove: async (subscriptionId)=>{},
   *          onError: (e)=>{}, onCancel: ()=>{} } */
  S.renderPayPalSubscription = async function (container, opts) {
    const ok = await S.loadSubSdk().catch(() => false);
    const ns = window.paypalSubscriptions;
    if (!ok || !ns || !ns.Buttons) return false;
    container.innerHTML = "";
    try {
      await ns
        .Buttons({
          style: { layout: "vertical", shape: "rect", label: "subscribe", height: 44 },
          createSubscription: () => opts.createSubscription(),
          onApprove: async (data) => {
            try { await opts.onApprove(data.subscriptionID); }
            catch (e) { opts.onError && opts.onError(e); }
          },
          onCancel: () => { opts.onCancel && opts.onCancel(); },
          onError: (e) => { opts.onError && opts.onError(e); },
        })
        .render(container);
      return true;
    } catch (e) {
      opts.onError && opts.onError(e);
      return false;
    }
  };

  S.available = async function () {
    const c = await S.loadConfig();
    return { paypal: !!(c && c.paypalClientId), razorpay: !!(c && c.razorpayEnabled), payments: !!(c && c.paymentsEnabled) };
  };

  /* Render PayPal smart buttons into `container`. Resolves true when shown.
   * opts = { createOrder: async ()=>orderId, onApprove: async (orderId)=>result,
   *          onError: (e)=>{}, onCancel: ()=>{} }
   * If onApprove resolves to { restart: true } (card declined), PayPal reopens so
   * the buyer can pick another card or account. */
  S.renderPayPal = async function (container, opts) {
    const ok = await S.loadSdk().catch(() => false);
    if (!ok || !window.paypal || !window.paypal.Buttons) return false;
    container.innerHTML = "";
    try {
      await window.paypal
        .Buttons({
          style: { layout: "vertical", shape: "rect", label: "paypal", height: 44 },
          createOrder: () => opts.createOrder(),
          onApprove: async (data, actions) => {
            try {
              const r = await opts.onApprove(data.orderID);
              if (r && r.restart && actions && actions.restart) return actions.restart();
            }
            catch (e) { opts.onError && opts.onError(e); }
          },
          onCancel: () => { opts.onCancel && opts.onCancel(); },
          onError: (e) => { opts.onError && opts.onError(e); },
        })
        .render(container);
      return true;
    } catch (e) {
      opts.onError && opts.onError(e);
      return false;
    }
  };

  /* Render a standalone Google Pay button (Google Pay via PayPal) into `container`.
   * opts additionally needs amount = { value: "19.00", currency: "USD" }. */
  S.renderGooglePay = async function (container, opts) {
    const ok = await S.loadSdk().catch(() => false);
    if (!ok || !window.paypal || !window.paypal.Googlepay || !window.google || !window.google.payments) return false;
    try {
      const gp = window.paypal.Googlepay();
      const conf = await gp.config();
      const env = (S.config && S.config.paypalEnv === "sandbox") ? "TEST" : "PRODUCTION";
      const paymentsClient = new window.google.payments.api.PaymentsClient({ environment: env });
      const ready = await paymentsClient.isReadyToPay({
        apiVersion: conf.apiVersion,
        apiVersionMinor: conf.apiVersionMinor,
        allowedPaymentMethods: conf.allowedPaymentMethods,
      });
      if (!ready.result) return false;

      const onClick = async () => {
        try {
          const orderId = await opts.createOrder();
          const paymentDataRequest = {
            apiVersion: conf.apiVersion,
            apiVersionMinor: conf.apiVersionMinor,
            allowedPaymentMethods: conf.allowedPaymentMethods,
            merchantInfo: conf.merchantInfo,
            transactionInfo: {
              totalPriceStatus: "FINAL",
              totalPrice: String(opts.amount.value),
              currencyCode: opts.amount.currency,
              countryCode: conf.countryCode || "US",
            },
          };
          const paymentData = await paymentsClient.loadPaymentData(paymentDataRequest);
          let confirm = await gp.confirmOrder({ orderId, paymentMethodData: paymentData.paymentMethodData });
          if (confirm.status === "PAYER_ACTION_REQUIRED") {
            await gp.initiatePayerAction({ orderId });
            confirm = { status: "APPROVED" };
          }
          if (confirm.status === "APPROVED") await opts.onApprove(orderId);
          else throw new Error("Google Pay not approved");
        } catch (e) {
          // User closing the sheet throws CANCELED — don't treat as an error.
          if (e && (e.statusCode === "CANCELED" || e.message === "User closed the Payment Request UI.")) return;
          opts.onError && opts.onError(e);
        }
      };

      const button = paymentsClient.createButton({
        onClick,
        buttonType: "pay",
        buttonSizeMode: "fill",
        buttonColor: "black",
      });
      container.innerHTML = "";
      container.appendChild(button);
      return true;
    } catch (e) {
      return false;
    }
  };

  window.SocioPay = S;
})();
