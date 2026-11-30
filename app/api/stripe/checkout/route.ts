import { getCurrentSession } from "@/lib/auth";
import { getUserSubscription, hasProAccess } from "@/lib/billing";
import { getAppUrl, getStripeClient } from "@/lib/stripe";

export async function POST() {
  const session = await getCurrentSession();
  if (!session) {
    return Response.json({ error: "Sign in to upgrade to Pro." }, { status: 401 });
  }

  const priceId = process.env.STRIPE_PRO_PRICE_ID?.trim();
  if (!priceId) {
    console.error("STRIPE_PRO_PRICE_ID is not configured.");
    return Response.json({ error: "Pro checkout is not configured yet." }, { status: 503 });
  }

  try {
    const subscription = await getUserSubscription(session.user.id);
    if (hasProAccess(subscription)) {
      return Response.json({ error: "Your account already has Pro. Manage billing instead." }, { status: 409 });
    }

    const stripe = getStripeClient();
    const checkout = await stripe.checkout.sessions.create({
      mode: "subscription",
      line_items: [{ price: priceId, quantity: 1 }],
      customer_email: session.user.email,
      client_reference_id: session.user.id,
      metadata: { userId: session.user.id },
      subscription_data: { metadata: { userId: session.user.id } },
      success_url: `${getAppUrl()}/app?billing=success`,
      cancel_url: `${getAppUrl()}/pricing?billing=cancelled`,
    });

    if (!checkout.url) {
      throw new Error("Stripe did not return a checkout URL.");
    }

    return Response.json({ url: checkout.url });
  } catch (error) {
    console.error("Could not create Stripe checkout session:", error);
    return Response.json({ error: "Could not start checkout. Please try again." }, { status: 503 });
  }
}
