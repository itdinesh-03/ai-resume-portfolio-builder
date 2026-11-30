import "server-only";

import { db } from "@/lib/db";

export type UserSubscription = {
  stripeCustomerId: string;
  status: string;
  currentPeriodEnd: Date | null;
};

export async function getUserSubscription(userId: string): Promise<UserSubscription | null> {
  const result = await db.query<UserSubscription>(
    `select
       stripe_customer_id as "stripeCustomerId",
       status,
       current_period_end as "currentPeriodEnd"
     from user_subscriptions
     where user_id = $1`,
    [userId],
  );
  return result.rows[0] ?? null;
}

export function hasProAccess(subscription: UserSubscription | null) {
  return subscription?.status === "active" || subscription?.status === "trialing";
}
