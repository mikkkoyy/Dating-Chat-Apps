import type { ReactNode } from "react";

// THE APP'S NOTIFICATION API. Call `toast` from anywhere (components, hooks,
// mutation callbacks) to show a short notice; components/Toaster renders it.
// The Toaster is already mounted once in components/_globalContextProviders,
// so never render it again and never install another toast library.
//
//   import { toast } from "../helpers/toast";
//
