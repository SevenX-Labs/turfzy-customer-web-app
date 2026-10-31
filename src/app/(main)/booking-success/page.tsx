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
  ArrowRight,
  ShieldCheck,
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
        <Loader2 className="h-8 w-8 animate-spin text-[#174E36]" />
        <p className="text-xs font-semibold uppercase tracking-wider text-[#525252]">Loading booking pass...</p>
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
            className={`flex h-20 w-20 items-center justify-center rounded-3xl shadow-lg transition-transform ${
              isPending
                ? "bg-amber-400 text-zinc-950 shadow-amber-300/30"
                : "bg-[#174E36] text-[#43B512] shadow-[#174E36]/20 ring-4 ring-[#EAF7E3]"
            }`}
          >
            {isPending ? (
              <Clock className="h-10 w-10 stroke-[2.2]" />
            ) : (
              <Check className="h-10 w-10 stroke-[2.8]" />
            )}
          </div>
        </div>

        <div className="mt-5 inline-flex items-center gap-1.5 rounded-full border border-[#E5E7E3] bg-white px-3 py-1 shadow-xs text-xs font-semibold text-[#174E36]">
          <ShieldCheck className="h-3.5 w-3.5 text-[#43B512]" />
          <span>{isPending ? "Booking Request Sent" : "Official Turfzy Match Pass"}</span>
        </div>

        <h1 className="mt-3 text-[26px] sm:text-[32px] font-extrabold tracking-tight text-[#1C1C1C] leading-[1.2] font-heading">
          {isPending ? "Awaiting Confirmation" : "You're Ready to Play!"}
        </h1>
        <p className="mt-2 text-xs sm:text-sm text-[#525252] font-normal max-w-sm mx-auto leading-relaxed">
          {isPending
            ? "Your request has been forwarded to the venue operator. You'll receive a notification as soon as it's confirmed."
            : "Your match pass is confirmed. Present this pass at the turf reception for priority check-in."}
        </p>
      </div>

      {/* Match Ticket Card */}
      {booking ? (
        <div className="relative z-10 mt-8 overflow-hidden rounded-2xl border border-[#E5E7E3] bg-white shadow-lg shadow-zinc-200/50">
          {/* Header Ticket Section */}
          <div className="bg-[#174E36] px-6 py-5 text-white relative">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-[#43B512]">
                  Pass Code
                </p>
                <p className="text-xl font-mono font-bold tracking-wider text-white tabular-nums font-data">
                  #{booking.displayId}
                </p>
              </div>
              <div className="text-right">
                <span
                  className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold ${
                    isPending
                      ? "bg-amber-400 text-zinc-950"
                      : "bg-[#EAF7E3] text-[#174E36]"
                  }`}
                >
                  {booking.bookingStatus}
                </span>
              </div>
            </div>
          </div>

          {/* Perforated Divider */}
          <div className="relative flex items-center bg-[#174E36]">
            <div className="absolute -left-3.5 h-7 w-7 rounded-full bg-[#F7F8F6] border-r border-[#E5E7E3]" />
            <div className="w-full border-t-2 border-dashed border-white/20" />
            <div className="absolute -right-3.5 h-7 w-7 rounded-full bg-[#F7F8F6] border-l border-[#E5E7E3]" />
          </div>

          {/* Ticket Body */}
          <div className="p-6 space-y-5">
            <div>
              <p className="text-xs font-medium text-[#525252]">Venue</p>
              <h3 className="mt-0.5 text-xl sm:text-2xl font-bold text-[#1C1C1C] tracking-tight font-heading">
                {booking.turf?.name ?? "Turf Arena"}
              </h3>
            </div>

            <div className="grid grid-cols-2 gap-4 rounded-xl bg-[#F7F8F6] border border-[#E5E7E3] p-4">
              <div className="space-y-1">
                <div className="flex items-center gap-1.5 text-[#525252]">
                  <Calendar className="h-3.5 w-3.5 text-[#174E36]" />
                  <span className="text-xs font-semibold">Date</span>
                </div>
                <p className="text-xs sm:text-sm font-bold text-[#1C1C1C] tabular-nums font-data">
                  {formatDate(booking.bookingDate)}
                </p>
              </div>

              <div className="space-y-1">
                <div className="flex items-center gap-1.5 text-[#525252]">
                  <Clock className="h-3.5 w-3.5 text-[#174E36]" />
                  <span className="text-xs font-semibold">Slot</span>
                </div>
                <p className="text-xs sm:text-sm font-bold text-[#1C1C1C] tabular-nums font-data">
                  {booking.startTime} - {booking.endTime}
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3 text-xs text-[#525252]">
              <div className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#EAF7E3] text-[#174E36]">
                <MapPin className="h-3.5 w-3.5" />
              </div>
              <div>
                <p className="text-xs font-semibold text-[#525252]">Location</p>
                <p className="mt-0.5 text-xs sm:text-sm font-medium leading-relaxed text-[#1C1C1C]">
                  {[booking.turf?.address, booking.turf?.city].filter(Boolean).join(", ") || "Venue address"}
                </p>
              </div>
            </div>

            <div className="flex items-center justify-between border-t border-[#E5E7E3] pt-4">
              <div>
                <p className="text-xs font-medium text-[#525252]">Amount</p>
                <p className="text-2xl sm:text-3xl font-extrabold text-[#174E36] font-heading tabular-nums font-data">₹{booking.amount}</p>
              </div>
              {booking.depositAmount !== undefined && booking.depositAmount > 0 && (
                <div className="rounded-full bg-[#EAF7E3] border border-[#43B512]/30 px-3 py-1 text-xs font-semibold text-[#174E36] tabular-nums font-data">
                  Deposit: ₹{booking.depositAmount}
                </div>
              )}
            </div>
          </div>
        </div>
      ) : (
        <div className="relative z-10 mt-8 rounded-2xl border border-[#E5E7E3] bg-white p-6 text-center shadow-xs">
          <p className="text-sm font-semibold text-[#1C1C1C]">
            Your booking has been created successfully.
          </p>
        </div>
      )}

      {/* Action Buttons */}
      <div className="relative z-10 mt-6 space-y-3">
        <Link
          href={bookingId ? `/bookings/${bookingId}` : "/bookings"}
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#174E36] py-3 text-sm font-semibold text-white shadow-2xs hover:bg-[#123e2b] transition active:scale-[0.99]"
        >
          <span>View Match Pass &amp; Details</span>
          <ArrowRight className="h-4 w-4 text-[#43B512]" />
        </Link>

        <Link
          href="/turfs"
          className="flex w-full items-center justify-center gap-2 rounded-xl border border-[#E5E7E3] bg-white py-3 text-sm font-semibold text-[#1C1C1C] hover:bg-[#F7F8F6] transition active:scale-[0.99]"
        >
          <Compass className="h-4 w-4 text-[#525252]" />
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
          <Loader2 className="h-8 w-8 animate-spin text-[#10271D]" />
          <p className="text-xs font-bold uppercase tracking-wider text-zinc-500">Loading...</p>
        </div>
      }
    >
      <BookingSuccessInner />
    </Suspense>
  );
}
