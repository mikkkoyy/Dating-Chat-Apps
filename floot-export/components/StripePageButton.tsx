// Floot Payments: opens a Stripe page (Checkout, portal, payment link) in a popup or the in-app browser
import { useState, type ReactNode } from "react";
import { Capacitor } from "@capacitor/core";
import { Button } from "./Button";

type Props = {
  getUrl: () => Promise<string>;
  children: ReactNode;
  onError?: (message: string) => void;
