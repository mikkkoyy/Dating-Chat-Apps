import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowLeft, Save, ShieldCheck, LogOut, Camera, ExternalLink } from "lucide-react";
import superjson from "superjson";
import { useAuth } from "../helpers/useAuth";
import { postMemberProfile } from "../endpoints/member/profile_POST.schema";
import { getAgeVerificationStatus, type OutputType as AgeStatus } from "../endpoints/member/age-verification_GET.schema";
import { startAgeVerification } from "../endpoints/member/age-verification_POST.schema";
import { enablePush, disablePush, isPushEnabled, onPushEnabledChange } from "../helpers/pushClient";
