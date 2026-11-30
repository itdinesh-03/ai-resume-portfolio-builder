import type Stripe from "stripe";
import { db } from "@/lib/db";
import { getStripeClient } from "@/lib/stripe";

async function saveSubscription(
  userId: string,
  subscription: Stripe.Subscription,
  eventCreated: number,
) {
  const customerId =
    typeof subscription.customer === "string"
      ? subscription.customer
      : subscription.customer.id;
  const currentPeriodEnd = subscription.items.data[0]?.current_period_end ?? null;

  await db.query(
    `insert into user_subscriptions
       (user_id, stripe_customer_id, stripe_subscription_id, status, current_period_end, last_event_created, updated_at)
     values ($1, $2, $3, $4, case when $5::bigint is null then null else to_timestamp($5) end, $6, now())
     on conflict (user_id) do update set
       stripe_customer_id = excluded.stripe_customer_id,
       stripe_subscription_id = excluded.stripe_subscription_id,
       status = excluded.status,
       current_period_end = excluded.current_period_end,
       last_event_created = excluded.last_event_created,
       updated_at = now()
     where user_subscriptions.last_event_created <= excluded.last_event_created`,
    [
      userId,
      customerId,
      subscription.id,
      subscription.status,
      currentPeriodEnd,
      eventCreated,
    ],
  );
}

async function getUserId(customerId: string, metadataUserId?: string | null) {
  if (metadataUserId) return metadataUserId;
  const result = await db.query<{ userId: string }>(
    `select user_id as "userId" from user_subscriptions where stripe_customer_id = $1`,
    [customerId],
  );
  return result.rows[0]?.userId ?? null;
}

export async function POST(request: Request) {
  const signature = request.headers.get("stripe-signature");
  const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET?.trim();
  if (!signature || !webhookSecret) {
    return Response.json({ error: "Stripe webhook is not configured." }, { status: 400 });
  }

  let event: Stripe.Event;
  try {
    const payload = await request.text();
    event = getStripeClient().webhooks.constructEvent(payload, signature, webhookSecret);
  } catch (error) {
    console.error("Could not verify Stripe webhook:", error);
    return Response.json({ error: "Invalid Stripe webhook signature." }, { status: 400 });
  }

  try {
    if (event.type === "checkout.session.completed") {
      const checkout = event.data.object as Stripe.Checkout.Session;
      if (checkout.mode === "subscription" && typeof checkout.subscription === "string") {
        const stripe = getStripeClient();
        const subscription = await stripe.subscriptions.retrieve(checkout.subscription);
        const userId =
          checkout.client_reference_id ??
          checkout.metadata?.userId ??
          subscription.metadata.userId;
        if (userId) await saveSubscription(userId, subscription, event.created);
      }
    } else if (
      event.type === "customer.subscription.created" ||
      event.type === "customer.subscription.updated" ||
      event.type === "customer.subscription.deleted"
    ) {
      const subscription = event.data.object as Stripe.Subscription;
      const customerId =
        typeof subscription.customer === "string"
          ? subscription.customer
          : subscription.customer.id;
      const userId = await getUserId(customerId, subscription.metadata.userId);
      if (userId) await saveSubscription(userId, subscription, event.created);
    }

    return Response.json({ received: true });
  } catch (error) {
    console.error("Could not process Stripe webhook:", error);
    return Response.json({ error: "Could not process Stripe webhook." }, { status: 500 });
  }
}
