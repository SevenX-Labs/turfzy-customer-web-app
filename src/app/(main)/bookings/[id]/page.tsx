"use client";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { bookingService, splitService } from "@/services";
import type { Booking } from "@/types/domain";
import { Spinner } from "@/components/ui";
import { useToast } from "@/components/toast";
import {
  ArrowLeft, Calendar, Clock, MapPin, Check, QrCode,
  RefreshCw, FileText, Users, Share2, Download, Loader2,
  Plus, X as XIcon, Info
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
        const total = d.totalCost || booking.amount;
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
        const total = d.totalCost || booking!.amount;
        setSplitData({ totalCost: total, collected, pending: total - collected, settledPercent: total > 0 ? Math.round((collected / total) * 100) : 0, players });
      }
    } catch (e: any) { setSplitError(e.message ?? "Could not add player."); }
    finally { setAddingPlayer(false); }
  };

  const handleRebook = () => { if (booking?.turfId) router.push(`/book-slot?turfId=${booking.turfId}`); };

  if (!booking) return <div className="grid min-h-[60vh] place-items-center">{error ? <p className="text-sm text-red-600 font-bold">{error}</p> : <Spinner />}</div>;

  const qrStatus = getQrStatus(booking);
  const statusColor: Record<string, string> = { PENDING: "bg-amber-100 text-amber-800", CONFIRMED: "bg-green-100 text-green-800", COMPLETED: "bg-blue-100 text-blue-800", CANCELLED: "bg-red-100 text-red-800", NO_SHOW: "bg-zinc-200 text-zinc-700" };
  const sClass = statusColor[booking.bookingStatus] || "bg-zinc-100 text-zinc-700";

  return (
    <div className="mx-auto max-w-lg px-4 pb-14 pt-4 sm:px-6">
      {/* Header */}
      <header className="flex items-center gap-3.5 py-3">
        <button
          onClick={() => router.push("/bookings")}
          aria-label="Back to bookings"
          className="flex h-10 w-10 items-center justify-center rounded-xl border border-zinc-200 bg-white shadow-2xs hover:bg-zinc-50 active:scale-95 transition"
        >
          <ArrowLeft className="h-4 w-4 text-zinc-700" />
        </button>
        <div>
          <span className="inline-block text-[10px] font-black uppercase tracking-widest text-[#193B2A]">
            Booking Pass
          </span>
          <h1 className="text-lg font-black text-zinc-900 truncate max-w-[260px] sm:max-w-md">
            {booking.turf?.name ?? "Booking Details"}
          </h1>
        </div>
      </header>

      {error && (
        <div className="mb-4 flex gap-2.5 rounded-2xl border border-red-200 bg-red-50 p-3.5 text-xs font-bold text-red-700">
          <Info className="h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Ticket Card */}
      <div className="mt-4 shadow-xl shadow-zinc-950/5">
        {/* Ticket Header */}
        <div className="rounded-t-3xl bg-gradient-to-r from-[#10271D] via-[#143324] to-[#193B2A] px-6 pt-6 pb-6 text-white">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-[10px] font-black uppercase tracking-widest text-[#C7F36B]">
                PASS ID
              </p>
              <h2 className="text-2xl font-black text-white tracking-tight">#{booking.displayId}</h2>
            </div>
            <span className={`rounded-full px-3 py-1 text-[10px] font-black uppercase tracking-wider ${sClass}`}>
              {booking.bookingStatus}
            </span>
          </div>
        </div>

        {/* Perforated ticket tear line with circular notches */}
        <div className="relative flex items-center bg-[#10271D]">
          <div className="absolute -left-3 h-6 w-6 rounded-full bg-[#F7F8F4]" />
          <div className="w-full border-t-2 border-dashed border-white/20" />
          <div className="absolute -right-3 h-6 w-6 rounded-full bg-[#F7F8F4]" />
        </div>

        {/* Ticket Body */}
        <div className="rounded-b-3xl bg-[#10271D] px-6 pt-4 pb-7 text-white space-y-4">
          <h3 className="text-xl font-black text-white">{booking.turf?.name ?? "Venue"}</h3>
          
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/10 text-[#C7F36B]">
              <Calendar className="h-4 w-4" />
            </div>
            <div>
              <p className="text-[10px] font-black uppercase tracking-wider text-zinc-400">Date</p>
              <p className="text-sm font-black text-white">{formatDate(booking.bookingDate)}</p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/10 text-[#C7F36B]">
              <Clock className="h-4 w-4" />
            </div>
            <div>
              <p className="text-[10px] font-black uppercase tracking-wider text-zinc-400">Time Slot</p>
              <p className="text-sm font-black text-white">{booking.startTime} - {booking.endTime}</p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/10 text-[#C7F36B]">
              <MapPin className="h-4 w-4" />
            </div>
            <div>
              <p className="text-[10px] font-black uppercase tracking-wider text-zinc-400">Venue Location</p>
              <p className="text-sm font-black text-white truncate max-w-[240px]">
                {[booking.turf?.address, booking.turf?.city].filter(Boolean).join(", ") || "Venue Address"}
              </p>
            </div>
          </div>

          {booking.depositAmount !== undefined && booking.depositAmount > 0 && (
            <div className="flex items-center gap-2 rounded-full bg-white/10 px-3.5 py-1.5 w-fit border border-white/10">
              <Check className="h-3.5 w-3.5 text-[#C7F36B]" />
              <span className="text-xs font-black text-[#C7F36B] uppercase tracking-wide">
                Deposit Paid (₹{booking.depositAmount})
              </span>
            </div>
          )}

          <div className="flex items-center justify-between border-t border-white/10 pt-4 mt-2">
            <div>
              <span className="text-[10px] font-black uppercase tracking-wider text-zinc-400">Total Fare</span>
              <p className="text-3xl font-black text-white">₹{booking.amount}</p>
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
              className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/10 text-[#C7F36B] hover:bg-white/20 transition active:scale-95"
              aria-label="Share booking"
            >
              <Share2 className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>

      {/* QR Code Section */}
      {booking.bookingStatus === "CONFIRMED" && (
        <div className="mt-6 rounded-3xl border border-zinc-200/80 bg-white p-6 shadow-xs text-center space-y-3">
          <div className="flex items-center justify-center gap-2">
            <QrCode className="h-4 w-4 text-[#10271D]" />
            <h3 className="font-black text-zinc-900 text-sm">Venue Check-in QR</h3>
          </div>
          {qrStatus === "UPCOMING" && (
            <div className="space-y-2 py-2">
              <div className="mx-auto flex h-32 w-32 items-center justify-center rounded-2xl bg-zinc-50 border border-dashed border-zinc-200">
                <QrCode className="h-10 w-10 text-zinc-300" />
              </div>
              <p className="text-xs text-zinc-500 font-medium">QR will become active 10 minutes prior to slot start.</p>
            </div>
          )}
          {qrStatus === "ACTIVE" && booking.qrCode && (
            <div className="space-y-2 py-2">
              <div className="mx-auto w-fit rounded-2xl border-2 border-[#10271D] p-3 bg-white shadow-md">
                <img src={booking.qrCode} alt="Check-in QR" className="h-40 w-40" />
              </div>
              <p className="text-xs font-black text-emerald-800">Show this QR at the turf counter to check in.</p>
              {booking.checkInPin && (
                <p className="text-xs text-zinc-500 font-medium">
                  Entry PIN: <span className="font-black text-zinc-900 tracking-widest text-sm">{booking.checkInPin}</span>
                </p>
              )}
            </div>
          )}
          {qrStatus === "ACTIVE" && !booking.qrCode && (
            <div className="space-y-2 py-4">
              <div className="mx-auto flex h-32 w-32 items-center justify-center rounded-2xl bg-zinc-50 border border-zinc-200">
                <Loader2 className="h-7 w-7 animate-spin text-[#10271D]" />
              </div>
              <p className="text-xs text-zinc-500 font-medium">Generating your entrance QR...</p>
            </div>
          )}
          {qrStatus === "EXPIRED" && (
            <div className="space-y-2 py-2">
              <div className="mx-auto flex h-32 w-32 items-center justify-center rounded-2xl bg-zinc-50 border border-zinc-200">
                <QrCode className="h-10 w-10 text-zinc-400" />
              </div>
              <p className="text-xs font-bold text-zinc-500">Slot session expired</p>
            </div>
          )}
        </div>
      )}

      {/* Team Settlement Card */}
      {splitData && (
        <div className="mt-6 rounded-3xl border border-zinc-200/80 bg-white p-5 shadow-xs space-y-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#10271D]/5 text-[#10271D]">
              <Users className="h-5 w-5" />
            </div>
            <div>
              <p className="font-black text-zinc-900 text-sm">Team Bill Split</p>
              <p className="text-xs text-zinc-500 font-medium">{splitData.players.length} players · Total ₹{splitData.totalCost}</p>
            </div>
          </div>
          <div className="flex items-center justify-between text-xs font-bold">
            <span className="text-zinc-500">₹{splitData.collected} SETTLED</span>
            <span className={splitData.settledPercent === 100 ? "text-emerald-700" : "text-[#10271D]"}>
              {splitData.settledPercent}%
            </span>
          </div>
          <div className="h-2 rounded-full bg-zinc-100 overflow-hidden">
            <div className="h-full rounded-full bg-[#10271D] transition-all" style={{ width: `${splitData.settledPercent}%` }} />
          </div>

          {/* Add teammate */}
          <div className="flex gap-2">
            <div className="flex flex-1 items-center gap-2 rounded-xl border border-zinc-200 bg-zinc-50/70 px-4 py-2.5">
              <span className="text-zinc-400 font-bold">@</span>
              <input
                value={splitUsername}
                onChange={(e) => setSplitUsername(e.target.value)}
                placeholder="Teammate username"
                className="flex-1 bg-transparent text-xs font-medium outline-none placeholder:text-zinc-400"
                onKeyDown={(e) => e.key === "Enter" && handleAddPlayer()}
              />
            </div>
            <button
              onClick={handleAddPlayer}
              disabled={addingPlayer || !splitUsername.trim()}
              className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#10271D] text-[#C7F36B] hover:bg-[#193B2A] transition disabled:opacity-50 active:scale-95"
            >
              {addingPlayer ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
            </button>
          </div>
          {splitError && <p className="text-xs text-red-600 font-bold">{splitError}</p>}

          {/* Player list */}
          {splitData.players.length > 0 && (
            <div className="space-y-2 pt-1">
              {splitData.players.map((p) => (
                <div key={p.id} className="flex items-center justify-between rounded-xl border border-zinc-100 bg-zinc-50 px-3.5 py-2.5">
                  <div className="flex items-center gap-2.5">
                    <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#10271D] text-[10px] font-black text-[#C7F36B]">
                      {(p.name || p.username || "?")[0].toUpperCase()}
                    </div>
                    <div>
                      <p className="text-xs font-bold text-zinc-900">{p.name || p.username}</p>
                      <span className={`text-[9px] font-black uppercase tracking-wider ${p.status === "PAID" ? "text-emerald-700" : "text-amber-700"}`}>
                        {p.status}
                      </span>
                    </div>
                  </div>
                  <span className="text-xs font-black text-zinc-900">₹{p.amount}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Action Buttons */}
      <div className="mt-6 space-y-3">
        {booking.turfId && (
          <button
            onClick={handleRebook}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#C7F36B] py-3.5 text-xs font-black uppercase tracking-wider text-[#10271D] shadow-xs hover:bg-[#B8F252] transition active:scale-95"
          >
            <RefreshCw className="h-4 w-4 stroke-[2.5]" />
            <span>Book This Turf Again</span>
          </button>
        )}

        <div className="grid grid-cols-2 gap-3">
          <button
            onClick={() => router.push(`/bookings/${id}/split`)}
            className="flex items-center justify-center gap-2 rounded-xl border border-zinc-200 bg-white py-3 text-xs font-black uppercase tracking-wider text-zinc-800 hover:bg-zinc-50 transition active:scale-95"
          >
            <Users className="h-4 w-4" />
            <span>Split Bill</span>
          </button>
          <a
            href={bookingService.invoicePdfUrl(id)}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center justify-center gap-2 rounded-xl border border-zinc-200 bg-white py-3 text-xs font-black uppercase tracking-wider text-zinc-800 hover:bg-zinc-50 transition active:scale-95"
          >
            <FileText className="h-4 w-4" />
            <span>Invoice PDF</span>
          </a>
        </div>

        {["PENDING", "CONFIRMED"].includes(booking.bookingStatus) && (
          <button
            onClick={() => setShowCancelModal(true)}
            className="w-full rounded-xl border border-red-200 bg-red-50/50 py-3 text-xs font-black uppercase tracking-wider text-red-600 hover:bg-red-100 transition active:scale-95"
          >
            Cancel Booking
          </button>
        )}
      </div>

      {/* Cancel Modal */}
      {showCancelModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs animate-rise">
          <div className="w-full max-w-md rounded-3xl bg-white p-6 shadow-2xl border border-zinc-200">
            <h2 className="text-xl font-black text-zinc-900">Cancel Booking?</h2>
            <div className="mt-4 space-y-3">
              <p className="text-sm text-zinc-600 leading-relaxed font-medium">
                Are you sure you want to cancel this booking?
              </p>
              <p className="text-sm text-zinc-600 leading-relaxed font-medium">
                Refund, if applicable, will be processed based on our cancellation policy and the time remaining before your slot.
              </p>
              <div className="text-xs font-medium text-red-700 bg-red-50 border border-red-200 rounded-xl p-3 leading-relaxed">
                Please note: late cancellations may not be eligible for a refund, and repeated late cancellations can temporarily disable the Full Cash payment option.
              </div>
            </div>
            <div className="mt-6 flex flex-col-reverse gap-2.5 sm:flex-row sm:justify-end">
              <button
                disabled={isSubmittingCancel}
                onClick={() => setShowCancelModal(false)}
                className="w-full rounded-xl border border-zinc-200 bg-white px-4 py-2.5 text-xs font-bold text-zinc-700 hover:bg-zinc-50 sm:w-auto"
              >
                Keep Booking
              </button>
              <button
                disabled={isSubmittingCancel}
                onClick={confirmCancel}
                className="w-full rounded-xl bg-red-600 px-5 py-2.5 text-xs font-black uppercase tracking-wider text-white hover:bg-red-700 transition disabled:opacity-50 sm:w-auto flex items-center justify-center gap-2"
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
