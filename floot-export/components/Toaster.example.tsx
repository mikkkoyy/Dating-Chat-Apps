import { Example } from "@floot/examples";
import { Archive, Link2 } from "lucide-react";
import { ToasterView } from "./Toaster";
import { Button } from "./Button";
import { toast, type ToastItem } from "../helpers/toast";
import styles from "./Toaster.example.module.css";

let version = 0;
const notice = (item: Omit<ToastItem, "version" | "duration"> & { duration?: number }): ToastItem => ({
