// Floot Payments: creates a Stripe Checkout page that returns through /_api/payments/return
import { getPaymentsReturnUrl, stripeRequest } from "@floot/payments";

export async function createStripeCheckoutSession(
  request: Request,
  params: Record<string, unknown>,
): Promise<{ id: string; url: string }> {
  const returnUrl = getPaymentsReturnUrl(request);
  return stripeRequest<{ id: string; url: string }>({
