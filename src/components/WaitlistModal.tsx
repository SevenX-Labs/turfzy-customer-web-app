"use client";

import { useState } from "react";
import { Bell, Clock, Calendar, MapPin, X, CheckCircle, Users, Sparkles, Loader2, AlertCircle } from "lucide-react";
import { bookingService } from "@/services";

interface WaitlistModalProps {
  isOpen: boolean;
  onClose: () => void;
  turfId: string;
  turfName: string;
  date: string;
  formattedDate: string;
  startTime: string;
  endTime: string;
  waitlistCount?: number;
  basePrice?: number;
  onSuccess: (position: number) => void;
}

export function WaitlistModal({
  isOpen,
  onClose,
  turfId,
  turfName,
  date,
  formattedDate,
  startTime,
  endTime,
  waitlistCount = 0,
  basePrice,
  onSuccess,
}: WaitlistModalProps) {
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successData, setSuccessData] = useState<{ position: number; message: string } | null>(null);

  if (!isOpen) return null;

  const handleJoin = async () => {
    setSubmitting(true);
    setError(null);
    try {
      const res = await bookingService.joinWaitlist(turfId, {
        bookingDate: date,
        startTime,
        endTime,
      });

      const position = res.data?.position || (waitlistCount + 1);
      const msg = res.message || `You are #${position} in line for this slot!`;
      setSuccessData({ position, message: msg });
      onSuccess(position);
    } catch (err: any) {
      const msg = err?.message || "Could not join the waitlist. Please try again.";
      setError(msg);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
      <div
        className="relative w-full max-w-md overflow-hidden rounded-3xl border border-zinc-200 bg-white shadow-2xl transition-all"
        role="dialog"
        aria-modal="true"
      >
        {/* Top Gradient Header Accent */}
        <div className="h-2 bg-gradient-to-r from-amber-400 via-lime-500 to-emerald-500" />

        {/* Close button */}
        <button
          onClick={onClose}
          className="absolute top-5 right-5 p-2 rounded-full text-zinc-400 hover:text-zinc-600 hover:bg-zinc-100 transition-colors"
          aria-label="Close modal"
        >
          <X className="h-5 w-5" />
        </button>

        <div className="p-6 md:p-7">
          {successData ? (
            <div className="text-center py-4 space-y-4">
              <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-lime-100 text-lime-600 ring-8 ring-lime-50">
                <CheckCircle className="h-9 w-9" />
              </div>
              <div>
                <h3 className="text-2xl font-black text-zinc-900">You are on the list!</h3>
                <p className="mt-1 text-sm font-bold text-lime-700 bg-lime-50 rounded-full px-4 py-1.5 inline-block border border-lime-200">
                  Position #{successData.position} in Priority Queue
                </p>
              </div>
              <p className="text-xs text-zinc-500 leading-relaxed max-w-xs mx-auto">
                We will send you an instant notification if this slot opens up. You will get an exclusive 10-minute hold window to claim it!
              </p>
              <button
                onClick={onClose}
                className="w-full rounded-2xl bg-zinc-900 py-3.5 text-sm font-black text-white hover:bg-zinc-800 transition-all shadow-md"
              >
                Got it, thanks!
              </button>
            </div>
          ) : (
            <div className="space-y-5">
              {/* Header Title */}
              <div className="flex items-center gap-3">
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-50 text-amber-600 border border-amber-200 shadow-sm flex-shrink-0">
                  <Bell className="h-6 w-6 animate-bounce" />
                </div>
                <div>
                  <span className="text-[10px] font-black uppercase tracking-wider text-amber-700">Priority Queue</span>
                  <h3 className="text-xl font-black text-zinc-900">Join Slot Waitlist</h3>
                </div>
              </div>

              {/* Slot Details Card */}
              <div className="rounded-2xl border border-zinc-200 bg-zinc-50 p-4 space-y-2.5 text-sm font-semibold text-zinc-700">
                <div className="flex items-center justify-between">
                  <span className="text-xs text-zinc-500 font-bold uppercase tracking-wider">Venue</span>
                  <span className="font-black text-zinc-900">{turfName}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-xs text-zinc-500 font-bold uppercase tracking-wider">Date</span>
                  <span className="text-zinc-800 font-bold flex items-center gap-1.5">
                    <Calendar className="h-3.5 w-3.5 text-zinc-400" />
                    {formattedDate || date}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-xs text-zinc-500 font-bold uppercase tracking-wider">Slot Time</span>
                  <span className="text-zinc-900 font-black flex items-center gap-1.5">
                    <Clock className="h-3.5 w-3.5 text-lime-600" />
                    {startTime} - {endTime}
                  </span>
                </div>
                {waitlistCount > 0 && (
                  <div className="flex items-center justify-between pt-1 border-t border-zinc-200/80">
                    <span className="text-xs text-zinc-500 font-bold uppercase tracking-wider">Queue Ahead</span>
                    <span className="text-amber-700 font-black text-xs flex items-center gap-1 bg-amber-50 px-2 py-0.5 rounded-full border border-amber-200">
                      <Users className="h-3 w-3" />
                      {waitlistCount} {waitlistCount === 1 ? "person" : "people"} waiting
                    </span>
                  </div>
                )}
              </div>

              {/* Explanatory Value Proposition Box */}
              <div className="rounded-2xl border border-lime-200 bg-lime-50/70 p-4 text-xs text-zinc-700 leading-relaxed space-y-1.5">
                <div className="flex items-center gap-1.5 font-black text-lime-900 text-xs">
                  <Sparkles className="h-4 w-4 text-lime-600 flex-shrink-0" />
                  <span>Exclusive Price-Protected Priority Window</span>
                </div>
                <p className="text-zinc-600 font-medium">
                  This slot is currently fully booked. If the current player cancels, you will receive a push notification granting an exclusive <strong>10-minute priority window</strong> to book this slot at the <strong>regular 1.0x standard base price {basePrice ? `(₹${basePrice})` : ""}</strong> — surge pricing is completely bypassed!
                </p>
              </div>

              {error && (
                <div className="flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-xs font-bold text-red-600">
                  <AlertCircle className="h-4 w-4 flex-shrink-0" />
                  <span>{error}</span>
                </div>
              )}

              {/* Action Buttons */}
              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  onClick={onClose}
                  disabled={submitting}
                  className="flex-1 rounded-2xl border border-zinc-200 bg-white py-3.5 text-sm font-bold text-zinc-700 hover:bg-zinc-50 transition-colors disabled:opacity-50"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={submitting}
                  onClick={handleJoin}
                  className="flex-[2] rounded-2xl bg-lime-500 py-3.5 text-sm font-black text-zinc-950 hover:bg-lime-400 transition-all shadow-lg shadow-lime-300/40 flex items-center justify-center gap-2 disabled:opacity-60"
                >
                  {submitting ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      <span>Joining...</span>
                    </>
                  ) : (
                    <>
                      <Bell className="h-4 w-4" />
                      <span>Confirm & Join Waitlist</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
