import Stripe from "stripe";
import type { PaymentProvider } from "@/generated/prisma/client";
import { env, isProduction } from "@/lib/env";
import { UserError } from "@/lib/errors";

/**
 * Money movement, and nothing else. Buyers pay the platform once ("separate charges and
 * transfers"), which is what makes a cart with several makers possible. Each maker's share
 * is transferred to their Stripe account when their part of the order is complete.
 */
let client: Stripe | undefined;

export function stripe(): Stripe {
  const key = env().STRIPE_SECRET_KEY;
  if (!key) throw new Error("STRIPE_SECRET_KEY is not set");
  return (client ??= new Stripe(key, { appInfo: { name: "woolup" }, maxNetworkRetries: 2 }));
}

export function paymentProvider(): PaymentProvider {
  if (env().STRIPE_SECRET_KEY) return "STRIPE";
  if (!isProduction() || env().ALLOW_SIMULATED_PAYMENTS) return "SIMULATED";
  throw new UserError("Payments aren't available at the moment. Your cart is saved, so try again later.");
}

export type PaymentLine = { name: string; unitCents: number; quantity: number };

export async function createCheckoutSession(input: { orderId: string; orderNumber: string; email: string; lines: PaymentLine[]; expiresAt: Date; locale: string }): Promise<{ id: string; url: string }> {
  const base = env().APP_URL;
  const session = await stripe().checkout.sessions.create(
    {
      mode: "payment",
      customer_email: input.email,
      client_reference_id: input.orderId,
      metadata: { orderId: input.orderId },
      line_items: input.lines
        .filter((l) => l.unitCents > 0)
        .map((l) => ({ quantity: l.quantity, price_data: { currency: "eur", unit_amount: l.unitCents, product_data: { name: l.name } } })),
      payment_intent_data: { transfer_group: input.orderId, description: `woolup ${input.orderNumber}`, metadata: { orderId: input.orderId } },
      expires_at: Math.floor(input.expiresAt.getTime() / 1000),
      locale: input.locale as Stripe.Checkout.SessionCreateParams.Locale,
      success_url: `${base}/checkout/success?order=${input.orderNumber}`,
      cancel_url: `${base}/checkout/cancelled?order=${input.orderNumber}`,
    },
    { idempotencyKey: `checkout-${input.orderId}` },
  );
  if (!session.url) throw new Error("Stripe returned a session without a URL");
  return { id: session.id, url: session.url };
}

/**
 * Closes an unpaid session so it can't be paid after we release the stock.
 * Returns false when it's too late because the buyer already paid.
 */
export async function closeCheckoutSession(sessionId: string): Promise<boolean> {
  const session = await stripe().checkout.sessions.retrieve(sessionId);
  if (session.status === "complete") return false;
  if (session.status === "expired") return true;
  try {
    await stripe().checkout.sessions.expire(sessionId);
    return true;
  } catch {
    return (await stripe().checkout.sessions.retrieve(sessionId)).status === "expired";
  }
}

export async function refundPayment(input: { paymentIntentId: string; amountCents?: number; key: string }): Promise<string> {
  const refund = await stripe().refunds.create({ payment_intent: input.paymentIntentId, amount: input.amountCents }, { idempotencyKey: `refund-${input.key}` });
  return refund.id;
}

export async function transferToSeller(input: { accountId: string; amountCents: number; orderId: string; chargeId: string | null; key: string }): Promise<string> {
  const transfer = await stripe().transfers.create(
    {
      amount: input.amountCents,
      currency: "eur",
      destination: input.accountId,
      transfer_group: input.orderId,
      // Ties the transfer to this buyer's payment, so it waits for those funds to settle.
      source_transaction: input.chargeId ?? undefined,
    },
    { idempotencyKey: `payout-${input.key}` },
  );
  return transfer.id;
}

export async function reverseTransfer(input: { transferId: string; amountCents: number; key: string }): Promise<string> {
  const reversal = await stripe().transfers.createReversal(input.transferId, { amount: input.amountCents }, { idempotencyKey: `reversal-${input.key}` });
  return reversal.id;
}

export async function createConnectedAccount(input: { email: string; country: string; trader: boolean; sellerId: string }): Promise<string> {
  const account = await stripe().accounts.create(
    {
      type: "express",
      email: input.email,
      country: input.country,
      business_type: input.trader ? undefined : "individual",
      capabilities: { transfers: { requested: true } },
      metadata: { sellerId: input.sellerId },
    },
    { idempotencyKey: `account-${input.sellerId}` },
  );
  return account.id;
}

export async function createOnboardingLink(accountId: string): Promise<string> {
  const base = env().APP_URL;
  const link = await stripe().accountLinks.create({
    account: accountId,
    type: "account_onboarding",
    refresh_url: `${base}/dashboard/earnings?onboarding=retry`,
    return_url: `${base}/dashboard/earnings?onboarding=done`,
    // Also collects the identity details needed later, in one go.
    collection_options: { fields: "eventually_due" },
  });
  return link.url;
}

export const createDashboardLink = async (accountId: string) => (await stripe().accounts.createLoginLink(accountId)).url;

export async function readAccount(accountId: string) {
  const account = await stripe().accounts.retrieve(accountId);
  return accountStatus(account);
}

export const accountStatus = (account: Stripe.Account) => ({
  detailsSubmitted: account.details_submitted,
  payoutsEnabled: account.payouts_enabled && account.capabilities?.transfers === "active",
});
