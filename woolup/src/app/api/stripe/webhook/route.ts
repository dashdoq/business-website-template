import { env } from "@/lib/env";
import { handleStripeEvent, verifyStripeEvent } from "@/server/stripe-webhook";

export async function POST(request: Request) {
  const { STRIPE_SECRET_KEY, STRIPE_WEBHOOK_SECRET } = env();
  if (!STRIPE_SECRET_KEY || !STRIPE_WEBHOOK_SECRET) return Response.json({ error: "Stripe is not configured" }, { status: 503 });

  const event = verifyStripeEvent(await request.text(), request.headers.get("stripe-signature") ?? "", STRIPE_WEBHOOK_SECRET);
  if (!event) return Response.json({ error: "Invalid signature" }, { status: 400 });
  try {
    await handleStripeEvent(event);
    return Response.json({ received: true });
  } catch (error) {
    console.error("[stripe webhook]", event.type, event.id, error);
    // A non-2xx answer makes Stripe try again later.
    return Response.json({ error: "Processing failed" }, { status: 500 });
  }
}
