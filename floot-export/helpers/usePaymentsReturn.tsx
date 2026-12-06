// Floot Payments: listener for every Stripe return (checkout, payment, setup, canceled)
import { useEffect, useRef } from "react";

type PaymentsReturnMessage = {
  type: "PAYMENTS_RETURN";
  paymentIntentId: string | null;
  setupIntentId: string | null;
  checkoutSessionId: string | null;
  redirectStatus: string | null;
