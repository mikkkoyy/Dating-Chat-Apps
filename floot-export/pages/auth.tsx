import { FormEvent, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowLeft, Heart, ShieldCheck } from "lucide-react";
import { postRegister } from "../endpoints/auth/register_with_password_POST.schema";
import { postLogin } from "../endpoints/auth/login_with_password_POST.schema";
import { PasswordResetForm } from "../components/PasswordResetForm";
import { useAuth } from "../helpers/useAuth";
import styles from "./auth.module.css";

