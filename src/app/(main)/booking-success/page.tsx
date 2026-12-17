"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useState, Suspense } from "react";
import { bookingService } from "@/services";
import type { Booking } from "@/types/domain";
import {
  Check,
  Calendar,
  Clock,
  MapPin,
  Loader2,
  Compass,
} from "lucide-react";

function BookingSuccessInner() {
  const params = useSearchParams();
  const bookingId = params.get("id");
  const [booking, setBooking] = useState<Booking | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!bookingId) {
      setLoading(false);
      return;
    }
    bookingService
      .get(bookingId)
      .then((r) => setBooking(r.data))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [bookingId]);

  const formatDate = (dateStr: string) => {
    try {
      const d = new Date(dateStr);
      return d.toLocaleDateString("en-IN", {
        weekday: "short",
        day: "numeric",
        month: "short",
        year: "numeric",
      });
    } catch {
      return dateStr;
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-[60vh] flex-col items-center justify-center gap-3">
        <Loader2 className="h-8 w-8 animate-spin text-brand" />
        <p className="text-xs font-semibold uppercase tracking-wider text-ink-muted">Loading booking pass...</p>
      </div>
    );
  }

  const isPending = booking?.bookingStatus === "PENDING";

  return (
    <div className="relative mx-auto min-h-[calc(100vh-5rem)] max-w-lg px-4 py-8 sm:px-6">
      {/* Hero Status Header */}
      <div className="relative z-10 text-center">
        <div className="relative mx-auto inline-flex items-center justify-center">
          <div
            className={`flex h-20 w-20 items-center justify-center rounded-3xl transition-transform ${
              isPending
                ? "bg-warning text-[#000000]"
                : "bg-brand text-[#000000] ring-4 ring-brand-soft"
            }`}
          >
            {isPending ? (
              <Clock className="h-10 w-10 stroke-[2.2]" />
            ) : (
              <Check className="h-10 w-10 stroke-[2.8]" />
            )}
          </div>
        </div>

        <h1 className="mt-5 text-2xl sm:text-3xl font-extrabold tracking-tight text-ink leading-[1.2] font-heading">
          {isPending ? "Booking Request Sent" : "You're Ready to Play"}
        </h1>
        <p className="mt-2 text-xs sm:text-sm text-ink-muted font-normal max-w-sm mx-auto leading-relaxed">
          {isPending
            ? "Waiting for venue confirmation. We'll notify you as soon as it's approved."
            : "Your pass is confirmed. Show it at the ground for quick check-in."}
        </p>
      </div>

      {/* Match Ticket Card */}
      {booking ? (
        <div className="relative z-10 mt-8 overflow-hidden rounded-2xl border border-line bg-surface shadow-xs">
          {/* Header Ticket Section */}
          <div className="bg-[#0E0E10] px-6 py-5 text-white relative">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-brand">
                  Pass Code
                </p>
                <p className="text-xl font-bold tracking-wider text-white tabular-nums font-data">
                  #{booking.displayId}
                </p>
              </div>
              <div className="text-right">
                <span
                  className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold ${
                    isPending
                      ? "bg-warning text-ink"
                      : "bg-brand-soft text-brand-deep"
                  }`}
                >
                  {booking.bookingStatus}
                </span>
              </div>
            </div>
          </div>

          {/* Perforated Divider */}
          <div className="relative flex items-center bg-[#0E0E10]">
            <div className="absolute -left-3.5 h-7 w-7 rounded-full bg-canvas border-r border-line" />
            <div className="w-full border-t-2 border-dashed border-white/20" />
            <div className="absolute -right-3.5 h-7 w-7 rounded-full bg-canvas border-l border-line" />
          </div>

          {/* Ticket Body */}
          <div className="p-6 space-y-5">
            <div>
              <p className="text-xs font-medium text-ink-muted">Venue</p>
              <h3 className="mt-0.5 text-xl sm:text-2xl font-bold text-ink tracking-tight font-heading">
                {booking.turf?.name ?? "Turf Arena"}
              </h3>
            </div>

            <div className="grid grid-cols-2 gap-4 rounded-xl bg-surface-2 p-4">
              <div className="space-y-1">
                <div className="flex items-center gap-1.5 text-ink-muted">
                  <Calendar className="h-3.5 w-3.5 text-brand" />
                  <span className="text-xs font-semibold">Date</span>
                </div>
                <p className="text-xs sm:text-sm font-bold text-ink tabular-nums font-data">
                  {formatDate(booking.bookingDate)}
                </p>
              </div>

              <div className="space-y-1">
                <div className="flex items-center gap-1.5 text-ink-muted">
                  <Clock className="h-3.5 w-3.5 text-brand" />
                  <span className="text-xs font-semibold">Slot</span>
                </div>
                <p className="text-xs sm:text-sm font-bold text-ink tabular-nums font-data">
                  {booking.startTime} - {booking.endTime}
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3 text-xs text-ink-muted">
              <div className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-brand-soft text-brand-deep">
                <MapPin className="h-3.5 w-3.5" />
              </div>
              <div>
                <p className="text-xs font-semibold text-ink-muted">Location</p>
                <p className="mt-0.5 text-xs sm:text-sm font-medium leading-relaxed text-ink">
                  {[booking.turf?.address, booking.turf?.city].filter(Boolean).join(", ") || "Venue address"}
                </p>
              </div>
            </div>

            <div className="flex items-center justify-between border-t border-line pt-4">
              <div>
                <p className="text-xs font-medium text-ink-muted">Amount</p>
                <p className="text-2xl sm:text-3xl font-extrabold text-ink font-heading tabular-nums font-data">₹{booking.amount}</p>
              </div>
              {booking.depositAmount !== undefined && booking.depositAmount > 0 && (
                <div className="rounded-full bg-brand-soft border border-brand/30 px-3 py-1 text-xs font-semibold text-brand-deep tabular-nums font-data">
                  Deposit: ₹{booking.depositAmount}
                </div>
              )}
            </div>
          </div>
        </div>
      ) : (
        <div className="relative z-10 mt-8 rounded-2xl border border-line bg-surface p-6 text-center shadow-xs">
          <p className="text-sm font-semibold text-ink">
            Your booking has been created successfully.
          </p>
        </div>
      )}

      {/* Action Buttons */}
      <div className="relative z-10 mt-6 space-y-3">
        <Link
          href={bookingId ? `/bookings/${bookingId}` : "/bookings"}
          className="flex min-h-[44px] w-full items-center justify-center rounded-xl bg-brand py-3 text-sm font-semibold text-[#000000] hover:bg-brand-hover transition active:scale-[0.99]"
        >
          View Match Pass
        </Link>

        <Link
          href="/turfs"
          className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl border border-line bg-surface-2 py-3 text-sm font-semibold text-ink hover:bg-line/40 transition active:scale-[0.99]"
        >
          <Compass className="h-4 w-4 text-ink-muted" />
          <span>Explore More Turfs</span>
        </Link>
      </div>
    </div>
  );
}

export default function BookingSuccessPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-[60vh] flex-col items-center justify-center gap-3">
          <Loader2 className="h-8 w-8 animate-spin text-brand" />
          <p className="text-xs font-bold uppercase tracking-wider text-ink-muted">Loading...</p>
        </div>
      }
    >
      <BookingSuccessInner />
    </Suspense>
  );
}
