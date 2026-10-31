"use client";

import { useSearchParams, useRouter } from "next/navigation";
import { useEffect, useState, Suspense } from "react";
import { bookingService, turfService, profileService } from "@/services";
import type { PaymentType, Turf } from "@/types/domain";
import {
  ArrowLeft,
  Calendar,
  Clock,
  Smartphone,
  Banknote,
  IndianRupee,
  Info,
  MapPin,
  ArrowRight,
  Loader2
} from "lucide-react";

// Platform fee slab type definition
type PlatformFeeSlab = {
  id: string;
  minAmount: number;
  maxAmount: number;
  platformFee: number;
  isActive: boolean;
};

type AvailabilityResponse = {
  openTime: string;
  closeTime: string;
  bookedSlots: { startTime: string; endTime: string; isExpired?: boolean }[];
  pricing: {
    dayPrice: number;
    nightPrice: number;
    nightStartsAt: string;
    isWeekend: boolean;
  };
};

// Main interactive booking component
function BookSlotInner() {
  const params = useSearchParams();
  const router = useRouter();
  const turfId = params.get("turfId") ?? "";

  // Core state variables
  const [step, setStep] = useState<"SLOT" | "CHECKOUT">("SLOT");
  const [turf, setTurf] = useState<Turf | null>(null);
  const [userProfile, setUserProfile] = useState<{ name?: string; phone?: string; email?: string } | null>(null);
  
  // Date and slot selection states
  const [dates, setDates] = useState<{ isoString: string; dayName: string; dayNum: number; monthName: string }[]>([]);
  const [selectedDate, setSelectedDate] = useState("");
  const [availability, setAvailability] = useState<AvailabilityResponse | null>(null);
  
  const [startTimes, setStartTimes] = useState<string[]>([]);
  const [endTimes, setEndTimes] = useState<string[]>([]);
  const [selectedStartTime, setSelectedStartTime] = useState<string | null>(null);
  const [selectedEndTime, setSelectedEndTime] = useState<string | null>(null);
  const [sport, setSport] = useState("BOTH");
  
  // Platform fee slabs
  const [slabs, setSlabs] = useState<PlatformFeeSlab[]>([]);

  // Checkout payment selection
  const [paymentMethod, setPaymentMethod] = useState<PaymentType>("FULL_ONLINE");

  // Loading/Error states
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

  // 1. Generate next 7 days & fetch initial turf details/slabs
  useEffect(() => {
    if (!turfId) {
      setError("No turf ID provided in the URL.");
      setLoading(false);
      return;
    }

    // Generate date array
    const generatedDates = [];
    const daysOfWeek = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
    const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
    const now = new Date();

    for (let i = 0; i < 7; i++) {
      const d = new Date(now);
      d.setDate(now.getDate() + i);
      generatedDates.push({
        isoString: d.toISOString().slice(0, 10),
        dayName: daysOfWeek[d.getDay()],
        dayNum: d.getDate(),
        monthName: months[d.getMonth()]
      });
    }

    setDates(generatedDates);
    setSelectedDate(generatedDates[0].isoString);

    // Fetch turf details, user profile, and active platform fee slabs
    Promise.all([
      turfService.details(turfId),
      profileService.get().catch(() => null),
      bookingService.platformFee().catch(() => null)
    ])
      .then(([turfRes, profileRes, slabsRes]) => {
        setTurf(turfRes.data);
        if (profileRes?.data) {
          setUserProfile(profileRes.data);
        }
        if (slabsRes?.data) {
          setSlabs(slabsRes.data as PlatformFeeSlab[]);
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
    // Reset selected slots when switching days
    setSelectedStartTime(null);
    setSelectedEndTime(null);

    bookingService.availability(turfId, selectedDate)
      .then((res) => {
        const data = res.data as AvailabilityResponse;
        setAvailability({
          openTime: data.openTime,
          closeTime: data.closeTime,
          bookedSlots: data.bookedSlots || [],
          pricing: {
            dayPrice: Number(data.pricing?.dayPrice ?? 0),
            nightPrice: Number(data.pricing?.nightPrice ?? 0),
            nightStartsAt: String(data.pricing?.nightStartsAt ?? "18:00"),
            isWeekend: Boolean(data.pricing?.isWeekend ?? false)
          }
        });
        
        // Generate list of hourly slot start times
        const open = data.openTime || "06:00";
        const close = data.closeTime || "23:00";
        const times = generateStartTimes(open, close);
        setStartTimes(times);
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

    // Find the first booked/disabled slot that starts AFTER the selected start time
    const futureBookings = availability.bookedSlots
      .filter(s => s.startTime > selectedStartTime)
      .sort((a, b) => a.startTime.localeCompare(b.startTime));
    
    const nextBookedTime = futureBookings.length > 0 ? futureBookings[0].startTime : close;
    
    // Generate end times from (start + 1 hour) up to the next booked time boundary
    const ends = generateEndTimes(selectedStartTime, nextBookedTime);
    setEndTimes(ends);
    
    // Auto-select the first end time (+1 hour)
    if (ends.length > 0) {
      setSelectedEndTime(ends[0]);
    } else {
      setSelectedEndTime(null);
    }
  }, [selectedStartTime, availability]);

  // 4. Default to first payment preference supported by the turf
  useEffect(() => {
    if (turf && step === "CHECKOUT") {
      const prefs = turf.paymentPreferences || ["FULL_ONLINE", "ADVANCE_PAYMENT", "FULL_CASH"];
      if (prefs.includes("FULL_ONLINE")) {
        setPaymentMethod("FULL_ONLINE");
      } else if (prefs.includes("ADVANCE_PAYMENT")) {
        setPaymentMethod("HALF_ONLINE_HALF_CASH");
      } else if (prefs.includes("FULL_CASH")) {
        setPaymentMethod("FULL_CASH");
      }
    }
  }, [turf, step]);

  const isSlotBooked = (timeStr: string) => {
    return Boolean(getBookingForSlot(timeStr));
  };

  const getBookingForSlot = (timeStr: string) => {
    if (!availability?.bookedSlots) return null;
    const slotMinutes = toMinutes(timeStr);
    return availability.bookedSlots.find((slot) => {
      return slotMinutes >= toMinutes(slot.startTime) && slotMinutes < toMinutes(slot.endTime);
    }) ?? null;
  };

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
    const localToday = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}-${String(today.getDate()).padStart(2, "0")}`;
    const isToday = selectedDate === localToday;

    if (!isToday) return false;

    // Once the slot start time has passed, treat it as closed.
    return slotStart.getTime() <= nowMs;
  };

  const shouldShowSlot = (timeStr: string) => {
    if (selectedDate === "") return true;
    // Expired times are never shown, even if an old booking exists for them.
    if (isSlotClosedByTime(timeStr)) return false;
    if (isSlotBooked(timeStr)) return isBookingStart(timeStr);
    return true;
  };

  const getSlotState = (timeStr: string) => {
    if (isSlotBooked(timeStr)) return "BOOKED";
    if (isSlotClosedByTime(timeStr)) return "CLOSED";
    return "AVAILABLE";
  };

  // --- Duration & Price Computations ---
  const getDurationInMinutes = () => {
    if (!selectedStartTime || !selectedEndTime) return 0;
    const [startH] = selectedStartTime.split(":").map(Number);
    const [endH] = selectedEndTime.split(":").map(Number);
    let diff = endH - startH;
    if (diff < 0) diff += 24;
    return diff * 60;
  };

  const getDurationString = () => {
    const mins = getDurationInMinutes();
    if (mins === 0) return "Not selected";
    const h = Math.floor(mins / 60);
    const m = mins % 60;
    return `${h}h ${m}m`;
  };

  const calculateGroundCharges = () => {
    if (!selectedStartTime || !selectedEndTime || !availability) return 0;
    const durationMins = getDurationInMinutes();
    const [startH] = selectedStartTime.split(":").map(Number);
    const nightStartH = parseInt(availability.pricing.nightStartsAt.split(":")[0], 10);
    
    const isNight = startH >= nightStartH;
    const isWeekend = availability.pricing.isWeekend;

    let rate = 0;
    if (isWeekend) {
      rate = isNight ? availability.pricing.nightPrice : availability.pricing.dayPrice;
    } else {
      rate = isNight ? availability.pricing.nightPrice : availability.pricing.dayPrice;
    }

    return Math.round(rate * (durationMins / 60));
  };

  const groundCharges = calculateGroundCharges();

  // Retrieve active platform fee based on the matching slab range
  const getPlatformFee = () => {
    if (groundCharges === 0) return 0;
    const matched = slabs.find(
      (s) => groundCharges >= s.minAmount && groundCharges <= s.maxAmount
    );
    return matched ? matched.platformFee : 49; // Default to 49 if no slab matches
  };

  const platformFee = getPlatformFee();
  const totalBookingPrice = groundCharges + platformFee;

  // Split configurations (fixed 30% advance on ground charge + 100% platform fee)
  const groundAdvance = Math.round(groundCharges * 0.3);
  
  const getCheckoutAmounts = () => {
    if (paymentMethod === "FULL_ONLINE") {
      return {
        onlineNow: totalBookingPrice,
        payAtVenue: 0
      };
    } else if (paymentMethod === "HALF_ONLINE_HALF_CASH") {
      return {
        onlineNow: groundAdvance + platformFee,
        payAtVenue: groundCharges - groundAdvance
      };
    } else {
      // FULL_CASH
      return {
        onlineNow: 0,
        payAtVenue: totalBookingPrice
      };
    }
  };

  const { onlineNow, payAtVenue } = getCheckoutAmounts();

  // Helper: Format date string for displaying in summary
  const getFormattedDateString = (isoDate: string) => {
    if (!isoDate) return "";
    const matched = dates.find(d => d.isoString === isoDate);
    if (matched) {
      return `${matched.dayName}, ${matched.dayNum} ${matched.monthName}`;
    }
    return isoDate;
  };

  // --- Dynamic Razorpay SDK Loading & Order Checkout ---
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
        paymentType: paymentMethod
      };

      // 1. If Pay at Turf (FULL_CASH), confirm booking immediately
      if (paymentMethod === "FULL_CASH") {
        const res = await bookingService.quickPayAtTurf(body);
        router.push(`/booking-success?id=${res.data.id}`);
        return;
      }

      // 2. Otherwise (FULL_ONLINE or HALF_ONLINE_HALF_CASH), load online flow
      const res = await bookingService.create(body);
      const booking = res.data;

      // Create Razorpay Order
      const orderRes = await bookingService.createRazorpayOrder(booking.id);
      const { orderId, amount, currency, keyId } = orderRes.data;

      // Load SDK
      const scriptLoaded = await loadRazorpay();
      if (!scriptLoaded) {
        throw new Error("Failed to load Razorpay payment SDK. Check your internet connection.");
      }

      const options = {
        key: keyId,
        amount: amount,
        currency: currency,
        name: "Turfzy",
        description: `Booking for ${turf.name}`,
        order_id: orderId,
        prefill: {
          name: userProfile?.name || "",
          contact: userProfile?.phone || "",
          email: userProfile?.email || ""
        },
        theme: {
          color: "#84cc16"
        },
        handler: async function (response: { razorpay_order_id: string; razorpay_payment_id: string; razorpay_signature: string }) {
          try {
            await bookingService.confirmPayment(booking.id, {
              razorpayOrderId: response.razorpay_order_id,
              razorpayPaymentId: response.razorpay_payment_id,
              razorpaySignature: response.razorpay_signature
            });
            router.push(`/booking-success?id=${booking.id}`);
          } catch (confirmError: unknown) {
            setError(confirmError instanceof Error ? confirmError.message : "Payment was successful, but confirmation failed. Please contact support.");
            setBusy(false);
          }
        },
        modal: {
          ondismiss: async function () {
            await bookingService.failOnlinePayment(booking.id).catch(() => null);
            setError("Payment cancelled. You can try confirming again.");
            setBusy(false);
          }
        }
      };

      const Razorpay = (window as unknown as {
        Razorpay: new (options: Record<string, unknown>) => { open: () => void };
      }).Razorpay;
      const rzp = new Razorpay(options);
      rzp.open();
    } catch (caughtError: unknown) {
      setError(caughtError instanceof Error ? caughtError.message : "An error occurred while creating booking.");
      setBusy(false);
    }
  };

  // Back button handling
  const handleBack = () => {
    if (step === "CHECKOUT") {
      setStep("SLOT");
    } else {
      router.push(`/turfs/${turfId}`);
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-[60vh] flex-col items-center justify-center gap-4">
        <Loader2 className="h-10 w-10 animate-spin text-lime-500" />
        <p className="text-sm font-semibold text-zinc-500">Loading booking setup...</p>
      </div>
    );
  }

  if (error && !turf) {
    return (
      <div className="mx-auto grid min-h-[60vh] max-w-lg place-items-center p-6 text-center">
        <div className="rounded-3xl border border-zinc-200 bg-white p-8 shadow-sm">
          <p className="text-4xl">⚠️</p>
          <h1 className="mt-4 text-2xl font-black text-zinc-900">Setup Error</h1>
          <p className="mt-2 text-sm leading-6 text-zinc-500">{error}</p>
          <button
            onClick={() => window.location.reload()}
            className="mt-6 rounded-2xl bg-lime-400 px-5 py-3 text-sm font-bold text-zinc-950 hover:bg-lime-300"
          >
            Try again
          </button>
        </div>
      </div>
    );
  }

  if (!turf) return null;

  // Retrieve payment preferences configured for this turf
  const allowedPreferences = turf.paymentPreferences || ["FULL_ONLINE", "ADVANCE_PAYMENT", "FULL_CASH"];

  return (
    <div className="mx-auto max-w-3xl px-4 py-5 pb-32 sm:px-6 sm:pb-36">
      {/* 1. Header Toolbar */}
      <header className="flex items-center gap-3.5 py-3">
        <button
          onClick={handleBack}
          aria-label="Back"
          className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#E5E7E3] bg-white shadow-2xs hover:bg-[#F7F8F6] active:scale-95 transition"
        >
          <ArrowLeft className="h-4 w-4 text-[#1C1C1C]" />
        </button>
        <div>
          <span className="inline-block text-xs font-semibold text-[#174E36]">
            {step === "SLOT" ? "Step 1: Select Slots" : "Step 2: Checkout"}
          </span>
          <h1 className="font-heading text-xl sm:text-2xl font-bold tracking-tight text-[#1C1C1C]">
            {step === "SLOT" ? turf.name : "Booking Confirmation"}
          </h1>
        </div>
      </header>

      {error && (
        <div className="mb-6 flex gap-3 rounded-2xl border border-red-200 bg-red-50 p-4 text-xs sm:text-sm font-semibold text-red-700">
          <Info className="h-5 w-5 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* --- STEP 1: SLOT SELECTION --- */}
      {step === "SLOT" && (
        <div className="space-y-6 mt-2">
          {/* Horizontal Date Picker */}
          <div>
            <div className="flex items-center justify-between mb-3">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#525252]">
                Select Date
              </p>
              <span className="text-xs font-medium text-[#525252]">7-Day Schedule</span>
            </div>
            <div className="flex gap-2.5 overflow-x-auto pb-2 scrollbar-none">
              {dates.map((dateObj) => {
                const isSelected = selectedDate === dateObj.isoString;
                return (
                  <button
                    key={dateObj.isoString}
                    onClick={() => setSelectedDate(dateObj.isoString)}
                    className={`flex flex-col items-center justify-center min-w-[72px] h-[86px] rounded-2xl border transition-all duration-150 ${
                      isSelected
                        ? "bg-[#174E36] border-[#174E36] text-white font-bold shadow-md"
                        : "bg-white border-[#E5E7E3] text-[#1C1C1C] hover:border-[#174E36]/40 font-semibold"
                    }`}
                  >
                    <span className="text-xs uppercase tracking-wide opacity-80">{dateObj.dayName}</span>
                    <span className="text-xl mt-0.5 font-bold tabular-nums font-data">{dateObj.dayNum}</span>
                    <span className="text-xs mt-0.5 opacity-80 font-medium">{dateObj.monthName}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {slotsLoading ? (
            <div className="py-16 text-center text-xs font-medium text-[#525252] flex flex-col items-center justify-center gap-3">
              <Loader2 className="h-6 w-6 animate-spin text-[#174E36]" />
              <span>Fetching available slots for {selectedDate}...</span>
            </div>
          ) : (
            <>
              {/* Start Time Grid */}
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-[#525252] mb-3">
                  Start Time
                </p>
                {startTimes.length === 0 ? (
                  <p className="text-sm text-[#525252] bg-white p-5 rounded-2xl border border-[#E5E7E3] text-center">
                    No operating hours defined for this date.
                  </p>
                ) : (
                  <div className="grid grid-cols-3 gap-2.5 sm:grid-cols-4">
                    {startTimes.filter(shouldShowSlot).map((time) => {
                      const slotState = getSlotState(time);
                      const isBooked = slotState === "BOOKED";
                      const isClosed = slotState === "CLOSED";
                      const isSelected = selectedStartTime === time;
                      const booking = isBooked ? getBookingForSlot(time) : null;
                      const displayTime = booking
                        ? `${booking.startTime} - ${booking.endTime}`
                        : time;
                      return (
                        <button
                          key={time}
                          disabled={isBooked || isClosed}
                          onClick={() => setSelectedStartTime(time)}
                          className={`py-3 px-3 rounded-2xl border text-center text-sm transition-all duration-150 ${
                            isSelected
                              ? "bg-[#174E36] border-[#174E36] text-white font-bold shadow-md ring-2 ring-[#EAF7E3]"
                              : isBooked
                              ? "bg-rose-50/70 border-rose-200 text-rose-700 cursor-not-allowed opacity-80"
                              : isClosed
                              ? "bg-zinc-100 border-[#E5E7E3] text-[#525252]/60 cursor-not-allowed"
                              : "bg-white border-[#E5E7E3] text-[#1C1C1C] font-semibold hover:border-[#174E36]/40 hover:shadow-2xs active:scale-95"
                          }`}
                        >
                          <span className={`block leading-none tabular-nums font-data ${booking ? "line-through decoration-rose-500" : ""}`}>
                            {displayTime}
                          </span>
                          <span className={`mt-1.5 block text-xs font-semibold ${
                            isSelected
                              ? "text-white/80"
                              : isBooked
                              ? "text-rose-600"
                              : isClosed
                              ? "text-[#525252]/60"
                              : "text-[#16803C]"
                          }`}>
                            {isBooked ? "Booked" : isClosed ? "Passed" : "Open"}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* End Time Grid */}
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-[#525252] mb-3">
                  End Time
                </p>
                {!selectedStartTime ? (
                  <p className="text-xs font-medium text-[#525252] bg-white border border-dashed border-[#E5E7E3] rounded-2xl p-5 text-center">
                    Select a start time above to unlock duration &amp; end times.
                  </p>
                ) : endTimes.length === 0 ? (
                  <p className="text-xs font-medium text-[#525252] bg-white p-5 rounded-2xl border border-[#E5E7E3] text-center">
                    No further slots available after {selectedStartTime}.
                  </p>
                ) : (
                  <div className="grid grid-cols-3 gap-2.5 sm:grid-cols-4">
                    {endTimes.map((time) => {
                      const isSelected = selectedEndTime === time;
                      return (
                        <button
                          key={time}
                          onClick={() => setSelectedEndTime(time)}
                          className={`py-3 px-3 rounded-2xl border text-center text-sm transition-all duration-150 ${
                            isSelected
                              ? "bg-[#174E36] border-[#174E36] text-white font-bold shadow-md ring-2 ring-[#EAF7E3]"
                              : "bg-white border-[#E5E7E3] text-[#1C1C1C] font-semibold hover:border-[#174E36]/40 hover:shadow-2xs active:scale-95"
                          }`}
                        >
                          <span className="block leading-none tabular-nums font-data">{time}</span>
                          <span className={`mt-1 block text-xs font-semibold ${isSelected ? "text-white/80" : "text-[#525252]"}`}>
                            End
                          </span>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Duration Display */}
              {selectedStartTime && selectedEndTime && (
                <div className="bg-white border border-[#E5E7E3] rounded-2xl px-5 py-4 flex justify-between items-center text-sm shadow-2xs">
                  <span className="font-semibold text-[#525252] text-xs">Duration</span>
                  <span className="font-bold text-[#1C1C1C] tabular-nums font-data">{getDurationString()}</span>
                </div>
              )}

              {/* Select Sport */}
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-[#525252] mb-3">
                  Selected Sport
                </p>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setSport("BOTH")}
                    className="bg-[#174E36] border border-[#174E36] text-white font-semibold py-2.5 px-5 rounded-xl text-xs shadow-xs"
                  >
                    ⚽ All-Sport / Turf
                  </button>
                </div>
              </div>

              {/* Booking Summary Card */}
              <div className="bg-white rounded-3xl border border-[#E5E7E3] p-6 shadow-xs space-y-3.5">
                <p className="text-xs font-semibold uppercase tracking-wider text-[#525252] pb-2 border-b border-[#E5E7E3]/60">
                  Slot Summary
                </p>
                <div className="space-y-2.5 text-xs sm:text-sm">
                  <div className="flex justify-between items-center">
                    <span className="text-[#525252] font-medium">Venue</span>
                    <span className="text-[#1C1C1C] font-bold">{turf.name}</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-[#525252] font-medium">Date</span>
                    <span className="text-[#1C1C1C] font-bold">{getFormattedDateString(selectedDate)}</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-[#525252] font-medium">Slot Time</span>
                    <span className="text-[#1C1C1C] font-bold tabular-nums font-data">
                      {selectedStartTime && selectedEndTime
                        ? `${selectedStartTime} - ${selectedEndTime}`
                        : "Please select start and end time"}
                    </span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-[#525252] font-medium">Total Duration</span>
                    <span className="text-[#1C1C1C] font-bold tabular-nums font-data">{getDurationString()}</span>
                  </div>
                </div>

                <div className="flex justify-between items-center pt-3.5 border-t border-[#E5E7E3]/60 mt-2">
                  <span className="text-[#1C1C1C] text-sm font-bold">Ground charges</span>
                  <span className="text-2xl font-extrabold text-[#174E36] tabular-nums font-data">₹{groundCharges}</span>
                </div>
              </div>
            </>
          )}
        </div>
      )}

      {/* --- STEP 2: CHECKOUT CONFIRMATION --- */}
      {step === "CHECKOUT" && (
        <div className="space-y-6 mt-2">
          {/* Booking Summary Header Card */}
          <div className="bg-white border border-[#E5E7E3] rounded-3xl p-6 shadow-xs space-y-4">
            <div>
              <span className="rounded-full bg-[#EAF7E3] px-2.5 py-0.5 text-xs font-bold text-[#174E36]">
                Venue Selected
              </span>
              <h2 className="mt-2 font-heading text-xl font-bold text-[#1C1C1C]">{turf.name}</h2>
              <p className="text-xs text-[#525252] mt-1 flex items-center gap-1 font-medium">
                <MapPin className="h-3.5 w-3.5 text-[#174E36] shrink-0" />
                <span>{[turf.address, turf.city].filter(Boolean).join(", ")}</span>
              </p>
            </div>
            
            <div className="flex flex-wrap gap-4 pt-3.5 border-t border-[#E5E7E3]/60 text-xs sm:text-sm font-semibold text-[#1C1C1C]">
              <div className="flex items-center gap-2">
                <Calendar className="h-4 w-4 text-[#174E36]" />
                <span>{getFormattedDateString(selectedDate)}</span>
              </div>
              <div className="flex items-center gap-2 tabular-nums font-data">
                <Clock className="h-4 w-4 text-[#174E36]" />
                <span>{selectedStartTime} - {selectedEndTime} ({getDurationString()})</span>
              </div>
            </div>
          </div>

          {/* Payment Method Selector */}
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-[#525252] mb-3">
              Choose Payment Method
            </p>
            <div className="space-y-3">
              {/* Option 1: Full Online Payment */}
              {allowedPreferences.includes("FULL_ONLINE") && (
                <div
                  onClick={() => setPaymentMethod("FULL_ONLINE")}
                  className={`flex items-center justify-between p-5 border rounded-2xl bg-white cursor-pointer transition-all duration-150 ${
                    paymentMethod === "FULL_ONLINE"
                      ? "border-[#174E36] ring-2 ring-[#174E36] bg-[#EAF7E3]/25 shadow-xs"
                      : "border-[#E5E7E3] hover:border-[#174E36]/30"
                  }`}
                >
                  <div className="flex items-center gap-4">
                    <div className={`p-3 rounded-xl ${paymentMethod === "FULL_ONLINE" ? "bg-[#174E36] text-white" : "bg-[#F7F8F6] text-[#525252]"}`}>
                      <Smartphone className="h-6 w-6" />
                    </div>
                    <div>
                      <p className="font-bold text-[#1C1C1C] text-sm sm:text-[15px]">Full Online Payment</p>
                      <p className="text-xs text-[#525252] mt-0.5 font-normal">
                        Pay ₹{totalBookingPrice} now via UPI, Cards, or Netbanking. Fastest check-in.
                      </p>
                    </div>
                  </div>
                  <div className={`h-6 w-6 rounded-full border-2 flex items-center justify-center shrink-0 ${
                    paymentMethod === "FULL_ONLINE" ? "border-[#174E36]" : "border-[#E5E7E3]"
                  }`}>
                    {paymentMethod === "FULL_ONLINE" && (
                      <div className="h-3 w-3 rounded-full bg-[#174E36]" />
                    )}
                  </div>
                </div>
              )}

              {/* Option 2: 30% Advance */}
              {allowedPreferences.includes("ADVANCE_PAYMENT") && (
                <div
                  onClick={() => setPaymentMethod("HALF_ONLINE_HALF_CASH")}
                  className={`flex items-center justify-between p-5 border rounded-2xl bg-white cursor-pointer transition-all duration-150 ${
                    paymentMethod === "HALF_ONLINE_HALF_CASH"
                      ? "border-[#174E36] ring-2 ring-[#174E36] bg-[#EAF7E3]/25 shadow-xs"
                      : "border-[#E5E7E3] hover:border-[#174E36]/30"
                  }`}
                >
                  <div className="flex items-center gap-4">
                    <div className={`p-3 rounded-xl ${paymentMethod === "HALF_ONLINE_HALF_CASH" ? "bg-[#174E36] text-white" : "bg-[#F7F8F6] text-[#525252]"}`}>
                      <Banknote className="h-6 w-6" />
                    </div>
                    <div>
                      <p className="font-bold text-[#1C1C1C] text-sm sm:text-[15px]">30% Advance &amp; 70% at Venue</p>
                      <p className="text-xs text-[#525252] mt-0.5 font-normal">
                        Pay ₹{groundAdvance + platformFee} now + ₹{groundCharges - groundAdvance} at turf counter.
                      </p>
                    </div>
                  </div>
                  <div className={`h-6 w-6 rounded-full border-2 flex items-center justify-center shrink-0 ${
                    paymentMethod === "HALF_ONLINE_HALF_CASH" ? "border-[#174E36]" : "border-[#E5E7E3]"
                  }`}>
                    {paymentMethod === "HALF_ONLINE_HALF_CASH" && (
                      <div className="h-3 w-3 rounded-full bg-[#174E36]" />
                    )}
                  </div>
                </div>
              )}

              {/* Option 3: Pay at Turf */}
              {allowedPreferences.includes("FULL_CASH") && (
                <div
                  onClick={() => setPaymentMethod("FULL_CASH")}
                  className={`flex items-center justify-between p-5 border rounded-2xl bg-white cursor-pointer transition-all duration-150 ${
                    paymentMethod === "FULL_CASH"
                      ? "border-[#174E36] ring-2 ring-[#174E36] bg-[#EAF7E3]/25 shadow-xs"
                      : "border-[#E5E7E3] hover:border-[#174E36]/30"
                  }`}
                >
                  <div className="flex items-center gap-4">
                    <div className={`p-3 rounded-xl ${paymentMethod === "FULL_CASH" ? "bg-[#174E36] text-white" : "bg-[#F7F8F6] text-[#525252]"}`}>
                      <IndianRupee className="h-6 w-6" />
                    </div>
                    <div>
                      <p className="font-bold text-[#1C1C1C] text-sm sm:text-[15px]">Pay at Turf (Full Cash)</p>
                      <p className="text-xs text-[#525252] mt-0.5 font-normal">
                        Pay entire ₹{totalBookingPrice} at the turf counter on arrival.
                      </p>
                    </div>
                  </div>
                  <div className={`h-6 w-6 rounded-full border-2 flex items-center justify-center shrink-0 ${
                    paymentMethod === "FULL_CASH" ? "border-[#174E36]" : "border-[#E5E7E3]"
                  }`}>
                    {paymentMethod === "FULL_CASH" && (
                      <div className="h-3 w-3 rounded-full bg-[#174E36]" />
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Bill Details */}
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-[#525252] mb-3">
              Bill Breakdown
            </p>
            <div className="bg-white border border-[#E5E7E3] rounded-3xl p-6 shadow-xs space-y-3.5">
              <div className="flex justify-between items-center text-xs sm:text-sm font-medium text-[#525252]">
                <span>Ground Charges ({getDurationString()})</span>
                <span className="font-bold text-[#1C1C1C] tabular-nums font-data">₹{groundCharges}</span>
              </div>
              <div className="flex justify-between items-center text-xs sm:text-sm font-medium text-[#525252]">
                <span>Platform Convenience Fee</span>
                <span className="font-bold text-[#1C1C1C] tabular-nums font-data">₹{platformFee}</span>
              </div>
              <div className="flex justify-between items-center text-xs sm:text-sm font-medium text-[#525252]">
                <span>Taxes &amp; GST</span>
                <span className="font-bold text-[#16803C] tabular-nums font-data">₹0 (Included)</span>
              </div>
              
              <div className="border-t border-[#E5E7E3]/60 my-2 pt-3 flex justify-between items-center text-[#1C1C1C]">
                <span className="text-sm sm:text-base font-bold">Total Booking Amount</span>
                <span className="text-xl sm:text-2xl font-extrabold text-[#174E36] tabular-nums font-data">₹{totalBookingPrice}</span>
              </div>

              <div className="border-t border-[#E5E7E3]/60 my-2 pt-3 space-y-2 text-xs sm:text-sm font-medium text-[#525252]">
                <div className="flex justify-between items-center">
                  <span>Pay Online Now</span>
                  <span className="font-bold text-[#1C1C1C] tabular-nums font-data">₹{onlineNow}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span>Pay at Venue</span>
                  <span className="font-bold text-[#1C1C1C] tabular-nums font-data">₹{payAtVenue}</span>
                </div>
              </div>

              {/* Informative Guidance Alert Box */}
              <div className="mt-4 flex gap-2.5 items-start bg-[#EAF7E3]/60 border border-[#16803C]/20 rounded-2xl p-4 text-xs text-[#174E36] leading-relaxed font-medium">
                <Info className="h-4 w-4 text-[#16803C] shrink-0 mt-0.5" />
                <span>
                  {paymentMethod === "FULL_CASH"
                    ? `You will pay the full amount of ₹${totalBookingPrice} directly at the turf. You do not need to pay anything online now.`
                    : paymentMethod === "HALF_ONLINE_HALF_CASH"
                    ? `You will pay the advance of ₹${onlineNow} online now, and the remaining ₹${payAtVenue} directly at the turf.`
                    : `You will pay the full amount of ₹${totalBookingPrice} online now.`}
                </span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* --- 3. BOTTOM STICKY CONTROL BAR --- */}
      <footer className="fixed bottom-0 left-0 right-0 border-t border-[#E5E7E3] bg-white/95 backdrop-blur-md px-6 py-4 flex items-center justify-between shadow-2xl z-40 pb-safe">
        <div>
          <p className="text-xs font-medium text-[#525252]">
            {step === "SLOT" ? "Ground Charge" : "To Pay Now"}
          </p>
          <p className="text-2xl font-extrabold text-[#174E36] tabular-nums font-data">
            ₹{step === "SLOT" ? groundCharges : onlineNow}
          </p>
          {step === "CHECKOUT" && (
            <p className="text-xs text-[#525252] font-medium">
              {onlineNow === 0 ? "Pay at venue on arrival" : "Secure Razorpay checkout"}
            </p>
          )}
        </div>

        {step === "SLOT" ? (
          selectedStartTime && selectedEndTime ? (
            <button
              onClick={() => setStep("CHECKOUT")}
              className="inline-flex items-center gap-2 rounded-xl bg-[#174E36] px-7 py-3 text-sm font-semibold text-white shadow-2xs transition hover:bg-[#123e2b] active:scale-95"
            >
              <span>Proceed to Checkout</span>
              <ArrowRight className="h-4 w-4 stroke-[2]" />
            </button>
          ) : (
            <button
              disabled
              className="inline-flex items-center gap-2 rounded-xl bg-zinc-100 px-7 py-3 text-sm font-semibold text-[#525252]/50 cursor-not-allowed"
            >
              <span>Select Slot</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          )
        ) : (
          <button
            disabled={busy}
            onClick={initiatePayment}
            className="inline-flex items-center gap-2 rounded-xl bg-[#174E36] px-7 py-3 text-sm font-semibold text-white shadow-2xs transition hover:bg-[#123e2b] active:scale-95 disabled:opacity-50"
          >
            {busy ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin text-white" />
                <span>Processing…</span>
              </>
            ) : (
              <>
                <span>Confirm &amp; Pay</span>
                <ArrowRight className="h-4 w-4 stroke-[2]" />
              </>
            )}
          </button>
        )}
      </footer>
    </div>
  );
}


// Wrapper for next.js static-compilation suspense requirements
export default function BookSlotPage() {
  return (
    <Suspense fallback={
      <div className="flex min-h-[60vh] flex-col items-center justify-center gap-4">
        <Loader2 className="h-10 w-10 animate-spin text-lime-500" />
        <p className="text-sm font-semibold text-zinc-500">Loading booking portal...</p>
      </div>
    }>
      <BookSlotInner />
    </Suspense>
  );
}
