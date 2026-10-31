"use client";

import Link from "next/link";
import { useEffect, useState, useMemo } from "react";
import { bookingService } from "@/services";
import type { Booking } from "@/types/domain";
import { Empty, StatusBadge } from "@/components/ui";
import {
  Calendar,
  Clock,
  MapPin,
  ArrowRight,
  Ticket,
  RefreshCw,
} from "lucide-react";

function normalize(r: Booking[] | { data: Booking[] }): Booking[] {
  return Array.isArray(r) ? r : r.data ?? [];
}

function formatDate(dateStr: string) {
  try {
    return new Date(dateStr).toLocaleDateString("en-IN", {
      weekday: "short",
      day: "numeric",
      month: "short",
      year: "numeric",
    });
  } catch {
    return dateStr;
  }
}

function formatTime(timeStr: string) {
  if (!timeStr) return "";
  const [hours, minutes] = timeStr.split(":").map(Number);
  if (Number.isNaN(hours) || Number.isNaN(minutes)) return timeStr;
  const d = new Date();
  d.setHours(hours, minutes, 0, 0);
  return d.toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit" });
}

type TabType = "all" | "upcoming" | "past" | "cancelled";

export default function BookingsPage() {
  const [items, setItems] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<TabType>("all");

  const loadBookings = () => {
    setLoading(true);
    setError(null);
    bookingService
      .list()
      .then((res) => setItems(normalize(res as Booking[] | { data: Booking[] })))
      .catch((e: unknown) =>
        setError(e instanceof Error ? e.message : "Failed to load bookings")
      )
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadBookings();
  }, []);

  const counts = useMemo(() => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    let upcoming = 0;
    let past = 0;
    let cancelled = 0;

    items.forEach((b) => {
      if (b.bookingStatus === "CANCELLED") {
        cancelled++;
      } else {
        const d = new Date(b.bookingDate);
        if (d >= today && (b.bookingStatus === "CONFIRMED" || b.bookingStatus === "PENDING")) {
          upcoming++;
        } else {
          past++;
        }
      }
    });

    return {
      all: items.length,
      upcoming,
      past,
      cancelled,
    };
  }, [items]);

  const filteredItems = useMemo(() => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    if (activeTab === "upcoming") {
      return items.filter((b) => {
        if (b.bookingStatus === "CANCELLED") return false;
        const d = new Date(b.bookingDate);
        return d >= today && (b.bookingStatus === "CONFIRMED" || b.bookingStatus === "PENDING");
      });
    }

    if (activeTab === "past") {
      return items.filter((b) => {
        if (b.bookingStatus === "CANCELLED") return false;
        const d = new Date(b.bookingDate);
        return d < today || b.bookingStatus === "COMPLETED";
      });
    }

    if (activeTab === "cancelled") {
      return items.filter((b) => b.bookingStatus === "CANCELLED");
    }

    return items;
  }, [items, activeTab]);

  return (
    <div className="mx-auto max-w-5xl px-4 py-5 sm:px-6 sm:py-8 lg:px-8">
      {/* ========================================================= */}
      {/* 1. COMPACT PAGE HEADER                                    */}
      {/* ========================================================= */}
      <div>
        <div className="inline-flex items-center gap-2 text-xs font-semibold text-[#174E36]">
          <span className="h-2 w-2 rounded-full bg-[#43B512]" />
          <span>Match Schedule &amp; History</span>
        </div>
        <h1 className="mt-1 font-heading text-[26px] sm:text-[30px] lg:text-[34px] font-extrabold tracking-tight text-[#1C1C1C] leading-[1.2]">
          My Bookings
        </h1>
        <p className="mt-1 text-xs sm:text-sm text-[#525252] leading-relaxed">
          Manage your upcoming games, open entry passes, and view past reservations.
        </p>
      </div>

      {/* ========================================================= */}
      {/* 2. CATEGORY TABS / SEGMENTED CONTROL                      */}
      {/* ========================================================= */}
      <div className="mt-6 flex items-center justify-between gap-3 border-b border-[#E5E7E3] pb-3">
        <div className="scrollbar-none flex items-center gap-1.5 overflow-x-auto">
          {(
            [
              { key: "all", label: "All", count: counts.all },
              { key: "upcoming", label: "Upcoming", count: counts.upcoming },
              { key: "past", label: "Past Games", count: counts.past },
              { key: "cancelled", label: "Cancelled", count: counts.cancelled },
            ] as const
          ).map(({ key, label, count }) => {
            const active = activeTab === key;
            return (
              <button
                key={key}
                type="button"
                onClick={() => setActiveTab(key)}
                className={`inline-flex items-center gap-2 rounded-xl px-3.5 py-1.5 text-xs sm:text-sm font-semibold transition-all ${
                  active
                    ? "bg-[#174E36] text-white shadow-2xs"
                    : "text-[#525252] hover:bg-[#EAF7E3]/60 hover:text-[#174E36]"
                }`}
              >
                <span>{label}</span>
                <span
                  className={`rounded-full px-2 py-0.5 text-[11px] font-bold tabular-nums font-data ${
                    active
                      ? "bg-[#43B512] text-[#174E36]"
                      : "bg-[#E5E7E3] text-[#525252]"
                  }`}
                >
                  {count}
                </span>
              </button>
            );
          })}
        </div>

        <button
          onClick={loadBookings}
          className="hidden sm:inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold text-[#525252] hover:text-[#174E36]"
          aria-label="Refresh bookings"
        >
          <RefreshCw className="h-3.5 w-3.5" />
          <span>Refresh</span>
        </button>
      </div>

      {/* Error state */}
      {error && (
        <div className="mt-6 flex items-center justify-between rounded-xl border border-red-200 bg-red-50 p-4 text-xs sm:text-sm font-semibold text-[#DC2626]">
          <span>{error}</span>
          <button
            onClick={loadBookings}
            className="underline hover:text-red-800"
          >
            Retry
          </button>
        </div>
      )}

      {/* ========================================================= */}
      {/* 3. BOOKINGS LIST                                          */}
      {/* ========================================================= */}
      <div className="mt-6">
        {loading ? (
          <div className="space-y-4">
            {[1, 2, 3].map((n) => (
              <div
                key={n}
                className="overflow-hidden rounded-2xl border border-[#E5E7E3] bg-white p-5 shadow-2xs animate-pulse space-y-3"
              >
                <div className="flex justify-between items-center">
                  <div className="h-4 w-1/3 rounded bg-[#E5E7E3]/70" />
                  <div className="h-4 w-20 rounded bg-[#E5E7E3]/50" />
                </div>
                <div className="h-5 w-1/2 rounded bg-[#E5E7E3]/60" />
                <div className="h-4 w-1/4 rounded bg-[#E5E7E3]/40" />
              </div>
            ))}
          </div>
        ) : filteredItems.length > 0 ? (
          <div className="space-y-4">
            {filteredItems.map((b) => {
              const image =
                b.turf?.groundDayUrl ??
                b.turf?.images?.[0] ??
                b.turf?.entranceUrl;

              return (
                <div
                  key={b.id}
                  className="group rounded-2xl border border-[#E5E7E3] bg-white p-5 shadow-2xs transition-all duration-150 hover:border-[#174E36]/30 hover:shadow-xs sm:p-6"
                >
                  <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                    {/* Left: Venue & Timing Info */}
                    <div className="flex items-start gap-4">
                      {/* Venue Image or Icon Thumbnail */}
                      <div className="relative h-16 w-16 sm:h-20 sm:w-20 shrink-0 overflow-hidden rounded-xl bg-[#F7F8F6] border border-[#E5E7E3]">
                        {image ? (
                          <img
                            src={image}
                            alt=""
                            className="h-full w-full object-cover"
                            onError={(e) => {
                              e.currentTarget.style.display = "none";
                            }}
                          />
                        ) : null}
                        <div className="absolute inset-0 grid place-items-center bg-[#EAF7E3] text-[#174E36] -z-10">
                          <Ticket className="h-6 w-6 stroke-[1.8]" />
                        </div>
                      </div>

                      {/* Details */}
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-xs font-mono font-semibold text-[#525252]">
                            #{b.displayId || b.id.slice(0, 8)}
                          </span>
                          <StatusBadge status={b.bookingStatus} />
                          {b.paymentStatus && (
                            <span className="rounded-full bg-[#F7F8F6] border border-[#E5E7E3] px-2 py-0.5 text-[11px] font-semibold text-[#525252]">
                              Pay: {b.paymentStatus}
                            </span>
                          )}
                        </div>

                        <h2 className="mt-1 font-heading text-[17px] sm:text-[18px] font-bold text-[#1C1C1C]">
                          {b.turf?.name ?? "Sports Turf Booking"}
                        </h2>

                        <div className="mt-2 flex flex-wrap items-center gap-2.5 text-xs sm:text-[13px] text-[#525252]">
                          <span className="inline-flex items-center gap-1.5 rounded-lg bg-[#F7F8F6] px-2.5 py-1 font-medium tabular-nums">
                            <Calendar className="h-3.5 w-3.5 text-[#174E36]" />
                            <span>{formatDate(b.bookingDate)}</span>
                          </span>
                          <span className="inline-flex items-center gap-1.5 rounded-lg bg-[#F7F8F6] px-2.5 py-1 font-medium tabular-nums">
                            <Clock className="h-3.5 w-3.5 text-[#174E36]" />
                            <span>
                              {formatTime(b.startTime)} - {formatTime(b.endTime)}
                            </span>
                          </span>
                          {b.turf?.city && (
                            <span className="inline-flex items-center gap-1.5 rounded-lg bg-[#F7F8F6] px-2.5 py-1 font-medium">
                              <MapPin className="h-3.5 w-3.5 text-[#43B512]" />
                              <span>{b.turf.city}</span>
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Right: Price & Main Action */}
                    <div className="flex items-center justify-between border-t border-[#E5E7E3]/60 pt-3 sm:border-0 sm:pt-0 sm:flex-col sm:items-end">
                      <div>
                        <span className="block text-xs font-medium text-[#525252] sm:text-right">
                          Total Amount
                        </span>
                        <p className="font-heading text-xl sm:text-2xl font-extrabold text-[#174E36] tabular-nums font-data sm:text-right">
                          ₹{b.amount}
                        </p>
                      </div>

                      <div className="mt-2.5 flex items-center gap-2">
                        {/* Open Pass / Ticket */}
                        <Link
                          href={`/bookings/${b.id}`}
                          className="inline-flex items-center gap-1.5 rounded-xl bg-[#174E36] px-4 py-2.5 text-sm font-semibold text-white shadow-2xs transition hover:bg-[#123e2b] active:scale-95"
                        >
                          <span>View Ticket</span>
                          <ArrowRight className="h-3.5 w-3.5" />
                        </Link>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          /* Refined Empty State */
          <Empty
            title={
              activeTab === "all"
                ? "No bookings recorded yet"
                : `No ${activeTab} reservations`
            }
            icon={Calendar}
            action={
              <Link
                href="/turfs"
                className="inline-flex items-center gap-2 rounded-xl bg-[#174E36] px-5 py-2.5 text-sm font-semibold text-white shadow-2xs transition hover:bg-[#123e2b] active:scale-95"
              >
                <span>Find a Turf &amp; Book</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            }
          >
            {activeTab === "all"
              ? "You haven't reserved any turf slots yet. Browse venues near you to schedule your first game."
              : `You have no ${activeTab} match slots at this moment.`}
          </Empty>
        )}
      </div>
    </div>
  );
}

