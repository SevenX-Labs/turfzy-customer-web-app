"use client";

import { useEffect, useState } from "react";
import { Sparkles, Clock, ArrowRight, ShieldCheck } from "lucide-react";
import Link from "next/navigation";
import type { ActiveWaitlistClaim } from "@/types/domain";

interface HoldWindowBannerProps {
  claim: ActiveWaitlistClaim;
  onBookNow?: () => void;
  onExpired?: () => void;
}

export function HoldWindowBanner({ claim, onBookNow, onExpired }: HoldWindowBannerProps) {
  const [secondsLeft, setSecondsLeft] = useState(() => {
    if (claim.expiresAt) {
      const diff = Math.floor((new Date(claim.expiresAt).getTime() - Date.now()) / 1000);
      return Math.max(0, diff);
    }
    return claim.remainingSeconds || 600;
  });

  useEffect(() => {
    const timer = setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          onExpired?.();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [onExpired]);

  if (secondsLeft <= 0) return null;

  const minutes = Math.floor(secondsLeft / 60);
  const seconds = secondsLeft % 60;
  const timerDisplay = `${minutes.toString().padStart(2, "0")}:${seconds.toString().padStart(2, "0")}`;

  return (
    <div className="sticky top-16 z-30 mb-5 overflow-hidden rounded-3xl border border-lime-300 bg-gradient-to-r from-lime-500 via-emerald-500 to-teal-600 p-4 sm:p-5 text-white shadow-xl shadow-lime-500/20 animate-in slide-in-from-top-4 duration-300">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-white/20 backdrop-blur-md text-white shadow-inner flex-shrink-0">
            <Sparkles className="h-6 w-6 text-lime-100 animate-spin-slow" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="rounded-full bg-white/25 px-2.5 py-0.5 text-[10px] font-black uppercase tracking-wider text-lime-50">
                🎉 Exclusive Priority Window
              </span>
              <span className="hidden sm:inline-flex items-center gap-1 text-[11px] font-bold text-lime-100">
                <ShieldCheck className="h-3.5 w-3.5" /> Base Price Protected
              </span>
            </div>
            <h4 className="mt-0.5 text-base sm:text-lg font-black tracking-tight text-white">
              Your Waitlisted Slot at {claim.turfName || "Arena"} is Open!
            </h4>
            <p className="text-xs text-lime-50/90 font-semibold">
              Slot: <span className="font-black text-white">{claim.startTime} - {claim.endTime}</span> ({claim.bookingDate})
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3 w-full sm:w-auto justify-between sm:justify-end">
          <div className="flex items-center gap-1.5 rounded-2xl bg-black/20 px-3.5 py-2 backdrop-blur-md border border-white/10">
            <Clock className="h-4 w-4 text-lime-200 animate-pulse" />
            <span className="font-mono text-sm font-black tracking-wider text-white">
              ⏳ {timerDisplay}
            </span>
          </div>

          {onBookNow ? (
            <button
              onClick={onBookNow}
              className="flex items-center gap-2 rounded-2xl bg-white px-5 py-2.5 text-xs sm:text-sm font-black text-zinc-950 hover:bg-lime-50 transition-all shadow-md active:scale-95 flex-shrink-0"
            >
              <span>Book Now (₹{claim.basePrice})</span>
              <ArrowRight className="h-4 w-4 font-black" />
            </button>
          ) : (
            <a
              href={`/book-slot?turfId=${claim.turfId}&date=${claim.bookingDate}&startTime=${claim.startTime}&waitlistClaim=true`}
              className="flex items-center gap-2 rounded-2xl bg-white px-5 py-2.5 text-xs sm:text-sm font-black text-zinc-950 hover:bg-lime-50 transition-all shadow-md active:scale-95 flex-shrink-0"
            >
              <span>Book Now (₹{claim.basePrice})</span>
              <ArrowRight className="h-4 w-4 font-black" />
            </a>
          )}
        </div>
      </div>
    </div>
  );
}
