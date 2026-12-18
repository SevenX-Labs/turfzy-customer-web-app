"use client";

import { useSearchParams, useRouter } from "next/navigation";
import { useEffect, useState, useMemo, Suspense } from "react";
import { bookingService, turfService, profileService } from "@/services";
import type { PaymentType, Turf, SlotPricing, ActiveWaitlistClaim, AvailabilityData } from "@/types/domain";
import { WaitlistModal } from "@/components/WaitlistModal";
import { HoldWindowBanner } from "@/components/HoldWindowBanner";
import {
  ArrowLeft,
  Bell,
  Calendar,
  Check,
  CheckCircle2,
  Clock,
  Flame,
  Info,
  Loader2,
  MapPin,
  ShieldCheck,
} from "lucide-react";

type PlatformFeeSlab = {
  id: string;
  minAmount: number;
  maxAmount: number;
  platformFee: number;
  isActive: boolean;
};

function formatTime12h(timeStr: string): string {
  if (!timeStr) return "";
  const [hStr, mStr] = timeStr.split(":");
  const h = Number(hStr);
  const m = Number(mStr);
  if (Number.isNaN(h) || Number.isNaN(m)) return timeStr;
  const period = h >= 12 ? "PM" : "AM";
  const hour12 = h % 12 === 0 ? 12 : h % 12;
  return `${hour12}:${String(m).padStart(2, "0")} ${period}`;
}
function BookSlotInner() {
  const params = useSearchParams();
  const router = useRouter();
  const turfId = params.get("turfId") ?? "";
  const paramDate = params.get("date");
  const paramStartTime = params.get("startTime") || params.get("slot");
  const paramWaitlistClaim = params.get("waitlistClaim") === "true" || params.get("waitlistClaim") === "1";

  const [step, setStep] = useState<"SLOT" | "CHECKOUT">("SLOT");
  const [turf, setTurf] = useState<Turf | null>(null);
  const [userProfile, setUserProfile] = useState<{
    name?: string;
    phone?: string;
    email?: string;
  } | null>(null);

  const [dates, setDates] = useState<
    { isoString: string; dayName: string; dayNum: number; monthName: string }[]
  >([]);
  const [selectedDate, setSelectedDate] = useState("");
  const [availability, setAvailability] = useState<AvailabilityData | null>(null);

  const [startTimes, setStartTimes] = useState<string[]>([]);
  const [endTimes, setEndTimes] = useState<string[]>([]);
  const [selectedStartTime, setSelectedStartTime] = useState<string | null>(null);
  const [selectedEndTime, setSelectedEndTime] = useState<string | null>(null);
  const [sport, setSport] = useState("BOTH");

  // Waitlist & Surge State
  const [activeClaim, setActiveClaim] = useState<ActiveWaitlistClaim | null>(null);
  const [waitlistModalOpen, setWaitlistModalOpen] = useState(false);
  const [waitlistModalSlot, setWaitlistModalSlot] = useState<{
    startTime: string;
    endTime: string;
    waitlistCount: number;
    basePrice: number;
  } | null>(null);
  const [waitlistedSlots, setWaitlistedSlots] = useState<Record<string, number>>({});
  const [isWaitlistClaimActive, setIsWaitlistClaimActive] = useState(paramWaitlistClaim);

  const [slabs, setSlabs] = useState<PlatformFeeSlab[]>([]);
  const [paymentMethod, setPaymentMethod] = useState<PaymentType>("FULL_ONLINE");

  const [loading, setLoading] = useState(true);
  const [slotsLoading, setSlotsLoading] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [nowMs, setNowMs] = useState(() => Date.now());

  useEffect(() => {
    const timer = window.setInterval(() => setNowMs(Date.now()), 60000);
    return () => window.clearInterval(timer);
  }, []);

  // --- Utility functions for hourly slot generation ---
  function generateStartTimes(open: string, close: string) {
    const list: string[] = [];
    const [startH] = open.split(":").map(Number);
    const [endH] = close.split(":").map(Number);

    if (open === close) {
      for (let h = 0; h < 24; h++) {
        list.push(`${h.toString().padStart(2, "0")}:00`);
      }
      return list;
    }

    let current = startH;
    const target = close < open ? endH + 24 : endH;

    while (current < target) {
      const h = current % 24;
      list.push(`${h.toString().padStart(2, "0")}:00`);
      current++;
    }
    return list;
  }

  function generateEndTimes(startStr: string, limitStr: string) {
    const list: string[] = [];
    const [startH] = startStr.split(":").map(Number);
    const [limitH] = limitStr.split(":").map(Number);

    const target = limitStr < startStr ? limitH + 24 : limitH;
    let current = startH + 1;

    while (current <= target) {
      const h = current % 24;
      list.push(`${h.toString().padStart(2, "0")}:00`);
      current++;
    }
    return list;
  }

  function toMinutes(timeStr: string) {
    const [hours, minutes] = timeStr.split(":").map(Number);
    if (Number.isNaN(hours) || Number.isNaN(minutes)) return 0;
    return hours * 60 + minutes;
  }

  // 1. Generate next 7 days & fetch initial turf details/slabs/activeClaim
  useEffect(() => {
    if (!turfId) {
      setError("No turf ID provided in the URL.");
      setLoading(false);
      return;
    }

    const generatedDates = [];
    const daysOfWeek = ["SUN", "MON", "TUE", "WED", "THU", "FRI", "SAT"];
    const months = [
      "Jan",
      "Feb",
      "Mar",
      "Apr",
      "May",
      "Jun",
      "Jul",
      "Aug",
      "Sep",
      "Oct",
      "Nov",
      "Dec",
    ];
    const now = new Date();

    for (let i = 0; i < 7; i++) {
      const d = new Date(now);
      d.setDate(now.getDate() + i);
      const localIso = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(
        d.getDate()
      ).padStart(2, "0")}`;
      generatedDates.push({
        isoString: localIso,
        dayName: daysOfWeek[d.getDay()],
        dayNum: d.getDate(),
        monthName: months[d.getMonth()],
      });
    }

    setDates(generatedDates);
    const initialDate = paramDate && generatedDates.some(d => d.isoString === paramDate)
      ? paramDate
      : generatedDates[0].isoString;
    setSelectedDate(initialDate);

    // Fetch turf details, user profile, active platform fee slabs, and active waitlist claim
    Promise.all([
      turfService.details(turfId),
      profileService.get().catch(() => null),
      bookingService.platformFee().catch(() => null),
      bookingService.activeClaim(turfId).catch(() => null),
    ])
      .then(([turfRes, profileRes, slabsRes, claimRes]) => {
        setTurf(turfRes.data);
        if (profileRes?.data) {
          setUserProfile(profileRes.data);
        }
        if (slabsRes?.data) {
          setSlabs(slabsRes.data as PlatformFeeSlab[]);
        }
        if (claimRes?.data) {
          setActiveClaim(claimRes.data);
          // If param requested waitlist claim or active claim matches today
          if (paramWaitlistClaim || claimRes.data.bookingDate === initialDate) {
            setIsWaitlistClaimActive(true);
            if (claimRes.data.startTime) {
              setSelectedStartTime(claimRes.data.startTime);
            }
          }
        }
      })
      .catch((err) => {
        setError(err.message ?? "Failed to load venue details.");
      })
      .finally(() => {
        setLoading(false);
      });
  }, [turfId]);

  // 2. Fetch slot availability when selected date changes
  useEffect(() => {
    if (!turfId || !selectedDate) return;

    setSlotsLoading(true);
    if (!paramStartTime || selectedStartTime !== paramStartTime) {
      setSelectedStartTime(null);
      setSelectedEndTime(null);
    }

    bookingService
      .availability(turfId, selectedDate)
      .then((res) => {
        const data = res.data;
        setAvailability({
          openTime: data.openTime,
          closeTime: data.closeTime,
          bookedSlots: data.bookedSlots || [],
          clusterOccupancyPercent: data.clusterOccupancyPercent,
          slotPricing: data.slotPricing || [],
          pricing: {
            dayPrice: Number(data.pricing?.dayPrice ?? 0),
            nightPrice: Number(data.pricing?.nightPrice ?? 0),
            nightStartsAt: String(data.pricing?.nightStartsAt ?? "18:00"),
            isWeekend: Boolean(data.pricing?.isWeekend ?? false),
          },
        });

        const open = data.openTime || "06:00";
        const close = data.closeTime || "23:00";
        const times = generateStartTimes(open, close);
        setStartTimes(times);

        if (paramStartTime && times.includes(paramStartTime)) {
          setSelectedStartTime(paramStartTime);
        }
      })
      .catch((err) => {
        setError(err.message ?? "Could not load slot availability.");
      })
      .finally(() => {
        setSlotsLoading(false);
      });
  }, [turfId, selectedDate]);

  // 3. Generate end times when start time selection changes
  useEffect(() => {
    if (!selectedStartTime || !availability) {
      setEndTimes([]);
      setSelectedEndTime(null);
      return;
    }

    const close = availability.closeTime || "23:00";
    const futureBookings = availability.bookedSlots
      .filter((s) => s.startTime > selectedStartTime)
      .sort((a, b) => a.startTime.localeCompare(b.startTime));

    const nextBookedTime =
      futureBookings.length > 0 ? futureBookings[0].startTime : close;

    const ends = generateEndTimes(selectedStartTime, nextBookedTime);
    setEndTimes(ends);
    setSelectedEndTime(ends.length > 0 ? ends[0] : null);
  }, [selectedStartTime, availability]);

  // 4. Default to first payment preference supported by the turf
  useEffect(() => {
    if (turf && step === "CHECKOUT") {
      const prefs = turf.paymentPreferences || [
        "FULL_ONLINE",
        "ADVANCE_PAYMENT",
        "FULL_CASH",
      ];
      if (prefs.includes("FULL_ONLINE")) {
        setPaymentMethod("FULL_ONLINE");
      } else if (prefs.includes("ADVANCE_PAYMENT")) {
        setPaymentMethod("HALF_ONLINE_HALF_CASH");
      } else if (prefs.includes("FULL_CASH")) {
        setPaymentMethod("FULL_CASH");
      }
    }
  }, [turf, step]);

  const getBookingForSlot = (timeStr: string) => {
    if (!availability?.bookedSlots) return null;
    const slotMinutes = toMinutes(timeStr);
    return (
      availability.bookedSlots.find((slot) => {
        return (
          slotMinutes >= toMinutes(slot.startTime) &&
          slotMinutes < toMinutes(slot.endTime)
        );
      }) ?? null
    );
  };

  const isSlotBooked = (timeStr: string) => Boolean(getBookingForSlot(timeStr));

  const isBookingStart = (timeStr: string) => {
    const booking = getBookingForSlot(timeStr);
    return booking ? toMinutes(timeStr) === toMinutes(booking.startTime) : false;
  };

  const isSlotClosedByTime = (timeStr: string) => {
    if (!selectedDate) return false;
    const [slotHour, slotMinute] = timeStr.split(":").map(Number);
    const slotStart = new Date(selectedDate);
    slotStart.setHours(slotHour, slotMinute, 0, 0);

    const today = new Date();
    const localToday = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(
      2,
      "0"
    )}-${String(today.getDate()).padStart(2, "0")}`;
    if (selectedDate !== localToday) return false;

    return slotStart.getTime() <= nowMs;
  };

  const shouldShowSlot = (timeStr: string) => {
    if (selectedDate === "") return true;
    if (isSlotClosedByTime(timeStr)) return false;
    if (isSlotBooked(timeStr)) return isBookingStart(timeStr);
    return true;
  };

  const getSlotState = (timeStr: string) => {
    if (isSlotBooked(timeStr)) return "BOOKED";
    if (isSlotClosedByTime(timeStr)) return "CLOSED";
    return "AVAILABLE";
  };

  const getSlotPricingInfo = (timeStr: string): SlotPricing | null => {
    if (!availability?.slotPricing) return null;
    return availability.slotPricing.find((s) => s.startTime === timeStr) || null;
  };
  const getDurationInMinutes = () => {
    if (!selectedStartTime || !selectedEndTime) return 0;
    const [startH] = selectedStartTime.split(":").map(Number);
    const [endH] = selectedEndTime.split(":").map(Number);
    let diff = endH - startH;
    if (diff < 0) diff += 24;
    return diff * 60;
  };

  const getDurationCompact = () => {
    const mins = getDurationInMinutes();
    if (mins === 0) return "";
    const h = Math.floor(mins / 60);
    const m = mins % 60;
    if (m === 0) return `${h} ${h === 1 ? "hr" : "hrs"}`;
    return `${h}h ${m}m`;
  };

  const pricingBreakdown = useMemo(() => {
    if (!selectedStartTime || !selectedEndTime || !availability) {
      return {
        basePriceTotal: 0,
        finalPriceTotal: 0,
        surgeAmount: 0,
        surgeMultiplier: 1.0,
        badge: null as string | null,
        isWaitlistClaim: false,
      };
    }

    const durationMins = getDurationInMinutes();
    const hours = durationMins / 60;

    // Check if this booking matches an active waitlist claim
    const isWaitlistClaim = Boolean(
      isWaitlistClaimActive ||
      (activeClaim &&
        activeClaim.turfId === turfId &&
        activeClaim.bookingDate === selectedDate &&
        activeClaim.startTime === selectedStartTime)
    );

    // Look for matching slot pricing from backend
    const matchedPricing = availability.slotPricing?.find(
      s => s.startTime === selectedStartTime
    );

    if (matchedPricing) {
      const basePriceTotal = Math.round(matchedPricing.basePrice * hours);
      const finalPriceTotal = Math.round(matchedPricing.finalPrice * hours);
      const surgeAmount = Math.max(0, finalPriceTotal - basePriceTotal);

      return {
        basePriceTotal,
        finalPriceTotal: isWaitlistClaim ? basePriceTotal : finalPriceTotal,
        surgeAmount: isWaitlistClaim ? surgeAmount : (matchedPricing.surgeMultiplier > 1 ? surgeAmount : 0),
        surgeMultiplier: matchedPricing.surgeMultiplier,
        badge: matchedPricing.badge,
        isWaitlistClaim,
      };
    }

    // Fallback to day/night pricing if slotPricing is not present
    const [startH] = selectedStartTime.split(":").map(Number);
    const nightStartH = parseInt(availability.pricing.nightStartsAt.split(":")[0], 10);
    const isNight = startH >= nightStartH;
    const rate = isNight ? availability.pricing.nightPrice : availability.pricing.dayPrice;
    const total = Math.round(rate * hours);

    return {
      basePriceTotal: total,
      finalPriceTotal: total,
      surgeAmount: 0,
      surgeMultiplier: 1.0,
      badge: null,
      isWaitlistClaim,
    };
  }, [selectedStartTime, selectedEndTime, availability, isWaitlistClaimActive, activeClaim, turfId, selectedDate]);

  const groundCharges = pricingBreakdown.finalPriceTotal;

  const getPlatformFee = () => {
    if (groundCharges === 0) return 0;
    const matched = slabs.find(
      (s) => groundCharges >= s.minAmount && groundCharges <= s.maxAmount
    );
    return matched ? matched.platformFee : 49;
  };

  const platformFee = getPlatformFee();
  const totalBookingPrice = groundCharges + platformFee;
  const groundAdvance = Math.round(groundCharges * 0.3);

  const getCheckoutAmounts = () => {
    if (paymentMethod === "FULL_ONLINE") {
      return { onlineNow: totalBookingPrice, payAtVenue: 0 };
    }
    if (paymentMethod === "HALF_ONLINE_HALF_CASH") {
      return {
        onlineNow: groundAdvance + platformFee,
        payAtVenue: groundCharges - groundAdvance,
      };
    }
    return { onlineNow: 0, payAtVenue: totalBookingPrice };
  };

  const { onlineNow, payAtVenue } = getCheckoutAmounts();

  // Open waitlist modal for a booked slot
  const handleOpenWaitlist = (startTimeStr: string) => {
    const pricing = getSlotPricingInfo(startTimeStr);
    const [startH] = startTimeStr.split(":").map(Number);
    const nextH = (startH + 1) % 24;
    const endTimeStr = `${nextH.toString().padStart(2, "0")}:00`;

    setWaitlistModalSlot({
      startTime: startTimeStr,
      endTime: endTimeStr,
      waitlistCount: pricing?.waitlistCount || 0,
      basePrice: pricing?.basePrice || turf?.weekdayDayPrice || 800,
    });
    setWaitlistModalOpen(true);
  };
  const getFormattedDateString = (isoDate: string) => {
    if (!isoDate) return "";
    const matched = dates.find((d) => d.isoString === isoDate);
    if (matched) {
      const titleDay =
        matched.dayName.slice(0, 1) + matched.dayName.slice(1).toLowerCase();
      return `${titleDay}, ${matched.dayNum} ${matched.monthName}`;
    }
    return isoDate;
  };

  const loadRazorpay = () => {
    return new Promise((resolve) => {
      const script = document.createElement("script");
      script.src = "https://checkout.razorpay.com/v1/checkout.js";
      script.onload = () => resolve(true);
      script.onerror = () => resolve(false);
      document.body.appendChild(script);
    });
  };

  const initiatePayment = async () => {
    if (!selectedStartTime || !selectedEndTime || !selectedDate || !turf) return;

    setBusy(true);
    setError("");

    try {
      const body = {
        turfId: turf.id,
        bookingDate: selectedDate,
        startTime: selectedStartTime,
        endTime: selectedEndTime,
        durationMins: getDurationInMinutes(),
        paymentType: paymentMethod,
      };

      if (paymentMethod === "FULL_CASH") {
        const res = await bookingService.quickPayAtTurf(body);
        router.push(`/booking-success?id=${res.data.id}`);
        return;
      }

      const res = await bookingService.create(body);
      const booking = res.data;

      const orderRes = await bookingService.createRazorpayOrder(booking.id);
      const { orderId, amount, currency, keyId } = orderRes.data;

      const scriptLoaded = await loadRazorpay();
      if (!scriptLoaded) {
        throw new Error(
          "Failed to load Razorpay payment SDK. Check your internet connection."
        );
      }

      const options = {
        key: keyId,
        amount,
        currency,
        name: "Turfzy",
        description: `Booking for ${turf.name}`,
        order_id: orderId,
        prefill: {
          name: userProfile?.name || "",
          contact: userProfile?.phone || "",
          email: userProfile?.email || "",
        },
        theme: { color: "#4CD115" },
        handler: async function (response: {
          razorpay_order_id: string;
          razorpay_payment_id: string;
          razorpay_signature: string;
        }) {
          try {
            await bookingService.confirmPayment(booking.id, {
              razorpayOrderId: response.razorpay_order_id,
              razorpayPaymentId: response.razorpay_payment_id,
              razorpaySignature: response.razorpay_signature,
            });
            router.push(`/booking-success?id=${booking.id}`);
          } catch (confirmError: unknown) {
            setError(
              confirmError instanceof Error
                ? confirmError.message
                : "Payment was successful, but confirmation failed. Please contact support."
            );
            setBusy(false);
          }
        },
        modal: {
          ondismiss: async function () {
            await bookingService.failOnlinePayment(booking.id).catch(() => null);
            setError("Payment cancelled. You can try confirming again.");
            setBusy(false);
          },
        },
      };

      const Razorpay = (
        window as unknown as {
          Razorpay: new (options: Record<string, unknown>) => { open: () => void };
        }
      ).Razorpay;
      const rzp = new Razorpay(options);
      rzp.open();
    } catch (caughtError: unknown) {
      setError(
        caughtError instanceof Error
          ? caughtError.message
          : "An error occurred while creating booking."
      );
      setBusy(false);
    }
  };

  const handleBack = () => {
    if (step === "CHECKOUT") {
      setStep("SLOT");
    } else {
      router.push(`/turfs/${turfId}`);
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-[60vh] flex-col items-center justify-center gap-3">
        <Loader2 className="h-8 w-8 animate-spin text-brand" />
        <p className="text-xs font-semibold text-ink-muted">Loading availability...</p>
      </div>
    );
  }

  if (error && !turf) {
    return (
      <div className="mx-auto grid min-h-[60vh] max-w-md place-items-center p-6 text-center">
        <div className="rounded-2xl border border-line bg-surface p-6">
          <h1 className="font-heading text-xl font-bold text-ink">Unable to load turf</h1>
          <p className="mt-2 text-sm text-ink-muted">{error}</p>
          <button
            onClick={() => window.location.reload()}
            className="mt-5 h-11 rounded-xl bg-brand px-5 text-sm font-semibold text-[#000000] hover:bg-brand-hover"
          >
            Try again
          </button>
        </div>
      </div>
    );
  }

  if (!turf) return null;

  const allowedPreferences = turf.paymentPreferences || [
    "FULL_ONLINE",
    "ADVANCE_PAYMENT",
    "FULL_CASH",
  ];

  const isMultiSport =
    turf.sportsType === "BOTH" ||
    Boolean(turf.sportsType?.includes("&")) ||
    Boolean(turf.sportsType?.includes("/")) ||
    Boolean(turf.sportsType?.includes(","));

  const sportLabel =
    sport === "FOOTBALL"
      ? "Football"
      : sport === "CRICKET"
      ? "Cricket"
      : turf.sportsType === "BOTH"
      ? "Football & Cricket"
      : turf.sportsType || "Multi-Sport";

  const thumbnail =
    turf.groundDayUrl ||
    turf.groundNightUrl ||
    turf.images?.[0] ||
    turf.entranceUrl ||
    "/images/turf-fallback.jpg";

  return (
    <div className="mx-auto max-w-3xl px-4 pt-3 pb-44 sm:px-6 sm:pb-40 lg:pb-32">
      {/* 1. MINIMAL STEP HEADER + 2-SEGMENT PROGRESS BAR */}
      <header className="space-y-3 pb-4">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={handleBack}
            aria-label="Back"
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-ink transition-colors hover:bg-surface-2 active:scale-95"
          >
            <ArrowLeft className="h-5 w-5" strokeWidth={1.75} />
          </button>
          <div className="min-w-0 flex-1">
            <h1 className="font-heading text-lg sm:text-xl font-extrabold tracking-tight text-ink truncate">
              {turf.name}
            </h1>
            {(turf.address || turf.city) && (
              <p className="text-xs text-ink-muted truncate">
                {[turf.address, turf.city].filter(Boolean).join(", ")}
              </p>
            )}
          </div>
        </div>

        {/* Crisp 2-Segment Progress Bar */}
        <div className="grid grid-cols-2 gap-2">
          <div>
            <div className="h-1 w-full rounded-full bg-brand" />
            <p className="mt-1.5 text-[11px] font-semibold text-ink">1. Slot</p>
          </div>
          <div>
            <div
              className={`h-1 w-full rounded-full transition-colors ${
                step === "CHECKOUT" ? "bg-brand" : "bg-surface-2"
              }`}
            />
            <p
              className={`mt-1.5 text-[11px] font-semibold ${
                step === "CHECKOUT" ? "text-ink" : "text-ink-muted"
              }`}
            >
              2. Checkout
            </p>
          </div>
        </div>
      </header>

      {/* 10-Minute Hold Window Countdown Banner */}
      {activeClaim && (
        <HoldWindowBanner
          claim={activeClaim}
          onBookNow={() => {
            if (activeClaim.bookingDate) setSelectedDate(activeClaim.bookingDate);
            if (activeClaim.startTime) setSelectedStartTime(activeClaim.startTime);
            if (activeClaim.endTime) setSelectedEndTime(activeClaim.endTime);
            setIsWaitlistClaimActive(true);
            setStep("CHECKOUT");
          }}
          onExpired={() => {
            setActiveClaim(null);
            setIsWaitlistClaimActive(false);
          }}
        />
      )}

      {error && (
        <div className="mb-4 flex items-start gap-2.5 rounded-2xl border border-error/25 bg-error/10 p-3.5 text-xs sm:text-sm font-medium text-error">
          <Info className="h-4 w-4 shrink-0 mt-0.5" strokeWidth={1.75} />
          <span>{error}</span>
        </div>
      )}

      {/* --- STEP 1: SLOT SELECTION --- */}
      {step === "SLOT" && (
        <div className="space-y-6">
          {/* Date Strip */}
          <section>
            <div className="mb-2.5 flex items-center justify-between gap-2">
              <p className="text-xs font-semibold uppercase tracking-wider text-ink-muted">
                Date
              </p>
              {availability?.clusterOccupancyPercent !== undefined &&
                availability.clusterOccupancyPercent > 50 && (
                  <span className="inline-flex items-center gap-1 rounded-full border border-amber-200 bg-amber-50 px-2.5 py-0.5 text-[11px] font-bold text-amber-700">
                    <Flame className="h-3 w-3 text-amber-600" />
                    {Math.round(availability.clusterOccupancyPercent)}% Evening Occupancy
                  </span>
                )}
            </div>
            <div className="scrollbar-none -mx-4 flex gap-2 overflow-x-auto px-4 sm:mx-0 sm:px-0">
              {dates.map((dateObj) => {
                const isSelected = selectedDate === dateObj.isoString;
                return (
                  <button
                    key={dateObj.isoString}
                    type="button"
                    onClick={() => setSelectedDate(dateObj.isoString)}
                    className={`flex min-w-[60px] min-h-[64px] shrink-0 flex-col items-center justify-center rounded-xl border px-3 py-2 transition-transform duration-100 active:scale-[0.96] ${
                      isSelected
                        ? "border-brand bg-brand text-[#000000]"
                        : "border-line bg-surface text-ink hover:border-ink-muted/40"
                    }`}
                  >
                    <span
                      className={`text-[10px] font-bold uppercase tracking-wider ${
                        isSelected ? "text-[#000000]/75" : "text-ink-muted"
                      }`}
                    >
                      {dateObj.dayName}
                    </span>
                    <span className="mt-0.5 font-heading text-lg font-extrabold leading-none tabular-nums">
                      {dateObj.dayNum}
                    </span>
                  </button>
                );
              })}
            </div>
          </section>

          {/* Compact Sport Selector (only when multi-sport) */}
          {isMultiSport && (
            <section>
              <p className="mb-2.5 text-xs font-semibold uppercase tracking-wider text-ink-muted">
                Sport
              </p>
              <div className="scrollbar-none -mx-4 flex items-center gap-2 overflow-x-auto px-4 sm:mx-0 sm:px-0">
                {(
                  [
                    { value: "BOTH", label: "All-Sport" },
                    { value: "FOOTBALL", label: "Football" },
                    { value: "CRICKET", label: "Cricket" },
                  ] as const
                ).map((item) => {
                  const active = sport === item.value;
                  return (
                    <button
                      key={item.value}
                      type="button"
                      onClick={() => setSport(item.value)}
                      className={`min-h-[44px] sm:min-h-[38px] shrink-0 rounded-full px-4 text-xs sm:text-[13px] font-semibold transition-transform duration-100 active:scale-[0.97] ${
                        active
                          ? "bg-brand text-[#000000]"
                          : "border border-line bg-surface text-ink-muted hover:text-ink"
                      }`}
                    >
                      {item.label}
                    </button>
                  );
                })}
              </div>
            </section>
          )}

          {slotsLoading ? (
            <div className="flex flex-col items-center justify-center gap-3 py-14 text-xs font-medium text-ink-muted">
              <Loader2 className="h-6 w-6 animate-spin text-brand" />
              <span>Loading slots...</span>
            </div>
          ) : (
            <>
              {/* Start Time Grid */}
              <section>
                <p className="mb-2.5 text-xs font-semibold uppercase tracking-wider text-ink-muted">
                  Start Time
                </p>
                {startTimes.length === 0 ? (
                  <p className="rounded-2xl border border-line bg-surface p-5 text-center text-sm text-ink-muted">
                    No operating hours defined for this date.
                  </p>
                ) : (
                  <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 md:grid-cols-4">
                    {startTimes.filter(shouldShowSlot).map((time) => {
                      const slotState = getSlotState(time);
                      const isBooked = slotState === "BOOKED";
                      const isClosed = slotState === "CLOSED";
                      const isSelected = selectedStartTime === time;
                      const booking = isBooked ? getBookingForSlot(time) : null;
                      const pricing = getSlotPricingInfo(time);

                      const displayTime = formatTime12h(time);
                      const isSurged = Boolean(
                        pricing &&
                          (pricing.surgeMultiplier > 1.0 ||
                            pricing.finalPrice > pricing.basePrice)
                      );
                      const waitlistPos = waitlistedSlots[time];

                      if (isBooked) {
                        return (
                          <div
                            key={time}
                            className="flex flex-col justify-between rounded-2xl border border-red-200/70 bg-red-50/40 p-3 text-center"
                          >
                            <div>
                              <span className="block text-xs font-bold text-ink-muted line-through">
                                {booking
                                  ? `${formatTime12h(booking.startTime)} – ${formatTime12h(
                                      booking.endTime
                                    )}`
                                  : displayTime}
                              </span>
                              <div className="mt-1 text-[10px] font-bold uppercase text-red-600">
                                Booked
                              </div>
                            </div>

                            <div className="mt-2.5 border-t border-red-100 pt-2">
                              {waitlistPos ? (
                                <div className="flex items-center justify-center gap-1 rounded-xl border border-emerald-200 bg-emerald-50 px-2 py-1.5 text-[10px] font-bold text-emerald-800">
                                  <CheckCircle2 className="h-3 w-3 text-emerald-600" />
                                  <span>Waitlisted (#{waitlistPos})</span>
                                </div>
                              ) : (
                                <div>
                                  <button
                                    type="button"
                                    onClick={() => handleOpenWaitlist(time)}
                                    className="flex w-full items-center justify-center gap-1 rounded-xl bg-amber-500 px-2 py-1.5 text-[11px] font-bold text-[#000000] transition-transform hover:bg-amber-400 active:scale-95"
                                  >
                                    <Bell className="h-3 w-3" />
                                    <span>Join Waitlist</span>
                                  </button>
                                  {pricing && pricing.waitlistCount > 0 && (
                                    <span className="mt-1 block text-[10px] font-semibold text-ink-muted">
                                      {pricing.waitlistCount}{" "}
                                      {pricing.waitlistCount === 1 ? "player" : "players"} waiting
                                    </span>
                                  )}
                                </div>
                              )}
                            </div>
                          </div>
                        );
                      }

                      if (isClosed) {
                        return (
                          <button
                            key={time}
                            type="button"
                            disabled
                            className="min-h-[64px] cursor-not-allowed rounded-xl border border-line bg-surface-2 p-3 text-center text-ink-muted line-through opacity-35"
                          >
                            <span className="block text-xs font-bold">{displayTime}</span>
                            <span className="mt-1 block text-[10px] font-semibold uppercase">
                              Closed
                            </span>
                          </button>
                        );
                      }

                      const finalPrice = pricing
                        ? pricing.finalPrice
                        : turf.weekdayDayPrice || 800;
                      const basePrice = pricing
                        ? pricing.basePrice
                        : turf.weekdayDayPrice || 800;

                      return (
                        <button
                          key={time}
                          type="button"
                          onClick={() => setSelectedStartTime(time)}
                          className={`relative min-h-[64px] rounded-xl border p-3 text-center transition-transform duration-100 active:scale-[0.97] ${
                            isSelected
                              ? "border-brand bg-brand text-[#000000]"
                              : "border-line bg-surface text-ink hover:border-ink-muted/40"
                          }`}
                        >
                          {isSurged && (
                            <span
                              className={`absolute -top-2 right-2 rounded-full px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider ${
                                isSelected
                                  ? "bg-[#111114] text-[#89e900]"
                                  : "bg-amber-500 text-[#000000]"
                              }`}
                            >
                              {pricing?.badge ||
                                `⚡ ${(pricing?.surgeMultiplier ?? 1).toFixed(1)}x`}
                            </span>
                          )}

                          <span className="block text-xs font-bold tabular-nums">
                            {displayTime}
                          </span>

                          <div className="mt-1 flex items-center justify-center gap-1.5 tabular-nums">
                            <span
                              className={`text-sm font-extrabold ${
                                isSelected ? "text-[#000000]" : "text-ink"
                              }`}
                            >
                              ₹{finalPrice}
                            </span>
                            {isSurged && finalPrice > basePrice && (
                              <span
                                className={`text-[10px] font-semibold line-through ${
                                  isSelected ? "text-[#000000]/65" : "text-ink-muted"
                                }`}
                              >
                                ₹{basePrice}
                              </span>
                            )}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                )}
              </section>

              {/* End Time Grid */}
              <section>
                <p className="mb-2.5 text-xs font-semibold uppercase tracking-wider text-ink-muted">
                  End Time
                </p>
                {!selectedStartTime ? (
                  <p className="rounded-2xl border border-line bg-surface p-4 text-center text-xs text-ink-muted">
                    Pick a start time above to choose duration.
                  </p>
                ) : endTimes.length === 0 ? (
                  <p className="rounded-2xl border border-line bg-surface p-4 text-center text-xs text-ink-muted">
                    No further slots available after {formatTime12h(selectedStartTime)}.
                  </p>
                ) : (
                  <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
                    {endTimes.map((time) => {
                      const isSelected = selectedEndTime === time;
                      return (
                        <button
                          key={time}
                          type="button"
                          onClick={() => setSelectedEndTime(time)}
                          className={`min-h-[44px] rounded-xl border px-2 py-2.5 text-center text-xs sm:text-[13px] whitespace-nowrap tabular-nums font-data transition-transform duration-100 active:scale-[0.97] ${
                            isSelected
                              ? "border-brand bg-brand font-semibold text-[#000000]"
                              : "border-line bg-surface font-semibold text-ink hover:border-ink-muted/40"
                          }`}
                        >
                          {formatTime12h(time)}
                        </button>
                      );
                    })}
                  </div>
                )}
              </section>

              {/* Clean Single-Line Duration & Price Pill */}
              {selectedStartTime && selectedEndTime && (
                <div className="flex items-center justify-between gap-2 rounded-2xl border border-line bg-surface px-4 py-3 text-xs sm:text-sm font-semibold text-ink tabular-nums">
                  <span className="truncate">
                    {getDurationCompact()} · {formatTime12h(selectedStartTime)} –{" "}
                    {formatTime12h(selectedEndTime)}
                  </span>
                  <span className="shrink-0 font-heading font-extrabold text-brand">
                    ₹{groundCharges}
                  </span>
                </div>
              )}
            </>
          )}
        </div>
      )}

      {/* --- STEP 2: CHECKOUT & PAYMENT --- */}
      {step === "CHECKOUT" && (
        <div className="space-y-6">
          {/* Compact Booking Ticket Summary */}
          <section className="rounded-2xl border border-line bg-surface p-4">
            <div className="flex items-center gap-3.5">
              <img
                src={thumbnail}
                alt={turf.name}
                onError={(e) => {
                  if (!e.currentTarget.src.includes("/images/turf-fallback.jpg")) {
                    e.currentTarget.src = "/images/turf-fallback.jpg";
                  }
                }}
                className="aspect-square w-16 shrink-0 rounded-xl bg-surface-2 object-cover"
              />

              <div className="min-w-0 flex-1">
                <h2 className="font-heading text-base font-bold text-ink truncate">
                  {turf.name}
                </h2>
                <p className="mt-0.5 flex items-center gap-1 text-xs text-ink-muted truncate">
                  <MapPin className="h-3 w-3 shrink-0" strokeWidth={1.75} />
                  <span className="truncate">
                    {[turf.address, turf.city].filter(Boolean).join(", ")}
                  </span>
                </p>
                <div className="mt-1.5 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs font-medium text-ink tabular-nums">
                  <span className="inline-flex items-center gap-1">
                    <Calendar className="h-3 w-3 text-brand" strokeWidth={1.75} />
                    <span>{getFormattedDateString(selectedDate)}</span>
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Clock className="h-3 w-3 text-brand" strokeWidth={1.75} />
                    <span>
                      {selectedStartTime ? formatTime12h(selectedStartTime) : ""} –{" "}
                      {selectedEndTime ? formatTime12h(selectedEndTime) : ""} (
                      {getDurationCompact()})
                    </span>
                  </span>
                  <span className="text-ink-muted">· {sportLabel}</span>
                </div>
              </div>
            </div>
          </section>

          {/* Apple-Pay-Style Payment Mode Selector */}
          <section className="space-y-2.5">
            <p className="text-xs font-semibold uppercase tracking-wider text-ink-muted">
              Payment Method
            </p>
            <div className="space-y-2.5">
              {allowedPreferences.includes("FULL_ONLINE") && (
                <button
                  type="button"
                  onClick={() => setPaymentMethod("FULL_ONLINE")}
                  className={`flex min-h-[68px] w-full items-center justify-between gap-3 rounded-2xl border p-4 text-left transition-colors active:scale-[0.99] ${
                    paymentMethod === "FULL_ONLINE"
                      ? "border-brand bg-brand-soft"
                      : "border-line bg-surface hover:border-ink-muted/40"
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span
                      className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border transition-colors ${
                        paymentMethod === "FULL_ONLINE"
                          ? "border-brand bg-brand text-[#000000]"
                          : "border-ink-muted/40 bg-transparent"
                      }`}
                    >
                      {paymentMethod === "FULL_ONLINE" && (
                        <Check className="h-3 w-3" strokeWidth={2.5} />
                      )}
                    </span>
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-ink truncate">
                        Pay Full Online
                      </p>
                      <p className="text-xs text-ink-muted truncate">
                        UPI, cards, or netbanking
                      </p>
                    </div>
                  </div>
                  <span className="shrink-0 font-heading text-sm font-extrabold text-ink tabular-nums">
                    ₹{totalBookingPrice}
                  </span>
                </button>
              )}

              {allowedPreferences.includes("ADVANCE_PAYMENT") && (
                <button
                  type="button"
                  onClick={() => setPaymentMethod("HALF_ONLINE_HALF_CASH")}
                  className={`flex min-h-[68px] w-full items-center justify-between gap-3 rounded-2xl border p-4 text-left transition-colors active:scale-[0.99] ${
                    paymentMethod === "HALF_ONLINE_HALF_CASH"
                      ? "border-brand bg-brand-soft"
                      : "border-line bg-surface hover:border-ink-muted/40"
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span
                      className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border transition-colors ${
                        paymentMethod === "HALF_ONLINE_HALF_CASH"
                          ? "border-brand bg-brand text-[#000000]"
                          : "border-ink-muted/40 bg-transparent"
                      }`}
                    >
                      {paymentMethod === "HALF_ONLINE_HALF_CASH" && (
                        <Check className="h-3 w-3" strokeWidth={2.5} />
                      )}
                    </span>
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-ink truncate">
                        Pay Advance Now
                      </p>
                      <p className="text-xs text-ink-muted truncate tabular-nums">
                        ₹{groundCharges - groundAdvance} balance at venue
                      </p>
                    </div>
                  </div>
                  <span className="shrink-0 font-heading text-sm font-extrabold text-ink tabular-nums">
                    ₹{groundAdvance + platformFee}
                  </span>
                </button>
              )}

              {allowedPreferences.includes("FULL_CASH") && (
                <button
                  type="button"
                  onClick={() => setPaymentMethod("FULL_CASH")}
                  className={`flex min-h-[68px] w-full items-center justify-between gap-3 rounded-2xl border p-4 text-left transition-colors active:scale-[0.99] ${
                    paymentMethod === "FULL_CASH"
                      ? "border-brand bg-brand-soft"
                      : "border-line bg-surface hover:border-ink-muted/40"
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span
                      className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border transition-colors ${
                        paymentMethod === "FULL_CASH"
                          ? "border-brand bg-brand text-[#000000]"
                          : "border-ink-muted/40 bg-transparent"
                      }`}
                    >
                      {paymentMethod === "FULL_CASH" && (
                        <Check className="h-3 w-3" strokeWidth={2.5} />
                      )}
                    </span>
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-ink truncate">
                        Pay at Venue
                      </p>
                      <p className="text-xs text-ink-muted truncate tabular-nums">
                        Pay ₹{totalBookingPrice} on arrival
                      </p>
                    </div>
                  </div>
                  <span className="shrink-0 font-heading text-sm font-extrabold text-ink tabular-nums">
                    ₹0
                  </span>
                </button>
              )}
            </div>
          </section>

          {/* Itemized Bill Breakdown */}
          <section className="space-y-2.5">
            <p className="text-xs font-semibold uppercase tracking-wider text-ink-muted">
              Bill Summary
            </p>
            <div className="rounded-2xl border border-line bg-surface p-4 sm:p-5 space-y-3">
              <div className="flex items-center justify-between text-xs sm:text-sm">
                <span className="text-ink-muted">
                  Slot Base Rate ({getDurationCompact()})
                </span>
                <span className="font-semibold text-ink tabular-nums">
                  ₹{pricingBreakdown.basePriceTotal}
                </span>
              </div>

              {pricingBreakdown.isWaitlistClaim ? (
                <div className="flex items-center justify-between rounded-xl border border-emerald-200 bg-emerald-50/80 p-2.5 text-xs font-bold text-emerald-700">
                  <span className="flex items-center gap-1.5">
                    <ShieldCheck className="h-4 w-4 text-emerald-600" />
                    Waitlist Priority Benefit (Surge Bypassed)
                  </span>
                  <span className="tabular-nums">-₹{pricingBreakdown.surgeAmount}</span>
                </div>
              ) : pricingBreakdown.surgeAmount > 0 ? (
                <div className="flex items-center justify-between rounded-xl border border-amber-200 bg-amber-50/80 p-2.5 text-xs font-bold text-amber-700">
                  <span className="flex items-center gap-1.5">
                    <Flame className="h-4 w-4 text-amber-600" />
                    Live Peak Surge ({(pricingBreakdown.surgeMultiplier ?? 1).toFixed(1)}x)
                  </span>
                  <span className="tabular-nums">+₹{pricingBreakdown.surgeAmount}</span>
                </div>
              ) : null}

              <div className="flex items-center justify-between text-xs sm:text-sm">
                <span className="text-ink-muted">Ground Charges</span>
                <span className="font-semibold text-ink tabular-nums">
                  ₹{groundCharges}
                </span>
              </div>

              {platformFee > 0 && (
                <div className="flex items-center justify-between text-xs sm:text-sm">
                  <span className="text-ink-muted">Platform Fee</span>
                  <span className="font-semibold text-ink tabular-nums">
                    ₹{platformFee}
                  </span>
                </div>
              )}

              <div className="border-t border-line pt-3 flex items-center justify-between">
                <span className="text-sm font-bold text-ink">Total Due Now</span>
                <span className="font-heading text-lg font-extrabold text-ink tabular-nums">
                  ₹{onlineNow}
                </span>
              </div>

              {payAtVenue > 0 && (
                <div className="flex items-center justify-between text-xs sm:text-sm">
                  <span className="text-ink-muted">Balance at Venue</span>
                  <span className="font-semibold text-ink tabular-nums">
                    ₹{payAtVenue}
                  </span>
                </div>
              )}
            </div>
          </section>
        </div>
      )}

      {/* STICKY BOTTOM ACTION BAR */}
      <footer className="fixed bottom-[calc(3.5rem+env(safe-area-inset-bottom,0px))] lg:bottom-0 left-0 right-0 lg:left-[260px] z-30 border-t border-line bg-surface/98 px-4 py-3 sm:px-6 lg:pb-safe">
        <div className="mx-auto flex max-w-3xl items-center justify-between gap-3">
          <div>
            <p className="text-[11px] font-medium text-ink-muted">
              {step === "SLOT" ? "Ground Charge" : "Due Now"}
            </p>
            <p className="font-heading text-xl sm:text-2xl font-extrabold text-ink tabular-nums">
              ₹{step === "SLOT" ? groundCharges : onlineNow}
            </p>
          </div>

          {step === "SLOT" ? (
            <button
              type="button"
              disabled={!selectedStartTime || !selectedEndTime}
              onClick={() => setStep("CHECKOUT")}
              className="inline-flex h-11 min-w-[132px] items-center justify-center rounded-xl bg-brand px-6 text-sm font-semibold text-[#000000] transition-transform duration-100 hover:bg-brand-hover active:scale-95 disabled:cursor-not-allowed disabled:bg-surface-2 disabled:text-ink-muted/50 disabled:border disabled:border-line"
            >
              {selectedStartTime && selectedEndTime ? "Continue" : "Select Slot"}
            </button>
          ) : (
            <button
              type="button"
              disabled={busy}
              onClick={initiatePayment}
              className="inline-flex h-11 min-w-[152px] items-center justify-center gap-2 rounded-xl bg-brand px-6 text-sm font-semibold text-[#000000] transition-transform duration-100 hover:bg-brand-hover active:scale-95 disabled:opacity-50"
            >
              {busy ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin text-[#000000]" />
                  <span>Processing...</span>
                </>
              ) : (
                <span>
                  {onlineNow === 0 ? "Confirm Booking" : `Pay ₹${onlineNow}`}
                </span>
              )}
            </button>
          )}
        </div>
      </footer>

      {/* Waitlist Modal */}
      {waitlistModalSlot && (
        <WaitlistModal
          isOpen={waitlistModalOpen}
          onClose={() => setWaitlistModalOpen(false)}
          turfId={turfId}
          turfName={turf.name}
          date={selectedDate}
          formattedDate={getFormattedDateString(selectedDate)}
          startTime={waitlistModalSlot.startTime}
          endTime={waitlistModalSlot.endTime}
          waitlistCount={waitlistModalSlot.waitlistCount}
          basePrice={waitlistModalSlot.basePrice}
          onSuccess={(position) => {
            setWaitlistedSlots((prev) => ({
              ...prev,
              [waitlistModalSlot.startTime]: position,
            }));
          }}
        />
      )}
    </div>
  );
}

export default function BookSlotPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-[60vh] flex-col items-center justify-center gap-3">
          <Loader2 className="h-8 w-8 animate-spin text-brand" />
          <p className="text-xs font-semibold text-ink-muted">Loading booking...</p>
        </div>
      }
    >
      <BookSlotInner />
    </Suspense>
  );
}
