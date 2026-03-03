import Stripe from "stripe";
import { getEnv } from "@/server/config/env";
import { prisma } from "@/server/db/client";
import type { SubscriptionStatus } from "@prisma/client";

function getStripe(): Stripe {
  const env = getEnv();
  if (!env.STRIPE_SECRET_KEY) {
    throw new Error("STRIPE_SECRET_KEY is not configured");
  }
  return new Stripe(env.STRIPE_SECRET_KEY, {
    apiVersion: "2023-10-16"
  });
}

export const BillingService = {
  async ensureCustomer(companyId: string, companyName: string): Promise<string> {
    const existing = await prisma.subscription.findFirst({
      where: { companyId }
    });
    if (existing) return existing.stripeCustomerId;

    const stripe = getStripe();
    const customer = await stripe.customers.create({
      name: companyName,
      metadata: { companyId }
    });

    await prisma.subscription.create({
      data: {
        companyId,
        stripeCustomerId: customer.id,
        stripeSubscriptionId: "placeholder",
        plan: "starter",
        status: "INCOMPLETE"
      }
    });

    return customer.id;
  },

  async updateFromWebhook(event: Stripe.Event): Promise<void> {
    if (!event.type.startsWith("customer.subscription.")) return;

    const object = event.data.object as Stripe.Subscription;
    const customerId = object.customer as string;
    const status = object.status.toUpperCase().replace("-", "_") as SubscriptionStatus;

    const sub = await prisma.subscription.findFirst({
      where: { stripeCustomerId: customerId }
    });
    if (!sub) return;

    await prisma.subscription.update({
      where: { id: sub.id },
      data: {
        stripeSubscriptionId: object.id,
        status,
        currentPeriodEnd: object.current_period_end
          ? new Date(object.current_period_end * 1000)
          : null,
        cancelAtPeriodEnd: Boolean(object.cancel_at_period_end),
        trialEndsAt: object.trial_end ? new Date(object.trial_end * 1000) : null
      }
    });
  },

  async assertActiveSubscription(companyId: string): Promise<boolean> {
    const sub = await prisma.subscription.findFirst({
      where: { companyId }
    });
    if (!sub) return false;
    return sub.status === "ACTIVE" || sub.status === "TRIALING";
  }
};

