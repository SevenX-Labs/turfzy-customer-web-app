"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { FormEvent, useState } from "react";
import { authService } from "@/services";
import { Brand, Button } from "@/components/ui";

export default function LoginPage() {
  const router = useRouter();
  const [phone, setPhone] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const handlePhoneChange = (val: string) => {
    let clean = val.replace(/\D/g, "");
    if (clean.length === 12 && clean.startsWith("91")) {
      clean = clean.slice(2);
    } else if (clean.length === 11 && clean.startsWith("0")) {
      clean = clean.slice(1);
    }
    if (clean.length <= 10) {
      setPhone(clean);
    }
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const clean = phone.replace(/\D/g, "");
    if (clean.length < 10) return setError("Enter a valid 10-digit phone number.");
    setBusy(true);
    setError("");
    try {
      await authService.login(clean);
      sessionStorage.setItem("turfzy_login_phone", clean);
      router.push("/verify-otp");
    } catch (e: unknown) {
      setError((e as { message?: string }).message ?? "Could not send OTP.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <main className="grid min-h-screen bg-[#F7F8F6] lg:grid-cols-12">
      {/* Left Branding Hero (Desktop) */}
      <section className="relative hidden flex-col justify-between overflow-hidden bg-gradient-to-br from-[#174E36] via-[#133e2b] to-[#0f3223] p-12 text-white lg:col-span-6 lg:flex xl:col-span-7 xl:p-16">
        <div className="relative z-10">
          <Brand />
        </div>

        <div className="relative z-10 my-auto py-12">
          <div className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3.5 py-1.5 text-xs font-semibold tracking-wide text-[#43B512] backdrop-blur-xs">
            <span>⚡ Instant Slot Confirmation</span>
          </div>
          <h1 className="mt-6 max-w-xl text-5xl font-bold leading-[1.08] tracking-tight xl:text-6xl font-heading">
            Book top turfs. <br />
            <span className="text-[#43B512]">Play your best game.</span>
          </h1>
          <p className="mt-6 max-w-lg text-base leading-relaxed text-zinc-300 font-sans">
            Discover premier football, cricket, and multi-sport venues in your city. Real-time availability, instant checkout, and zero hassle.
          </p>

          <div className="mt-10 grid grid-cols-3 gap-4 border-t border-white/15 pt-8 text-left">
            <div>
              <p className="text-2xl font-bold text-white font-heading">100%</p>
              <p className="text-xs text-zinc-300 mt-1">Verified Venues</p>
            </div>
            <div>
              <p className="text-2xl font-bold text-[#43B512] font-heading">Live</p>
              <p className="text-xs text-zinc-300 mt-1">Slot Availability</p>
            </div>
            <div>
              <p className="text-2xl font-bold text-white font-heading">Direct</p>
              <p className="text-xs text-zinc-300 mt-1">Check-in Pass</p>
            </div>
          </div>
        </div>

        <div className="relative z-10 flex items-center justify-between text-xs text-zinc-400 font-medium border-t border-white/10 pt-6">
          <p>© Turfzy Sports Booking</p>
          <p>Play more. Live better.</p>
        </div>
      </section>

      {/* Right Form Container */}
      <section className="flex flex-col items-center justify-center p-5 sm:p-8 lg:col-span-6 xl:col-span-5">
        <div className="w-full max-w-md">
          {/* Mobile brand logo */}
          <div className="mb-8 flex justify-center lg:hidden">
            <Brand />
          </div>

          <form
            onSubmit={submit}
            className="rounded-2xl border border-[#E5E7E3] bg-white p-7 shadow-lg shadow-zinc-950/5 sm:p-10"
          >
            <div className="inline-flex items-center gap-1.5 rounded-full bg-[#EAF7E3] px-3 py-1 text-xs font-semibold text-[#174E36]">
              <span>Welcome to Turfzy</span>
            </div>
            <h2 className="mt-3 text-2xl font-bold tracking-tight text-[#1C1C1C] sm:text-3xl font-heading">
              Sign in to play
            </h2>
            <p className="mt-2 text-sm leading-6 text-[#525252]">
              Enter your mobile number to receive a secure one-time password (OTP).
            </p>

            <div className="mt-8">
              <label htmlFor="phone-input" className="block text-xs font-semibold uppercase tracking-wider text-[#525252]">
                Mobile Number
              </label>
              <div className="mt-2 flex overflow-hidden rounded-xl border border-[#E5E7E3] bg-white transition-all focus-within:border-[#174E36] focus-within:ring-2 focus-within:ring-[#174E36]/20">
                <span className="flex items-center border-r border-[#E5E7E3] bg-[#F7F8F6] px-4 text-sm font-semibold text-[#1C1C1C]">
                  +91
                </span>
                <input
                  id="phone-input"
                  value={phone}
                  onChange={(e) => handlePhoneChange(e.target.value)}
                  inputMode="numeric"
                  autoComplete="tel"
                  placeholder="98765 43210"
                  className="w-full px-4 py-3.5 text-base font-semibold text-[#1C1C1C] placeholder:text-zinc-400 focus:outline-none"
                />
              </div>
            </div>

            {error && (
              <div
                role="alert"
                className="mt-4 rounded-xl border border-red-200 bg-red-50 p-3 text-xs font-semibold text-red-700 leading-snug"
              >
                {error}
              </div>
            )}

            <Button
              disabled={busy}
              className="mt-6 w-full py-3.5 text-xs font-semibold uppercase tracking-wider bg-[#174E36] hover:bg-[#123e2b] text-white shadow-xs"
            >
              {busy ? "Sending OTP…" : "Continue with OTP"}
            </Button>

            <p className="mt-6 text-center text-xs leading-5 text-[#525252]">
              By continuing, you agree to our{" "}
              <Link href="/terms" className="font-semibold text-[#1C1C1C] underline decoration-[#E5E7E3] underline-offset-4 hover:text-[#174E36]">
                Terms
              </Link>{" "}
              and{" "}
              <Link href="/privacy-policy" className="font-semibold text-[#1C1C1C] underline decoration-[#E5E7E3] underline-offset-4 hover:text-[#174E36]">
                Privacy Policy
              </Link>
              .
            </p>
          </form>
        </div>
      </section>
    </main>

  );
}

