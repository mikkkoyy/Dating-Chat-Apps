// Floot Payments: finds this mode's Stripe price by plan key, creating it on first use
import { stripeRequest } from "@floot/payments";

export type StripePlan = {
  key: string;
  name: string;
  amount: number;
  currency: string;
  interval?: "day" | "week" | "month" | "year";
