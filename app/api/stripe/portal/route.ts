import { getCurrentSession } from "@/lib/auth";
import { getUserSubscription } from "@/lib/billing";
import { getAppUrl, getStripeClient } from "@/lib/stripe";

export async function POST() {
  const session = await getCurrentSession();
  if (!session) {
    return Response.json({ error: "Sign in to manage billing." }, { status: 401 });
  }

  try {
    const subscription = await getUserSubscription(session.user.id);
    if (!subscription) {
      return Response.json({ error: "No billing account was found." }, { status: 404 });
    }

    const portal = await getStripeClient().billingPortal.sessions.create({
      customer: subscription.stripeCustomerId,
      return_url: `${getAppUrl()}/pricing`,
    });
    return Response.json({ url: portal.url });
  } catch (error) {
    console.error("Could not create Stripe billing portal session:", error);
    return Response.json({ error: "Could not open billing settings. Please try again." }, { status: 503 });
  }
}
