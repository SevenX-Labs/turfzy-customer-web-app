"use client";

import { useRouter } from "next/navigation";
import { FormEvent, useEffect, useState } from "react";
import { authService } from "@/services";
import { saveToken } from "@/lib/api";
import { Brand, Button, Field } from "@/components/ui";

const RESEND_WAIT_SECONDS = 60;

export default function VerifyOtpPage() {
  const router = useRouter();
  const [phone, setPhone] = useState("");
  const [otp, setOtp] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const [resending, setResending] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(RESEND_WAIT_SECONDS);

  useEffect(() => {
    const frame = window.requestAnimationFrame(() => setPhone(sessionStorage.getItem("turfzy_login_phone") ?? ""));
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
    if (otp.length !== 6) {
      setNotice("");
      setError("Enter the complete 6-digit OTP.");
      return;
    }

    setBusy(true);
    setError("");
    setNotice("");

    try {
      const response = await authService.verifyOtp(phone, otp);
      saveToken(response.accessToken);
      router.replace(response.isNewUser ? "/profile/edit" : "/home");
    } catch (caughtError: unknown) {
      setError((caughtError as { message?: string }).message ?? "OTP verification failed.");
    } finally {
      setBusy(false);
    }
  };

  const resendOtp = async () => {
    if (secondsLeft > 0 || resending) return;

    setResending(true);
    setError("");
    setNotice("");

    try {
      await authService.resendOtp(phone);
      setOtp("");
      setSecondsLeft(RESEND_WAIT_SECONDS);
      setNotice("A fresh code has been sent to your mobile number.");
    } catch {
      setError("Could not resend OTP. Please try again.");
    } finally {
      setResending(false);
    }
  };

  const formattedTime = `0:${String(secondsLeft).padStart(2, "0")}`;

  return (
    <main className="relative grid min-h-screen place-items-center bg-[#F7F8F6] p-4 sm:p-6">
      <form
        onSubmit={submit}
        className="relative w-full max-w-md rounded-2xl border border-[#E5E7E3] bg-white p-7 shadow-lg shadow-zinc-950/5 sm:p-10"
      >
        <div className="flex justify-between items-center">
          <Brand />
          <button
            type="button"
            onClick={() => router.push("/login")}
            className="text-xs font-semibold text-[#525252] hover:text-[#174E36] transition"
          >
            ← Change Number
          </button>
        </div>

        <div className="mt-8">
          <div className="inline-flex items-center gap-1.5 rounded-full bg-[#EAF7E3] px-3 py-1 text-xs font-semibold text-[#174E36]">
            <span>Security Verification</span>
          </div>
          <h1 className="mt-3 text-2xl sm:text-3xl font-bold tracking-tight text-[#1C1C1C] font-heading">
            Enter your OTP
          </h1>
          <p className="mt-2 text-sm leading-6 text-[#525252]">
            We sent a six-digit code to{" "}
            <span className="font-semibold text-[#1C1C1C]">
              {phone ? `+91 ${phone}` : "your mobile number"}
            </span>
            .
          </p>
        </div>

        <div className="mt-8">
          <label htmlFor="otp" className="block text-xs font-semibold uppercase tracking-wider text-[#525252]">
            6-Digit Verification Code
          </label>
          <Field
            id="otp"
            className="mt-2 h-14 text-center text-2xl font-bold tracking-[0.45em] sm:tracking-[0.55em] text-[#1C1C1C] focus:border-[#174E36] focus:ring-2 focus:ring-[#174E36]/20"
            value={otp}
            onChange={(event) => {
              setOtp(event.target.value.replace(/\D/g, "").slice(0, 6));
              setError("");
            }}
            inputMode="numeric"
            autoComplete="one-time-code"
            autoFocus
            maxLength={6}
            placeholder="······"
            aria-describedby="otp-help otp-feedback"
          />
          <p id="otp-help" className="mt-2 text-xs text-[#525252]">
            Check your SMS messages for the 6-digit code.
          </p>
        </div>

        <div id="otp-feedback" aria-live="polite">
          {error && (
            <p role="alert" className="mt-3 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-semibold text-red-700">
              {error}
            </p>
          )}
          {notice && (
            <p className="mt-3 rounded-xl border border-[#43B512]/30 bg-[#EAF7E3] px-3.5 py-2.5 text-xs font-semibold text-[#174E36]">
              {notice}
            </p>
          )}
        </div>

        <Button
          className="mt-6 w-full py-3.5 text-xs font-semibold uppercase tracking-wider bg-[#174E36] hover:bg-[#123e2b] text-white shadow-xs"
          disabled={busy || otp.length !== 6}
        >
          {busy ? "Verifying…" : "Verify & Continue"}
        </Button>

        <div className="mt-6 border-t border-[#E5E7E3] pt-5 text-center">
          {secondsLeft > 0 ? (
            <p className="text-xs text-[#525252]">
              Resend code available in{" "}
              <span className="font-bold tabular-nums text-[#1C1C1C]">{formattedTime}</span>
            </p>
          ) : (
            <button
              type="button"
              onClick={resendOtp}
              disabled={resending}
              className="text-xs font-bold text-[#174E36] underline decoration-[#43B512] decoration-2 underline-offset-4 transition hover:text-[#123e2b] disabled:cursor-not-allowed disabled:opacity-50"
            >
              {resending ? "Sending a new code…" : "Resend OTP"}
            </button>
          )}
        </div>
      </form>
    </main>
  );
}

