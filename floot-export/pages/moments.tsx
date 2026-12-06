import { FormEvent, useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowLeft, Camera, Clock3, Send, Sparkles, ShieldCheck } from "lucide-react";
import superjson from "superjson";
import { useAuth } from "../helpers/useAuth";
import { createMomentUpload } from "../endpoints/moments/upload_POST.schema";
import { finalizeMoment } from "../endpoints/moments/finalize_POST.schema";
import styles from "./moments.module.css";

