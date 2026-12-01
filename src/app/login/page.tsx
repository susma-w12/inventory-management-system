"use client";

import React, { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  AlertCircle,
  CheckCircle2,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  Mail,
  Send,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

function getErrorBanner(errorCode: string | null) {
  switch (errorCode) {
    case "email_unverified":
      return "Please verify your email address before signing in.";
    case "account_disabled":
      return "Your account is currently disabled or suspended. Contact your administrator.";
    case "missing_auth_code":
      return "Authentication callback did not include an authorization code.";
    case "session_failed":
      return "We could not complete your sign-in session. Please try again.";
    case "invalid_confirmation_link":
      return "The verification link is invalid or has expired.";
    default:
      return null;
  }
}

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const nextParam = searchParams.get("next");
  const errorParam = searchParams.get("error");
  const verifiedParam = searchParams.get("verified");
  const resetParam = searchParams.get("reset");

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [resending, setResending] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(
    getErrorBanner(errorParam),
  );
  const [infoMessage, setInfoMessage] = useState<string | null>(
    verifiedParam === "1"
      ? "Email verified successfully. Sign in to continue."
      : resetParam === "success"
        ? "Password updated successfully. Sign in with your new password."
        : null,
  );
  const [showResend, setShowResend] = useState(
    errorParam === "email_unverified",
  );

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setInfoMessage(null);
    setShowResend(false);
    setLoading(true);

    try {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: email.trim(),
          password,
          next: nextParam,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        setErrorMessage(data.error || "Sign in failed.");
        if (data.code === "EMAIL_UNVERIFIED") {
          setShowResend(true);
        }
        return;
      }

      router.push(data.redirectTo || "/company-admin");
      router.refresh();
    } catch {
      setErrorMessage("Network error while signing in. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const handleResendVerification = async () => {
    if (!email.trim()) {
      setErrorMessage("Enter your email address first to resend verification.");
      return;
    }

    setResending(true);
    setErrorMessage(null);

    try {
      const response = await fetch("/api/auth/resend-verification", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim() }),
      });

      const data = await response.json();
      if (!response.ok) {
        setErrorMessage(
          data.error || "Failed to resend verification email.",
        );
        return;
      }

      setInfoMessage(
        data.message ||
          "Verification email sent. Check your inbox and spam folder.",
      );
      setShowResend(false);
    } catch {
      setErrorMessage("Could not resend verification email right now.");
    } finally {
      setResending(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F0F1F9] text-[#162B4C] flex items-center justify-center p-4">
      <div className="w-full max-w-[400px] bg-[#FCFBFD] border border-[#E2E5EF] rounded-xl shadow-sm p-6 sm:p-8">
        <div className="mb-6 text-center">
          <h1 className="text-2xl font-bold tracking-tight text-[#162B4C]">
            NEXORA
          </h1>
          <p className="text-sm text-[#64748B] mt-1">
            Sign in to your account
          </p>
        </div>

        <div className="space-y-4">
          {infoMessage && (
            <div className="rounded-lg border border-[#45C70A]/30 bg-[#EAF8E5] px-3.5 py-2.5 text-xs text-[#162B4C] flex items-start gap-2.5">
              <CheckCircle2 className="w-4 h-4 text-[#45C70A] shrink-0 mt-0.5" />
              <span>{infoMessage}</span>
            </div>
          )}

          {errorMessage && (
            <div className="rounded-lg border border-[#F42902]/30 bg-[#FEECE8] px-3.5 py-2.5 text-xs text-[#991B1B] space-y-2">
              <div className="flex items-start gap-2.5">
                <AlertCircle className="w-4 h-4 text-[#F42902] shrink-0 mt-0.5" />
                <span>{errorMessage}</span>
              </div>
              {showResend && (
                <button
                  type="button"
                  onClick={handleResendVerification}
                  disabled={resending}
                  className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#162B4C] hover:underline disabled:opacity-60"
                >
                  {resending ? (
                    <Loader2 className="w-3 h-3 animate-spin" />
                  ) : (
                    <Send className="w-3 h-3" />
                  )}
                  Resend verification email
                </button>
              )}
            </div>
          )}

          <form onSubmit={handleLogin} className="space-y-4">
            <div className="space-y-1.5">
              <label
                htmlFor="login-email"
                className="text-xs font-semibold text-[#162B4C] block"
              >
                Email
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2" />
                <Input
                  id="login-email"
                  type="email"
                  required
                  autoComplete="email"
                  placeholder="you@company.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="pl-9 h-10 bg-white border-[#D6DCEB] focus-visible:ring-[#22A2EA]"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label
                  htmlFor="login-password"
                  className="text-xs font-semibold text-[#162B4C]"
                >
                  Password
                </label>
                <Link
                  href="/forgot-password"
                  className="text-xs font-medium text-[#22A2EA] hover:underline"
                >
                  Forgot password?
                </Link>
              </div>
              <div className="relative">
                <Lock className="w-4 h-4 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2" />
                <Input
                  id="login-password"
                  type={showPassword ? "text" : "password"}
                  required
                  autoComplete="current-password"
                  placeholder="Enter your password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="pl-9 pr-10 h-10 bg-white border-[#D6DCEB] focus-visible:ring-[#22A2EA]"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-[#64748B] hover:text-[#162B4C]"
                  aria-label={showPassword ? "Hide password" : "Show password"}
                >
                  {showPassword ? (
                    <EyeOff className="w-4 h-4" />
                  ) : (
                    <Eye className="w-4 h-4" />
                  )}
                </button>
              </div>
            </div>

            <Button
              type="submit"
              disabled={loading}
              className="w-full h-10 bg-[#162B4C] hover:bg-[#1e3a66] text-white font-semibold"
            >
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin mr-2" />
                  Signing In...
                </>
              ) : (
                "Sign In"
              )}
            </Button>
          </form>

          <p className="text-xs text-center text-[#64748B] pt-2">
            Don&apos;t have an account?{" "}
            <Link
              href="/register"
              className="font-semibold text-[#22A2EA] hover:underline"
            >
              Register here
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#F0F1F9] flex items-center justify-center p-4">
          <Loader2 className="w-6 h-6 animate-spin text-[#162B4C]" />
        </div>
      }
    >
      <LoginForm />
    </Suspense>
  );
}
