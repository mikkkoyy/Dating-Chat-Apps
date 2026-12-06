// Floot Payments: in-app card form (pay or save card)
import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Capacitor } from "@capacitor/core";
import { loadStripe } from "@stripe/stripe-js";
import { Elements, PaymentElement, useElements, useStripe } from "@stripe/react-stripe-js";
import { Button } from "./Button";
import { usePaymentsReturn } from "../helpers/usePaymentsReturn";
import { getPaymentsStripeConfig } from "../endpoints/payments/stripe_config_GET.schema";
