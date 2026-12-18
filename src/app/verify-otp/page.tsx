"use client";

import { useRouter } from "next/navigation";
import { ClipboardEvent, FormEvent, useEffect, useRef, useState } from "react";
import { authService } from "@/services";
import { saveToken } from "@/lib/api";
import { Brand, Button, Field } from "@/components/ui";

const RESEND_WAIT_SECONDS = 60;

function sanitizeOtp(raw: string): string {
  return raw.replace(/\D/g, "").slice(0, 6);
}

export default function VerifyOtpPage() {
  const router = useRouter();
  const [phone, setPhone] = useState("");
  const [otp, setOtp] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const [resending, setResending] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(RESEND_WAIT_SECONDS);

  const phoneRef = useRef("");

  useEffect(() => {
    const frame = window.requestAnimationFrame(() => {
      try {
        const storedPhone = sessionStorage.getItem("turfzy_login_phone") ?? "";
        phoneRef.current = storedPhone;
        setPhone(storedPhone);
      } catch {
        phoneRef.current = "";
        setPhone("");
      }
    });
    return () => window.cancelAnimationFrame(frame);
  }, []);

  useEffect(() => {
    if (secondsLeft === 0) return;

    const timer = window.setInterval(() => {
      setSecondsLeft((seconds) => Math.max(seconds - 1, 0));
    }, 1000);

    return () => window.clearInterval(timer);
  }, [secondsLeft]);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (busy) return;

    const cleanCode = sanitizeOtp(otp);
    if (cleanCode.length !== 6) {
      setNotice("");
      setError("Enter the complete 6-digit OTP.");
      return;
    }

    setBusy(true);
    setError("");
    setNotice("");

    let targetPhone = phoneRef.current || phone;
    if (!targetPhone) {
      try {
        targetPhone = sessionStorage.getItem("turfzy_login_phone") ?? "";
      } catch {
        targetPhone = "";
      }
    }

    try {
      const response = await authService.verifyOtp(targetPhone, cleanCode);
      saveToken(response.accessToken, response.refreshToken);
      try {
        const pendingRedirect = sessionStorage.getItem("turfzy_post_login_redirect");
        if (pendingRedirect && pendingRedirect.startsWith("/")) {
          sessionStorage.removeItem("turfzy_post_login_redirect");
          router.replace(pendingRedirect);
          return;
        }
      } catch {
        // Ignore storage errors in restricted contexts
      }
      router.replace(response.isNewUser ? "/profile/edit" : "/home");
    } catch (caughtError: unknown) {
      setError((caughtError as { message?: string })?.message ?? "OTP verification failed.");
    } finally {
      setBusy(false);
    }
  };

  const handlePaste = (event: ClipboardEvent<HTMLInputElement>) => {
    const pastedText = event.clipboardData?.getData("text") ?? "";
    const digits = sanitizeOtp(pastedText);
    if (!digits) return;

    event.preventDefault();
    setOtp(digits);
    setError("");
  };

  const resendOtp = async () => {
    if (secondsLeft > 0 || resending) return;

    let targetPhone = phoneRef.current || phone;
    if (!targetPhone) {
      try {
        targetPhone = sessionStorage.getItem("turfzy_login_phone") ?? "";
      } catch {
        targetPhone = "";
      }
    }
    if (!targetPhone) {
      setError("Mobile number is missing. Tap Change Number and try again.");
      return;
    }

    setResending(true);
    setError("");
    setNotice("");

    try {
      await authService.resendOtp(targetPhone);
      setOtp("");
      setSecondsLeft(RESEND_WAIT_SECONDS);
      setNotice("A fresh code has been sent to your mobile number.");
    } catch (caughtError: unknown) {
      setError(
        (caughtError as { message?: string })?.message ??
          "Could not resend OTP. Please try again."
      );
    } finally {
      setResending(false);
    }
  };

  const formattedTime = `0:${String(secondsLeft).padStart(2, "0")}`;

  return (
    <main className="relative grid min-h-screen place-items-center bg-canvas p-4 sm:p-6">
      <form
        onSubmit={submit}
        className="relative w-full max-w-md rounded-2xl border border-line bg-surface p-7 shadow-lg shadow-ink/5 sm:p-10"
      >
        <div className="flex justify-between items-center">
          <Brand />
          <button
            type="button"
            onClick={() => router.push("/login")}
            className="min-h-[40px] px-2 text-xs font-semibold text-ink-muted hover:text-brand-deep transition"
          >
            ← Change Number
          </button>
        </div>

        <div className="mt-8">
          <div className="inline-flex items-center gap-1.5 rounded-full bg-brand-soft px-3 py-1 text-xs font-semibold text-brand-deep">
            <span>Security Verification</span>
          </div>
          <h1 className="mt-3 text-2xl sm:text-3xl font-bold tracking-tight text-ink font-heading">
            Enter your OTP
          </h1>
          <p className="mt-2 text-sm leading-6 text-ink-muted">
            We sent a six-digit code to{" "}
            <span className="font-semibold text-ink tabular-nums font-data">
              {phone ? `+91 ${phone}` : "your mobile number"}
            </span>
            .
          </p>
        </div>

        <div className="mt-8">
          <label htmlFor="otp" className="block text-xs font-semibold uppercase tracking-wider text-ink-muted">
            6-Digit Verification Code
          </label>
          <Field
            id="otp"
            type="text"
            className="mt-2 h-14 text-center text-2xl sm:text-2xl font-bold tracking-[0.45em] sm:tracking-[0.55em] text-ink tabular-nums font-data focus:border-brand focus:ring-3 focus:ring-brand-soft"
            value={otp}
            onChange={(event) => {
              const next = sanitizeOtp(event.target.value);
              setOtp(next);
              setError("");
            }}
            onPaste={handlePaste}
            inputMode="numeric"
            autoComplete="one-time-code"
            autoFocus
            maxLength={6}
            placeholder="······"
            aria-describedby="otp-help otp-feedback"
          />
          <p id="otp-help" className="mt-2 text-xs text-ink-muted">
            Check your SMS messages for the 6-digit code.
          </p>
        </div>

        <div id="otp-feedback" aria-live="polite">
          {error && (
            <p role="alert" className="mt-3 rounded-xl border border-error/25 bg-error/10 px-3.5 py-2.5 text-xs font-semibold text-error">
              {error}
            </p>
          )}
          {notice && (
            <p className="mt-3 rounded-xl border border-brand/30 bg-brand-soft px-3.5 py-2.5 text-xs font-semibold text-brand-deep">
              {notice}
            </p>
          )}
        </div>

        <Button
          type="submit"
          className="mt-6 h-12 w-full text-xs font-semibold uppercase tracking-wider shadow-xs"
          disabled={busy || otp.length !== 6}
        >
          <span>{busy ? "Verifying…" : "Verify & Continue"}</span>
        </Button>

        <div className="mt-6 border-t border-line pt-5 text-center">
          {secondsLeft > 0 ? (
            <p className="text-xs text-ink-muted">
              Resend code available in{" "}
              <span className="font-bold tabular-nums font-data text-ink">{formattedTime}</span>
            </p>
          ) : (
            <button
              type="button"
              onClick={resendOtp}
              disabled={resending}
              className="min-h-[40px] px-3 text-xs font-bold text-brand-deep underline decoration-brand decoration-2 underline-offset-4 transition hover:text-brand-hover disabled:cursor-not-allowed disabled:opacity-50"
            >
              {resending ? "Sending a new code…" : "Resend OTP"}
            </button>
          )}
        </div>
      </form>
    </main>
  );
}
