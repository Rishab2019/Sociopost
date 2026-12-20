import { prisma } from "../../lib/prisma";
import { logger } from "../../lib/logger";
import { isAdminWorkspace } from "../../lib/freePlan";
import { AppError } from "../../middleware/error";
import * as rzp from "../../lib/razorpay";
import { fulfilOnce, grantFromNotes, type GrantResult } from "./fulfil";

// Razorpay checkout for buyers in India. A Razorpay payment pays for one month
// or one year (or one lifetime deal / add-on); it never charges again by itself.
// Near the end of the paid time the app and an email remind the buyer, who pays
// again for the next period. Paying early adds the time to the current end.

/** Refuses a plan purchase that would clash with what the workspace already has. */
export async function assertCanBuyPlan(workspaceId: string, planKey: string, interval: string): Promise<{ amountUsd: number; name: string }> {
  if (await isAdminWorkspace(workspaceId)) throw new AppError(409, "You're an admin, so everything is already free and unlimited.");
  const ws = await prisma.workspace.findUnique({ where: { id: workspaceId }, select: { ltdTierId: true } });
  if (ws?.ltdTierId) throw new AppError(409, "This workspace has a lifetime deal. Contact us if you'd like to change it.");
  const plan = await prisma.plan.findUnique({ where: { key: planKey } });
  // The hidden $1 test plan can be bought from its link.
  if (!plan || (!plan.active && plan.key !== "test_dollar")) throw new AppError(404, "Unknown plan");
  const amountUsd = interval === "annual" ? plan.annualPrice : plan.monthlyPrice;
  if (!(amountUsd > 0)) throw new AppError(422, "This plan can't be bought online. Contact us instead.");
  // The same plan already renews through PayPal: paying here too would charge twice.
  const renewing = await prisma.subscription.findFirst({ where: { workspaceId, planKey, status: "active" } });
  if (renewing) throw new AppError(409, "This plan already renews automatically through PayPal. You'll find it under Settings → Plan & billing.");
  return { amountUsd, name: `${plan.name} (${interval === "annual" ? "1 year" : "1 month"})` };
}

/**
 * Grants a payment Razorpay has confirmed. Keyed on the order id, so the
 * checkout callback and both webhook events grant it once.
 */
export async function fulfilRazorpay(c: rzp.ConfirmedPayment): Promise<{ state: "done" | "duplicate" | "failed"; result?: GrantResult }> {
  const notes = c.notes;
  const out = await fulfilOnce("razorpay", `paid:${c.orderId}`, () => grantFromNotes(notes, c.payment.amount, c.payment.id, "razorpay", c.payment.currency));
  if (out.state === "done" && notes.kind === "subscription" && notes.workspaceId) {
    // A plan paid here replaces any PayPal renewal (another plan, or one whose
    // card failed), so PayPal doesn't charge for it as well.
    const { stopRenewals } = await import("./subscriptions");
    await stopRenewals(notes.workspaceId, "Paid with Razorpay instead").catch((e: any) => logger.error({ err: e?.message, order: c.orderId }, "could not stop PayPal renewals after a Razorpay payment"));
  }
  return out;
}

/** Reads a webhook's order/payment and returns the confirmed payment, or null to ignore it. */
export async function confirmedFromWebhook(event: any): Promise<rzp.ConfirmedPayment | null> {
  const order = event?.payload?.order?.entity;
  const payment = event?.payload?.payment?.entity;
  const orderId = order?.id || payment?.order_id;
  if (!orderId || !payment?.id) return null;
  if (payment.status !== "captured") return null;
  let notes = rzp.notesOf(order);
  if (!notes.kind) {
    // payment.captured carries no order: read the order's notes from Razorpay.
    const o = await rzp.getOrder(orderId);
    if (!o) throw new Error("could not read Razorpay order");
    notes = rzp.notesOf(o);
  }
  return { orderId, payment, notes };
}
