import crypto from "node:crypto";
import { afterEach, describe, expect, it } from "vitest";
import { chargeAmount, inrPerUsd, inrPrice, notesOf, razorpayConfigured, razorpayLive, razorpayMode, razorpayOpenTo, razorpayTestKeys, usdCentsToPaise, verifyPaymentSignature, verifyWebhookSignature } from "./razorpay";

const saved = { ...process.env };
afterEach(() => {
  for (const k of ["RAZORPAY_KEY_ID", "RAZORPAY_KEY_SECRET", "RAZORPAY_WEBHOOK_SECRET", "RAZORPAY_CURRENCY", "RAZORPAY_INR_PER_USD", "PAYMENTS_ENABLED"]) {
    if (saved[k] === undefined) delete process.env[k];
    else process.env[k] = saved[k];
  }
});

describe("rupee prices", () => {
  it("convert USD cents to a whole-rupee price ending in 9", () => {
    expect(usdCentsToPaise(500, 92)).toBe(45900);
    expect(usdCentsToPaise(900, 92)).toBe(82900);
    expect(usdCentsToPaise(1900, 92)).toBe(174900);
    expect(usdCentsToPaise(13900, 92)).toBe(1278900);
    expect(usdCentsToPaise(100, 92)).toBe(9900);
    expect(usdCentsToPaise(0, 92)).toBe(0);
  });
  it("use the rate from the settings, within sane bounds", () => {
    process.env.RAZORPAY_INR_PER_USD = "85";
    expect(inrPerUsd()).toBe(85);
    process.env.RAZORPAY_INR_PER_USD = "abc";
    expect(inrPerUsd()).toBe(92);
    process.env.RAZORPAY_INR_PER_USD = "1";
    expect(inrPerUsd()).toBe(92);
  });
  it("charge in rupees by default, and in cents when the currency is USD", () => {
    delete process.env.RAZORPAY_CURRENCY;
    delete process.env.RAZORPAY_INR_PER_USD;
    expect(chargeAmount(900)).toEqual({ amount: 82900, currency: "INR" });
    expect(inrPrice(900)).toBe(82900);
    process.env.RAZORPAY_CURRENCY = "USD";
    expect(chargeAmount(900)).toEqual({ amount: 900, currency: "USD" });
    expect(inrPrice(900)).toBeNull();
  });
});

describe("razorpayConfigured", () => {
  it("needs all three keys, and ignores placeholders", () => {
    process.env.RAZORPAY_KEY_ID = "rzp_live_abc123";
    process.env.RAZORPAY_KEY_SECRET = "secret123456";
    delete process.env.RAZORPAY_WEBHOOK_SECRET;
    expect(razorpayConfigured()).toBe(false);
    process.env.RAZORPAY_WEBHOOK_SECRET = "changeme";
    expect(razorpayConfigured()).toBe(false);
    process.env.RAZORPAY_WEBHOOK_SECRET = "whsec_real_value";
    expect(razorpayConfigured()).toBe(true);
    process.env.PAYMENTS_ENABLED = "false";
    expect(razorpayLive()).toBe(false);
    process.env.PAYMENTS_ENABLED = "true";
    expect(razorpayLive()).toBe(true);
    expect(razorpayMode()).toBe("live");
    expect(razorpayOpenTo(false)).toBe(true);
  });

  it("with test keys, opens only to testers and needs no webhook secret", () => {
    process.env.PAYMENTS_ENABLED = "true";
    process.env.RAZORPAY_KEY_ID = "rzp_test_abc123";
    process.env.RAZORPAY_KEY_SECRET = "secret123456";
    delete process.env.RAZORPAY_WEBHOOK_SECRET;
    expect(razorpayTestKeys()).toBe(true);
    expect(razorpayConfigured()).toBe(true);
    expect(razorpayLive()).toBe(false);
    expect(razorpayMode()).toBe("test");
    expect(razorpayOpenTo(false)).toBe(false);
    expect(razorpayOpenTo(true)).toBe(true);
    // Adding the webhook secret doesn't open test keys to every buyer.
    process.env.RAZORPAY_WEBHOOK_SECRET = "whsec_real_value";
    expect(razorpayLive()).toBe(false);
    expect(razorpayOpenTo(false)).toBe(false);
    process.env.PAYMENTS_ENABLED = "false";
    expect(razorpayOpenTo(true)).toBe(false);
    expect(razorpayMode()).toBe("off");
  });
});

describe("signatures", () => {
  it("accept only the checkout signature Razorpay makes", () => {
    const sig = crypto.createHmac("sha256", "keysecret").update("order_1|pay_1").digest("hex");
    expect(verifyPaymentSignature("order_1", "pay_1", sig, "keysecret")).toBe(true);
    expect(verifyPaymentSignature("order_1", "pay_2", sig, "keysecret")).toBe(false);
    expect(verifyPaymentSignature("order_1", "pay_1", sig, "other")).toBe(false);
    expect(verifyPaymentSignature("order_1", "pay_1", undefined, "keysecret")).toBe(false);
  });
  it("accept only a webhook body signed with the webhook secret", () => {
    const body = Buffer.from('{"event":"order.paid"}');
    const sig = crypto.createHmac("sha256", "whsec").update(body).digest("hex");
    expect(verifyWebhookSignature(body, sig, "whsec")).toBe(true);
    expect(verifyWebhookSignature(Buffer.from('{"event":"order.paid "}'), sig, "whsec")).toBe(false);
    expect(verifyWebhookSignature(body, "short", "whsec")).toBe(false);
    expect(verifyWebhookSignature(body, sig, "")).toBe(false);
  });
});

describe("notesOf", () => {
  it("treats Razorpay's empty-array notes as none", () => {
    expect(notesOf({ notes: [] })).toEqual({});
    expect(notesOf({ notes: { kind: "subscription" } })).toEqual({ kind: "subscription" });
    expect(notesOf(null)).toEqual({});
  });
});
