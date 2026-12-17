"use client";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { bookingService, splitService } from "@/services";
import type { Booking } from "@/types/domain";
import { Spinner, StatusBadge } from "@/components/ui";
import { useToast } from "@/components/toast";
import {
  ArrowLeft, Calendar, Clock, MapPin, Check, QrCode,
  RefreshCw, FileText, Users, Share2, Loader2,
  Plus, Info
} from "lucide-react";

type QrStatus = "PENDING" | "UPCOMING" | "ACTIVE" | "EXPIRED" | "COMPLETED" | "CANCELLED" | "NO_SHOW";
type SplitData = { totalCost: number; collected: number; pending: number; settledPercent: number; players: { id: string; username: string; name?: string; amount: number; status: string }[] } | null;

function getQrStatus(booking: Booking): QrStatus {
  if (booking.bookingStatus === "COMPLETED") return "COMPLETED";
  if (booking.bookingStatus === "CANCELLED") return "CANCELLED";
  if (booking.bookingStatus === "NO_SHOW") return "NO_SHOW";
  if (booking.bookingStatus !== "CONFIRMED") return "PENDING";
  const now = new Date();
  const bd = new Date(booking.bookingDate);
  const [sH, sM] = booking.startTime.split(":").map(Number);
  const [eH, eM] = booking.endTime.split(":").map(Number);
  const slotStart = new Date(bd); slotStart.setHours(sH, sM, 0, 0);
  const slotEnd = new Date(bd); slotEnd.setHours(eH, eM, 0, 0);
  if (slotEnd <= slotStart) slotEnd.setDate(slotEnd.getDate() + 1);
  const windowStart = new Date(slotStart.getTime() - 10 * 60000);
  const windowEnd = new Date(slotEnd.getTime() + 10 * 60000);
  if (now < windowStart) return "UPCOMING";
  if (now >= windowStart && now <= windowEnd) return "ACTIVE";
  return "EXPIRED";
}

