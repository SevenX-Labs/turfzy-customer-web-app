"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { FormEvent, Suspense, useEffect, useRef, useState } from "react";
import { authService } from "@/services";
import { Brand, Button } from "@/components/ui";

function formatIndianPhone(digits: string): string {
  if (digits.length <= 5) return digits;
  return `${digits.slice(0, 5)} ${digits.slice(5)}`;
}

function LoginForm() {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const searchParams = useSearchParams();
  const [phone, setPhone] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const redirect = searchParams.get("redirect");
    if (redirect && redirect.startsWith("/")) {
      try {
        sessionStorage.setItem("turfzy_post_login_redirect", redirect);
      } catch {
        // Ignore storage errors in restricted contexts
      }
    }
  }, [searchParams]);

  const handlePhoneChange = (raw: string) => {
    let clean = raw.replace(/\D/g, "");

    // Handle pasted numbers with +91 or leading 0
    if (clean.length > 10 && clean.startsWith("91")) {
      clean = clean.slice(2);
    } else if (clean.length > 10 && clean.startsWith("0")) {
      clean = clean.slice(1);
    }

    clean = clean.slice(0, 10);
    setPhone(clean);
    if (error) setError("");
  };

  const isValidPhone = /^[6-9]\d{9}$/.test(phone);

  const submit = async (e: FormEvent) => {
    e.preventDefault();

    if (!isValidPhone) {
      setError("Enter a valid 10-digit Indian mobile number.");
      inputRef.current?.focus();
      return;
    }

    setBusy(true);
    setError("");
    try {
      await authService.login(phone);
      try {
        sessionStorage.setItem("turfzy_login_phone", phone);
      } catch {
        // Ignore storage errors on restricted browsers
      }
      router.push("/verify-otp");
    } catch (err: unknown) {
      setError(
        (err as { message?: string })?.message ??
          "Something went wrong. Please try again."
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <main className="grid min-h-dvh bg-canvas text-ink lg:grid-cols-12">
      {/* Left Brand Panel — Desktop & Large Tablets */}
      <section className="relative hidden flex-col justify-between overflow-hidden bg-[#141715] p-10 text-white lg:col-span-6 lg:flex xl:col-span-7 xl:p-16">
        {/* Subtle architectural pitch-line overlay */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-[0.07]"
        >
          <div className="absolute -right-24 top-1/2 h-[520px] w-[520px] -translate-y-1/2 rounded-full border-2 border-white" />
          <div className="absolute right-0 top-0 h-full w-px bg-white/60" />
          <div className="absolute bottom-12 left-12 right-12 top-12 rounded-3xl border border-white" />
        </div>

        {/* Top Logo wrapped intentionally so light logo assets sit cleanly */}
        <div className="relative z-10 flex items-center justify-between">
          <div className="inline-flex items-center rounded-xl border border-line bg-surface px-3.5 py-2 shadow-xs">
            <Brand />
          </div>
          <span className="text-xs font-medium tracking-wide text-[#EAF6E4]/80">
            Football • Box Cricket • Pickleball
          </span>
        </div>

        {/* Center Editorial Copy */}
        <div className="relative z-10 my-auto max-w-xl py-12">
          <h1 className="font-heading text-4xl font-bold leading-[1.08] tracking-tight text-white xl:text-[3.4rem]">
            Find a pitch. <br />
            Lock your slot. <br />
            <span className="text-brand">Show up and play.</span>
          </h1>
          <p className="mt-5 max-w-md text-base leading-relaxed text-white/75">
            Check live hourly slots across verified local turfs, split fees
            with your squad, and walk straight onto the field.
          </p>

          {/* Grounded social proof / practical highlights */}
          <ul className="mt-10 space-y-3.5 border-t border-white/15 pt-8 text-sm text-white/90">
            <li className="flex items-center gap-3">
              <span className="h-1.5 w-1.5 rounded-full bg-brand" />
              Real-time turf calendar with zero double bookings
            </li>
            <li className="flex items-center gap-3">
              <span className="h-1.5 w-1.5 rounded-full bg-brand" />
              Instant QR entry pass on your phone
            </li>
            <li className="flex items-center gap-3">
              <span className="h-1.5 w-1.5 rounded-full bg-brand" />
              Easy rescheduling up to 4 hours before kickoff
            </li>
          </ul>
        </div>

        {/* Footer */}
        <div className="relative z-10 flex items-center justify-between border-t border-white/10 pt-6 text-xs text-white/60">
          <p>© {new Date().getFullYear()} Turfzy Sports</p>
          <p>Built for players &amp; turf owners</p>
        </div>
      </section>

      {/* Right Form Panel — Fullscreen on Mobile, Centered Card on Desktop */}
      <section className="flex min-h-dvh flex-col justify-between px-5 py-8 sm:px-8 lg:col-span-6 lg:min-h-0 lg:justify-center xl:col-span-5">
        {/* Mobile Header (visible below lg) */}
        <header className="flex items-center justify-between lg:hidden">
          <Brand />
          <span className="rounded-full bg-brand-soft px-2.5 py-1 text-[11px] font-semibold text-brand-deep">
            Player Login
          </span>
        </header>

        {/* Form Container */}
        <div className="mx-auto my-auto w-full max-w-[400px] py-8 lg:py-0">
          <div className="rounded-2xl border border-line bg-surface p-6 shadow-xs sm:p-9">
            <h2 className="font-heading text-2xl font-bold tracking-tight text-ink sm:text-[28px]">
              Sign in to Turfzy
            </h2>
            <p className="mt-1.5 text-sm leading-relaxed text-ink-muted">
              We’ll send a 6-digit verification code to your number.
            </p>

            <form onSubmit={submit} noValidate className="mt-7">
              <div>
                <div className="flex items-center justify-between">
                  <label
                    htmlFor="phone-input"
                    className="text-xs font-semibold text-ink"
                  >
                    Mobile number
                  </label>
                  {phone.length > 0 && (
                    <button
                      type="button"
                      onClick={() => {
                        setPhone("");
                        setError("");
                        inputRef.current?.focus();
                      }}
                      className="min-h-[36px] px-2 text-xs font-medium text-ink-muted hover:text-ink"
                    >
                      Clear
                    </button>
                  )}
                </div>

                <div
                  className={`mt-2 flex items-center overflow-hidden rounded-xl border bg-surface transition-colors ${
                    error
                      ? "border-error ring-2 ring-error/15"
                      : "border-line focus-within:border-brand focus-within:ring-3 focus-within:ring-brand-soft"
                  }`}
                >
                  <span
                    aria-hidden="true"
                    className="flex h-12 select-none items-center border-r border-line bg-canvas px-3.5 text-sm font-semibold text-ink tabular-nums font-data"
                  >
                    +91
                  </span>
                  <input
                    ref={inputRef}
                    id="phone-input"
                    type="tel"
                    inputMode="numeric"
                    autoComplete="tel-national"
                    autoFocus
                    value={formatIndianPhone(phone)}
                    onChange={(e) => handlePhoneChange(e.target.value)}
                    placeholder="98765 43210"
                    aria-invalid={Boolean(error)}
                    aria-describedby={error ? "phone-error" : undefined}
                    className="h-12 w-full bg-transparent px-3.5 text-base font-semibold tracking-wide text-ink tabular-nums font-data placeholder:font-normal placeholder:text-ink-muted/50 focus:outline-none"
                  />
                  {isValidPhone && (
                    <span
                      aria-label="Valid number"
                      className="pr-3.5 text-xs font-bold text-brand"
                    >
                      ✓
                    </span>
                  )}
                </div>

                {error && (
                  <p
                    id="phone-error"
                    role="alert"
                    className="mt-2 text-xs font-medium text-error"
                  >
                    {error}
                  </p>
                )}
              </div>

              <Button
                type="submit"
                disabled={busy}
                className="mt-6 h-12 w-full"
              >
                <span>{busy ? "Signing in…" : "Continue"}</span>
              </Button>
            </form>

            <p className="mt-6 text-center text-xs leading-relaxed text-ink-muted">
              By continuing, you agree to our{" "}
              <Link
                href="/terms"
                className="font-medium text-ink underline decoration-line underline-offset-4 hover:text-brand-deep"
              >
                Terms of Service
              </Link>{" "}
              and{" "}
              <Link
                href="/privacy-policy"
                className="font-medium text-ink underline decoration-line underline-offset-4 hover:text-brand-deep"
              >
                Privacy Policy
              </Link>
              .
            </p>
          </div>
        </div>

        {/* Mobile Footer (visible below lg) */}
        <footer className="text-center text-xs text-ink-muted lg:hidden">
          © {new Date().getFullYear()} Turfzy Sports
        </footer>
      </section>
    </main>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={null}>
      <LoginForm />
    </Suspense>
  );
}
