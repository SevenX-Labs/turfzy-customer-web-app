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
      {/* 1. CLEAN PAGE HEADER                                      */}
      {/* ========================================================= */}
      <div className="flex items-center justify-between gap-3">
        <h1 className="font-heading text-2xl sm:text-3xl font-extrabold tracking-tight text-ink">
          Bookings
        </h1>
        <button
          type="button"
          onClick={loadBookings}
          aria-label="Refresh bookings"
          className="inline-flex h-10 w-10 items-center justify-center rounded-full text-ink-muted hover:bg-surface-2 hover:text-ink transition-colors active:scale-95"
        >
          <RefreshCw className="h-4 w-4" strokeWidth={1.75} />
        </button>
      </div>

      {/* ========================================================= */}
      {/* 2. iOS SEGMENTED CONTROL TABS                             */}
      {/* ========================================================= */}
      <div className="mt-4">
        <div className="grid w-full sm:w-auto sm:max-w-md grid-cols-4 gap-1 rounded-xl border border-line bg-surface-2 p-1">
          {(
            [
              { key: "all", label: "All", count: counts.all },
              { key: "upcoming", label: "Upcoming", count: counts.upcoming },
              { key: "past", label: "Past", count: counts.past },
              { key: "cancelled", label: "Cancelled", count: counts.cancelled },
            ] as const
          ).map(({ key, label, count }) => {
            const active = activeTab === key;
            return (
              <button
                key={key}
                type="button"
                onClick={() => setActiveTab(key)}
                className={`inline-flex min-h-[38px] items-center justify-center gap-1 rounded-lg px-1 sm:px-2.5 py-1.5 text-[12px] sm:text-[13px] font-semibold whitespace-nowrap transition-transform duration-100 active:scale-[0.97] ${
                  active
                    ? "bg-brand text-[#000000]"
                    : "text-ink-muted hover:text-ink"
                }`}
              >
                <span>{label}</span>
                <span
                  className={`hidden sm:inline rounded-full px-1.5 py-0.5 text-[11px] font-bold tabular-nums font-data ${
                    active
                      ? "bg-[#000000]/15 text-[#000000]"
                      : "bg-surface text-ink-muted"
                  }`}
                >
                  {count}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Error state */}
      {error && (
        <div className="mt-6 flex items-center justify-between rounded-2xl border border-error/25 bg-error/10 p-4 text-xs sm:text-sm font-semibold text-error">
          <span>{error}</span>
          <button
            onClick={loadBookings}
            className="min-h-[36px] px-2 underline hover:opacity-80"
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
                className="overflow-hidden rounded-2xl border border-line bg-surface p-5 shadow-2xs animate-pulse space-y-3"
              >
                <div className="flex justify-between items-center">
                  <div className="h-4 w-1/3 rounded bg-line/70" />
                  <div className="h-4 w-20 rounded bg-line/50" />
                </div>
                <div className="h-5 w-1/2 rounded bg-line/60" />
                <div className="h-4 w-1/4 rounded bg-line/40" />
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
                  className="group rounded-2xl border border-line bg-surface p-4 transition-colors duration-150 hover:border-ink-muted/35 sm:p-5"
                >
                  <div className="flex flex-col gap-3.5 sm:flex-row sm:items-start sm:justify-between">
                    {/* Left: Venue & Timing Info */}
                    <div className="flex items-start gap-3.5">
                      {/* Venue Image or Icon Thumbnail */}
                      <div className="relative h-14 w-14 sm:h-18 sm:w-18 shrink-0 overflow-hidden rounded-xl bg-surface-2">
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
                        <div className="absolute inset-0 grid place-items-center bg-brand-soft text-brand -z-10">
                          <Ticket className="h-5 w-5 stroke-[1.8]" />
                        </div>
                      </div>

                      {/* Details */}
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-xs font-data font-semibold text-ink-muted tabular-nums">
                            #{b.displayId || b.id.slice(0, 8)}
                          </span>
                          <StatusBadge status={b.bookingStatus} />
                          {b.paymentStatus && (
                            <span className="rounded-full bg-surface-2 px-2 py-0.5 text-[11px] font-medium text-ink-muted">
                              {b.paymentStatus}
                            </span>
                          )}
                        </div>

                        <h2 className="mt-1 font-heading text-base sm:text-lg font-bold text-ink truncate">
                          {b.turf?.name ?? "Sports Turf Booking"}
                        </h2>

                        <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs sm:text-[13px] text-ink-muted">
                          <span className="inline-flex items-center gap-1.5 font-medium tabular-nums font-data">
                            <Calendar className="h-3.5 w-3.5 text-ink-muted" />
                            <span>{formatDate(b.bookingDate)}</span>
                          </span>
                          <span className="inline-flex items-center gap-1.5 font-medium tabular-nums font-data">
                            <Clock className="h-3.5 w-3.5 text-ink-muted" />
                            <span>
                              {formatTime(b.startTime)} – {formatTime(b.endTime)}
                            </span>
                          </span>
                          {b.turf?.city && (
                            <span className="inline-flex items-center gap-1.5 font-medium">
                              <MapPin className="h-3.5 w-3.5 text-ink-muted" />
                              <span>{b.turf.city}</span>
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Right: Price & Main Action */}
                    <div className="flex items-center justify-between border-t border-line pt-3 sm:border-0 sm:pt-0 sm:flex-col sm:items-end">
                      <div>
                        <span className="block text-[11px] font-medium text-ink-muted sm:text-right">
                          Total
                        </span>
                        <p className="font-heading text-lg sm:text-xl font-extrabold text-ink tabular-nums font-data sm:text-right">
                          ₹{b.amount}
                        </p>
                      </div>

                      <div className="sm:mt-2.5 flex items-center gap-2">
                        <Link
                          href={`/bookings/${b.id}`}
                          className="inline-flex h-10 sm:h-11 items-center justify-center rounded-xl bg-brand px-4 text-sm font-semibold text-[#000000] transition-transform duration-100 hover:bg-brand-hover active:scale-95"
                        >
                          View Ticket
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
                ? "No bookings yet"
                : `No ${activeTab} bookings`
            }
            icon={Calendar}
            action={
              <Link
                href="/turfs"
                className="inline-flex min-h-[44px] items-center justify-center rounded-xl bg-brand px-5 py-2.5 text-sm font-semibold text-[#000000] transition hover:bg-brand-hover active:scale-95"
              >
                Explore Turfs
              </Link>
            }
          >
            Pick a ground to lock in your next game.
          </Empty>
        )}
      </div>
    </div>
  );
}