function formatDate(s: string) {
  try { return new Date(s).toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short", year: "numeric" }); } catch { return s; }
}

export default function BookingDetailPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const [booking, setBooking] = useState<Booking | null>(null);
  const [error, setError] = useState("");
  const [showCancelModal, setShowCancelModal] = useState(false);
  const [isSubmittingCancel, setIsSubmittingCancel] = useState(false);
  const [splitData, setSplitData] = useState<SplitData>(null);
  const [splitLoading, setSplitLoading] = useState(false);
  const [splitUsername, setSplitUsername] = useState("");
  const [splitError, setSplitError] = useState("");
  const [addingPlayer, setAddingPlayer] = useState(false);

  const { toast } = useToast();

  useEffect(() => {
    bookingService.get(id).then((r) => setBooking(r.data)).catch((e) => setError(e.message ?? "Could not load booking."));
  }, [id]);

  useEffect(() => {
    if (!booking || !["CONFIRMED", "COMPLETED"].includes(booking.bookingStatus)) return;
    setSplitLoading(true);
    splitService.details(id).then((r: any) => {
      const d = r.data;
      if (d && d.players) {
        const players = d.players || [];
        const collected = players.filter((p: any) => p.status === "PAID").reduce((s: number, p: any) => s + (p.amount || 0), 0);
        const total = d.totalAmount ?? d.totalCost ?? booking.amount;
        setSplitData({ totalCost: total, collected, pending: total - collected, settledPercent: total > 0 ? Math.round((collected / total) * 100) : 0, players });
      }
    }).catch(() => {}).finally(() => setSplitLoading(false));
  }, [id, booking]);

  const confirmCancel = async () => {
    setIsSubmittingCancel(true);
    try {
      await bookingService.cancel(id, "Cancelled from web app");
      setShowCancelModal(false);
      toast("Booking Cancelled", "gamification_penalty", "-2 Points deducted due to cancellation.");
      router.push("/bookings");
    } catch (e: unknown) {
      setError((e as { message?: string }).message ?? "Could not cancel booking.");
      setShowCancelModal(false);
    } finally { setIsSubmittingCancel(false); }
  };

  const handleAddPlayer = async () => {
    if (!splitUsername.trim()) return;
    setAddingPlayer(true); setSplitError("");
    try {
      await splitService.addPlayers(id, [splitUsername.trim()]);
      setSplitUsername("");
      const r: any = await splitService.details(id);
      const d = r.data;
      if (d?.players) {
        const players = d.players;
        const collected = players.filter((p: any) => p.status === "PAID").reduce((s: number, p: any) => s + (p.amount || 0), 0);
        const total = d.totalAmount ?? d.totalCost ?? booking!.amount;
        setSplitData({ totalCost: total, collected, pending: total - collected, settledPercent: total > 0 ? Math.round((collected / total) * 100) : 0, players });
      }
    } catch (e: any) { setSplitError(e.message ?? "Could not add player."); }
    finally { setAddingPlayer(false); }
  };

  const handleRebook = () => { if (booking?.turfId) router.push(`/book-slot?turfId=${booking.turfId}`); };

  if (!booking) return <div className="grid min-h-[60vh] place-items-center">{error ? <p className="text-sm text-error font-bold">{error}</p> : <Spinner />}</div>;

  const qrStatus = getQrStatus(booking);

  return (
    <div className="mx-auto max-w-lg px-4 pb-14 pt-4 sm:px-6">
      {/* Header */}
      <header className="flex items-center gap-3.5 py-3">
        <button
          onClick={() => router.push("/bookings")}
          aria-label="Back to bookings"
          className="flex h-11 w-11 items-center justify-center rounded-xl border border-line bg-surface shadow-2xs hover:bg-canvas active:scale-95 transition"
        >
          <ArrowLeft className="h-4 w-4 text-ink" />
        </button>
        <div className="min-w-0">
          <span className="inline-block text-xs font-bold uppercase tracking-wider text-brand-deep">
            Booking Pass
          </span>
          <h1 className="font-heading text-lg font-bold text-ink truncate max-w-[260px] sm:max-w-md">
            {booking.turf?.name ?? "Booking Details"}
          </h1>
        </div>
      </header>

      {error && (
        <div className="mb-4 flex gap-2.5 rounded-2xl border border-error/25 bg-error/10 p-3.5 text-xs font-semibold text-error">
          <Info className="h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Ticket Card */}
      <div className="mt-4 overflow-hidden rounded-2xl border border-line bg-surface">
        {/* Ticket Header */}
        <div className="bg-[#0E0E10] px-6 pt-6 pb-5 text-white">
          <div className="flex items-center justify-between gap-2">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-widest text-brand">
                PASS ID
              </p>
              <h2 className="font-heading text-2xl font-bold text-white tracking-tight tabular-nums font-data">
                #{booking.displayId}
              </h2>
            </div>
            <StatusBadge status={booking.bookingStatus} />
          </div>
        </div>

        {/* Perforated ticket tear line with circular notches */}
        <div className="relative flex items-center bg-[#0E0E10]">
          <div className="absolute -left-3 h-6 w-6 rounded-full bg-canvas" />
          <div className="w-full border-t-2 border-dashed border-white/20" />
          <div className="absolute -right-3 h-6 w-6 rounded-full bg-canvas" />
        </div>

        {/* Ticket Body */}
        <div className="bg-[#0E0E10] px-6 pt-4 pb-7 text-white space-y-4">
          <h3 className="font-heading text-xl font-bold text-white">{booking.turf?.name ?? "Venue"}</h3>

          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white/10 text-brand">
              <Calendar className="h-4 w-4" />
            </div>
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wider text-white/60">Date</p>
              <p className="text-sm font-semibold text-white tabular-nums font-data">{formatDate(booking.bookingDate)}</p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white/10 text-brand">
              <Clock className="h-4 w-4" />
            </div>
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wider text-white/60">Time Slot</p>
              <p className="text-sm font-semibold text-white tabular-nums font-data">{booking.startTime} - {booking.endTime}</p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white/10 text-brand">
              <MapPin className="h-4 w-4" />
            </div>
            <div className="min-w-0">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-white/60">Venue Location</p>
              <p className="text-sm font-semibold text-white truncate max-w-[240px]">
                {[booking.turf?.address, booking.turf?.city].filter(Boolean).join(", ") || "Venue Address"}
              </p>
            </div>
          </div>

          {booking.depositAmount !== undefined && booking.depositAmount > 0 && (
            <div className="flex items-center gap-2 rounded-full bg-white/10 px-3.5 py-1.5 w-fit border border-white/10">
              <Check className="h-3.5 w-3.5 text-brand" />
              <span className="text-xs font-bold text-[#EAF6E4] uppercase tracking-wide tabular-nums font-data">
                Deposit Paid (₹{booking.depositAmount})
              </span>
            </div>
          )}

          <div className="flex items-center justify-between border-t border-white/10 pt-4 mt-2">
            <div>
              <span className="text-[11px] font-semibold uppercase tracking-wider text-white/60">Total Fare</span>
              <p className="font-heading text-3xl font-bold text-white tabular-nums font-data">₹{booking.amount}</p>
            </div>
            <button
              onClick={() => {
                if (navigator.share) {
                  navigator.share({
                    title: `Turfzy Booking: ${booking.turf?.name}`,
                    text: `Game at ${booking.turf?.name} on ${booking.bookingDate} (${booking.startTime} - ${booking.endTime})!`,
                    url: window.location.href,
                  }).catch(() => {});
                }
              }}
              className="flex h-11 w-11 items-center justify-center rounded-xl bg-white/10 text-[#EAF6E4] hover:bg-white/20 transition active:scale-95"
              aria-label="Share booking"
            >
              <Share2 className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>

      {/* QR Code Section */}
      {booking.bookingStatus === "CONFIRMED" && (
        <div className="mt-6 rounded-2xl border border-line bg-surface p-6 shadow-2xs text-center space-y-3">
          <div className="flex items-center justify-center gap-2">
            <QrCode className="h-4 w-4 text-brand-deep" />
            <h3 className="font-heading font-bold text-ink text-sm">Venue Check-in QR</h3>
          </div>
          {qrStatus === "UPCOMING" && (
            <div className="space-y-2 py-2">
              <div className="mx-auto flex h-32 w-32 items-center justify-center rounded-2xl bg-canvas border border-dashed border-line">
                <QrCode className="h-10 w-10 text-ink-muted/40" />
              </div>
              <p className="text-xs text-ink-muted font-medium">QR will become active 10 minutes prior to slot start.</p>
            </div>
          )}
          {qrStatus === "ACTIVE" && booking.qrCode && (
            <div className="space-y-2 py-2">
              <div className="mx-auto w-fit rounded-2xl border-2 border-brand p-3 bg-surface">
                <img src={booking.qrCode} alt="Check-in QR" className="h-40 w-40" />
              </div>
              <p className="text-xs font-bold text-brand-deep">Show this QR at the turf counter to check in.</p>
              {booking.checkInPin && (
                <p className="text-xs text-ink-muted font-medium">
                  Entry PIN: <span className="font-bold text-ink tracking-widest text-sm tabular-nums font-data">{booking.checkInPin}</span>
                </p>
              )}
            </div>
          )}
          {qrStatus === "ACTIVE" && !booking.qrCode && (
            <div className="space-y-2 py-4">
              <div className="mx-auto flex h-32 w-32 items-center justify-center rounded-2xl bg-canvas border border-line">
                <Loader2 className="h-7 w-7 animate-spin text-brand" />
              </div>
              <p className="text-xs text-ink-muted font-medium">Generating your entrance QR...</p>
            </div>
          )}
          {qrStatus === "EXPIRED" && (
            <div className="space-y-2 py-2">
              <div className="mx-auto flex h-32 w-32 items-center justify-center rounded-2xl bg-canvas border border-line">
                <QrCode className="h-10 w-10 text-ink-muted/50" />
              </div>
              <p className="text-xs font-bold text-ink-muted">Slot session expired</p>
            </div>
          )}
        </div>
      )}

      {/* Team Settlement Card */}
      {splitData && (
        <div className="mt-6 rounded-2xl border border-line bg-surface p-5 shadow-2xs space-y-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-soft text-brand-deep">
              <Users className="h-5 w-5" />
            </div>
            <div>
              <p className="font-heading font-bold text-ink text-sm">Team Bill Split</p>
              <p className="text-xs text-ink-muted font-medium tabular-nums font-data">
                {splitData.players.length} players · Total ₹{splitData.totalCost}
              </p>
            </div>
          </div>
          <div className="flex items-center justify-between text-xs font-bold tabular-nums font-data">
            <span className="text-ink-muted">₹{splitData.collected} SETTLED</span>
            <span className={splitData.settledPercent === 100 ? "text-brand-deep" : "text-ink"}>
              {splitData.settledPercent}%
            </span>
          </div>
          <div className="h-2 rounded-full bg-canvas overflow-hidden">
            <div className="h-full rounded-full bg-brand transition-all" style={{ width: `${splitData.settledPercent}%` }} />
          </div>

          {/* Add teammate */}
          <div className="flex gap-2">
            <div className="flex min-h-[44px] flex-1 items-center gap-2 rounded-xl border border-line bg-surface-2 px-3.5 py-2 focus-within:border-brand focus-within:bg-surface">
              <span className="text-ink-muted font-bold">@</span>
              <input
                value={splitUsername}
                onChange={(e) => setSplitUsername(e.target.value)}
                placeholder="Teammate username"
                className="flex-1 bg-transparent text-base sm:text-sm font-medium text-ink outline-none placeholder:text-ink-muted/60"
                onKeyDown={(e) => e.key === "Enter" && handleAddPlayer()}
              />
            </div>
            <button
              onClick={handleAddPlayer}
              disabled={addingPlayer || !splitUsername.trim()}
              aria-label="Add teammate"
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-brand text-[#000000] hover:bg-brand-hover transition disabled:opacity-50 active:scale-95"
            >
              {addingPlayer ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
            </button>
          </div>
          {splitError && <p className="text-xs text-error font-semibold">{splitError}</p>}

          {/* Player list */}
          {splitData.players.length > 0 && (
            <div className="space-y-2 pt-1">
              {splitData.players.map((p) => (
                <div key={p.id} className="flex items-center justify-between rounded-xl bg-surface-2 px-3.5 py-2.5">
                  <div className="flex items-center gap-2.5">
                    <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand text-xs font-bold text-[#000000]">
                      {(p.name || p.username || "?")[0].toUpperCase()}
                    </div>
                    <div>
                      <p className="text-xs font-bold text-ink">{p.name || p.username}</p>
                      <span className={`text-[10px] font-bold uppercase tracking-wider ${p.status === "PAID" ? "text-brand-deep" : "text-amber-700 dark:text-amber-300"}`}>
                        {p.status}
                      </span>
                    </div>
                  </div>
                  <span className="text-xs font-bold text-ink tabular-nums font-data">₹{p.amount}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {splitLoading && !splitData && (
        <div className="mt-6 flex items-center justify-center rounded-2xl border border-line bg-surface p-4 text-xs text-ink-muted gap-2">
          <Loader2 className="h-4 w-4 animate-spin text-brand" />
          <span>Loading split settlement...</span>
        </div>
      )}

      {/* Action Buttons */}
      <div className="mt-6 space-y-3">
        {booking.turfId && (
          <button
            onClick={handleRebook}
            className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-brand py-3 text-sm font-semibold text-[#000000] hover:bg-brand-hover transition active:scale-95"
          >
            <RefreshCw className="h-4 w-4 stroke-[2.2]" />
            <span>Book This Turf Again</span>
          </button>
        )}

        <div className="grid grid-cols-2 gap-3">
          <button
            onClick={() => router.push(`/bookings/${id}/split`)}
            className="flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-line bg-surface-2 py-3 text-xs sm:text-sm font-semibold text-ink hover:bg-line/40 transition active:scale-95"
          >
            <Users className="h-4 w-4 text-ink-muted" />
            <span>Split Bill</span>
          </button>
          <button
            type="button"
            onClick={async () => {
              try {
                const blob = await bookingService.downloadInvoicePdf(id);
                const url = URL.createObjectURL(blob);
                const link = document.createElement("a");
                link.href = url;
                link.download = `turfzy-invoice-${booking.displayId || id}.pdf`;
                document.body.appendChild(link);
                link.click();
                link.remove();
                window.setTimeout(() => URL.revokeObjectURL(url), 10000);
              } catch (err: unknown) {
                toast(
                  "Invoice Unavailable",
                  "error",
                  (err as { message?: string })?.message ?? "Could not download invoice PDF."
                );
              }
            }}
            className="flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-line bg-surface-2 py-3 text-xs sm:text-sm font-semibold text-ink hover:bg-line/40 transition active:scale-95"
          >
            <FileText className="h-4 w-4 text-ink-muted" />
            <span>Invoice PDF</span>
          </button>
        </div>

        {["PENDING", "CONFIRMED"].includes(booking.bookingStatus) && (
          <button
            onClick={() => setShowCancelModal(true)}
            className="min-h-[44px] w-full rounded-xl border border-error/25 bg-error/10 py-3 text-xs sm:text-sm font-semibold text-error hover:bg-error/15 transition active:scale-95"
          >
            Cancel Booking
          </button>
        )}
      </div>

      {/* Cancel Modal */}
      {showCancelModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 animate-rise">
          <div className="w-full max-w-md rounded-2xl bg-surface p-6 shadow-md border border-line">
            <h2 className="font-heading text-xl font-bold text-ink">Cancel Booking?</h2>
            <div className="mt-4 space-y-3">
              <p className="text-sm text-ink-muted leading-relaxed">
                Are you sure you want to cancel this booking?
              </p>
              <p className="text-sm text-ink-muted leading-relaxed">
                Refund, if applicable, will be processed based on our cancellation policy and the time remaining before your slot.
              </p>
              <div className="text-xs font-medium text-error bg-error/10 border border-error/25 rounded-xl p-3 leading-relaxed">
                Please note: late cancellations may not be eligible for a refund, and repeated late cancellations can temporarily disable the Full Cash payment option.
              </div>
            </div>
            <div className="mt-6 flex flex-col-reverse gap-2.5 sm:flex-row sm:justify-end">
              <button
                disabled={isSubmittingCancel}
                onClick={() => setShowCancelModal(false)}
                className="min-h-[44px] w-full rounded-xl border border-line bg-surface px-4 py-2.5 text-sm font-semibold text-ink hover:bg-canvas sm:w-auto"
              >
                Keep Booking
              </button>
              <button
                disabled={isSubmittingCancel}
                onClick={confirmCancel}
                className="min-h-[44px] w-full rounded-xl bg-error px-5 py-2.5 text-sm font-semibold text-white hover:bg-error/90 transition disabled:opacity-50 sm:w-auto flex items-center justify-center gap-2"
              >
                {isSubmittingCancel ? (
                  <>
                    <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-white/30 border-t-white" />
                    <span>Cancelling…</span>
                  </>
                ) : (
                  "Yes, Cancel"
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
