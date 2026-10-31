"use client";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { turfService } from "@/services";
import type { Turf } from "@/types/domain";
import { Button } from "@/components/ui";
import {
  MapPin,
  Clock,
  Calendar,
  Zap,
  Lightbulb,
  Car,
  ShowerHead,
  Shirt,
  Droplet,
  Sofa,
  Coffee,
  ShieldCheck,
  Lock,
  Star,
  Ruler,
  AlertTriangle,
  Info,
  Banknote,
  Ticket,
  Sun,
  Moon,
  Phone
} from "lucide-react";

function TurfDetailSkeleton() {
  return (
    <div className="mx-auto max-w-6xl animate-pulse p-5 lg:p-9">
      <div className="grid gap-5 md:grid-cols-2">
        <div className="h-64 rounded-3xl bg-zinc-200 md:h-[450px]" />
        <div className="hidden h-64 rounded-3xl bg-zinc-200 md:block md:h-[450px]" />
      </div>
      <div className="mt-8 grid gap-8 lg:grid-cols-[1fr_330px]">
        <div className="space-y-4">
          <div className="h-4 w-28 rounded bg-zinc-200" />
          <div className="h-10 max-w-md rounded bg-zinc-200" />
          <div className="h-5 max-w-sm rounded bg-zinc-100" />
          <div className="mt-8 h-20 max-w-xl rounded bg-zinc-100" />
        </div>
        <div className="h-44 rounded-3xl bg-zinc-100" />
      </div>
    </div>
  );
}

export default function TurfPage() {
  const { id } = useParams<{ id: string }>();
  const [loadedTurf, setLoadedTurf] = useState<{ id: string; turf: Turf } | null>(() => {
    const cachedTurf = turfService.cached(id);
    return cachedTurf ? { id, turf: cachedTurf } : null;
  });
  const [error, setError] = useState("");
  const [currentImageIndex, setCurrentImageIndex] = useState(0);

  useEffect(() => {
    void (async () => {
      await Promise.resolve();
      const cachedTurf = turfService.cached(id);
      setError("");
      turfService
        .details(id)
        .then((response) => {
          setLoadedTurf({ id, turf: response.data });
        })
        .catch((caughtError: unknown) => {
          if (cachedTurf) setLoadedTurf({ id, turf: cachedTurf });
          else setError((caughtError as { message?: string }).message ?? "Could not load this turf.");
        });
    })();
  }, [id]);

  const turf = loadedTurf?.id === id ? loadedTurf.turf : turfService.cached(id) ?? null;

  const isAdBanner = (url?: string | null) => {
    if (!url) return true;
    const lower = url.toLowerCase();
    return (
      lower.includes("36648100-3cd0-45df-b2da-e7dd97f4e63e") ||
      lower.includes("kickat") ||
      lower.includes("pet") ||
      lower.includes("blinkit") ||
      lower.includes("dog") ||
      lower.includes("cat")
    );
  };

  // Gather media assets and filter out unrelated advertisements
  const rawImages = turf?.images?.length
    ? turf.images
    : turf
    ? ([turf.groundDayUrl, turf.groundNightUrl, turf.entranceUrl].filter(Boolean) as string[])
    : [];

  const validImages = rawImages.filter((img) => !isAdBanner(img));
  const images = validImages.length > 0 ? validImages : ["/images/turf-fallback.jpg"];

  // Auto-slide effect for images
  useEffect(() => {
    if (!images || images.length <= 1) return;
    const interval = setInterval(() => {
      setCurrentImageIndex((prev) => (prev + 1) % images.length);
    }, 3500);
    return () => clearInterval(interval);
  }, [images]);

  if (!turf && error) {
    return (
      <div className="mx-auto grid min-h-[60vh] max-w-lg place-items-center p-6 text-center">
        <div>
          <AlertTriangle className="h-12 w-12 text-red-500 mx-auto animate-bounce" />
          <h1 className="mt-4 text-2xl font-black">Turf details unavailable</h1>
          <p className="mt-2 text-sm leading-6 text-zinc-500">{error}</p>
          <button
            onClick={() => window.location.reload()}
            className="mt-6 rounded-xl bg-lime-400 px-5 py-3 text-sm font-bold text-zinc-950 hover:bg-lime-300 transition"
          >
            Try again
          </button>
        </div>
      </div>
    );
  }

  if (!turf) return <TurfDetailSkeleton />;

  // Timings conversion helper
  const formatTime = (timeStr?: string) => {
    if (!timeStr) return "";
    const [hoursStr, minutesStr] = timeStr.split(":");
    const hours = parseInt(hoursStr, 10);
    const ampm = hours >= 12 ? "PM" : "AM";
    const formattedHours = hours % 12 || 12;
    return `${formattedHours}:${minutesStr} ${ampm}`;
  };

  // Amenities mapping
  const amenitiesList = [
    turf.floodLights && { label: "Floodlights", icon: <Lightbulb className="h-5 w-5 text-lime-600" /> },
    turf.parking && { label: "Parking Available", icon: <Car className="h-5 w-5 text-lime-600" /> },
    turf.washroom && { label: "Washrooms", icon: <ShowerHead className="h-5 w-5 text-lime-600" /> },
    turf.changingRoom && { label: "Changing Rooms", icon: <Shirt className="h-5 w-5 text-lime-600" /> },
    turf.drinkingWater && { label: "Drinking Water", icon: <Droplet className="h-5 w-5 text-lime-600" /> },
    turf.seatingArea && { label: "Seating Area", icon: <Sofa className="h-5 w-5 text-lime-600" /> },
    turf.cafeteria && { label: "Cafeteria", icon: <Coffee className="h-5 w-5 text-lime-600" /> },
  ].filter(Boolean) as { label: string; icon: React.ReactNode }[];

  const finalAmenities = amenitiesList.length
    ? amenitiesList
    : [
        { label: "Verified Venue", icon: <ShieldCheck className="h-5 w-5 text-lime-600" /> },
        { label: "Secure Booking", icon: <Lock className="h-5 w-5 text-lime-600" /> },
        { label: "Sport-ready Ground", icon: <Zap className="h-5 w-5 text-lime-600" /> },
      ];

  // Pricing helper
  const prices = {
    weekdayDay: turf.weekdayDayPrice ?? turf.dayPrice ?? 0,
    weekdayNight: turf.weekdayNightPrice ?? turf.nightPrice ?? 0,
    weekendDay: turf.weekendDayPrice ?? turf.dayPrice ?? 0,
    weekendNight: turf.weekendNightPrice ?? turf.nightPrice ?? 0,
  };

  const startingPrice = Math.min(...Object.values(prices).filter(p => p > 0));

  // Default rules
  const rulesList = turf.rules?.length
    ? turf.rules
    : [
        "No smoking inside the turf.",
        "Wear proper non-marking sports shoes.",
        "Please arrive 10 minutes before your slot.",
        "Management is not responsible for loss of personal belongings.",
      ];

  // Helper for reviews stars
  const renderStars = (ratingNum: number) => {
    const filled = Math.round(ratingNum);
    return (
      <div className="flex gap-0.5 text-amber-500">
        {Array.from({ length: 5 }).map((_, i) => (
          <Star
            key={i}
            className={`h-4 w-4 ${i < filled ? "fill-amber-500 text-amber-500" : "text-zinc-300"}`}
          />
        ))}
      </div>
    );
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-6 pb-28 sm:px-6 lg:px-9 lg:pb-12">
      {/* 1. Media Section: Carousel */}
      <div className="relative overflow-hidden rounded-3xl bg-zinc-950 shadow-md aspect-[16/9] max-h-[460px] w-full">
        {images.length > 0 ? (
          <img
            src={images[currentImageIndex]}
            alt={`${turf.name} photo ${currentImageIndex + 1}`}
            className="h-full w-full object-cover transition-all duration-700 ease-out"
          />
        ) : (
          <div className="flex h-full items-center justify-center bg-gradient-to-br from-[#10271D] to-[#193B2A] text-5xl">
            ⚽
          </div>
        )}

        <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-black/20" />

        {/* Top Floating Badges */}
        <div className="absolute top-4 left-4 right-4 flex items-center justify-between">
          <span className="rounded-full bg-[#174E36]/90 px-3.5 py-1 text-xs font-semibold text-white shadow-sm backdrop-blur-md">
            {turf.sportsType ?? "Multi-Sport"}
          </span>
          {turf.turfSize && (
            <span className="rounded-full bg-white/95 px-3 py-1 text-xs font-semibold text-[#1C1C1C] shadow-sm backdrop-blur-md">
              {turf.turfSize}
            </span>
          )}
        </div>

        {/* Slide Dots Indicator */}
        {images.length > 1 && (
          <div className="absolute bottom-4 left-1/2 flex -translate-x-1/2 items-center gap-1.5 rounded-full bg-black/50 px-3 py-1.5 backdrop-blur-md">
            {images.map((_, idx) => (
              <button
                key={idx}
                aria-label={`Go to photo ${idx + 1}`}
                onClick={() => setCurrentImageIndex(idx)}
                className={`h-2 rounded-full transition-all duration-200 ${
                  idx === currentImageIndex ? "w-6 bg-[#43B512]" : "w-2 bg-white/50 hover:bg-white"
                }`}
              />
            ))}
          </div>
        )}
      </div>

      {/* 2. Main Content Grid */}
      <div className="mt-8 grid gap-8 lg:grid-cols-[1fr_360px]">
        {/* Left Column: Details */}
        <article className="space-y-8">
          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              {turf.rating !== undefined && turf.rating > 0 ? (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 border border-amber-200/80 px-3 py-1 text-xs font-bold text-amber-800 tabular-nums font-data">
                  <Star className="h-3.5 w-3.5 fill-amber-500 text-amber-500" />
                  <span>{turf.rating.toFixed(1)}</span>
                  {turf.reviewCount !== undefined && turf.reviewCount > 0 ? (
                    <span className="font-medium text-amber-700/80">({turf.reviewCount} reviews)</span>
                  ) : null}
                </span>
              ) : (
                <span className="rounded-full bg-[#EAF7E3] border border-[#16803C]/20 px-3 py-1 text-xs font-bold text-[#16803C]">
                  ★ New Venue
                </span>
              )}
            </div>

            <h1 className="mt-3 font-heading text-[26px] sm:text-[32px] lg:text-[36px] font-extrabold tracking-tight text-[#1C1C1C] leading-[1.2]">
              {turf.name}
            </h1>
            
            <div className="mt-3 space-y-2">
              <p className="flex items-center gap-2 text-sm text-[#525252] font-medium">
                <MapPin className="h-4 w-4 shrink-0 text-[#174E36]" />
                <span>{[turf.address, turf.city, turf.pincode].filter(Boolean).join(", ")}</span>
              </p>
              {turf.openTime && turf.closeTime && (
                <p className="flex items-center gap-2 text-sm font-semibold text-[#1C1C1C] tabular-nums font-data">
                  <Clock className="h-4 w-4 shrink-0 text-[#174E36]" />
                  <span>Operating hours: {formatTime(turf.openTime)} - {formatTime(turf.closeTime)}</span>
                </p>
              )}
            </div>
          </div>

          <hr className="border-[#E5E7E3]" />

          {/* Description */}
          <div>
            <h2 className="font-heading text-lg sm:text-xl font-bold text-[#1C1C1C]">About the Venue</h2>
            <p className="mt-3 leading-relaxed text-sm sm:text-base text-[#525252] font-normal whitespace-pre-line">
              {turf.description ?? "A premium sports venue equipped with quality turf, ideal for casual games, league tournaments, and professional training sessions."}
            </p>
          </div>

          <hr className="border-[#E5E7E3]" />

          {/* Pricing Grid */}
          <div>
            <h2 className="font-heading text-lg sm:text-xl font-bold text-[#1C1C1C]">Pricing structure</h2>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <div className="rounded-2xl border border-[#E5E7E3] bg-white p-5 shadow-xs">
                <div className="flex items-center justify-between">
                  <p className="text-sm font-bold text-[#1C1C1C]">Weekdays (Mon - Fri)</p>
                  <span className="rounded-full bg-[#F7F8F6] border border-[#E5E7E3] px-2 py-0.5 text-xs font-semibold text-[#525252]">Regular</span>
                </div>
                <div className="mt-4 space-y-3">
                  <div className="flex justify-between items-center text-sm">
                    <span className="flex items-center gap-2 text-[#525252] font-medium">
                      <Sun className="h-4 w-4 text-amber-500" />
                      Day Slot (Before Sunset)
                    </span>
                    <span className="font-bold text-[#174E36] tabular-nums font-data">₹{prices.weekdayDay}<span className="text-xs font-normal text-[#525252]">/hr</span></span>
                  </div>
                  <div className="flex justify-between items-center text-sm border-t border-[#E5E7E3]/60 pt-2.5">
                    <span className="flex items-center gap-2 text-[#525252] font-medium">
                      <Moon className="h-4 w-4 text-indigo-500" />
                      Night Slot (With Lights)
                    </span>
                    <span className="font-bold text-[#174E36] tabular-nums font-data">₹{prices.weekdayNight}<span className="text-xs font-normal text-[#525252]">/hr</span></span>
                  </div>
                </div>
              </div>

              <div className="rounded-2xl border border-[#E5E7E3] bg-white p-5 shadow-xs">
                <div className="flex items-center justify-between">
                  <p className="text-sm font-bold text-[#1C1C1C]">Weekends (Sat - Sun)</p>
                  <span className="rounded-full bg-[#EAF7E3] border border-[#16803C]/20 px-2 py-0.5 text-xs font-semibold text-[#174E36]">Prime</span>
                </div>
                <div className="mt-4 space-y-3">
                  <div className="flex justify-between items-center text-sm">
                    <span className="flex items-center gap-2 text-[#525252] font-medium">
                      <Sun className="h-4 w-4 text-amber-500" />
                      Day Slot (Before Sunset)
                    </span>
                    <span className="font-bold text-[#174E36] tabular-nums font-data">₹{prices.weekendDay}<span className="text-xs font-normal text-[#525252]">/hr</span></span>
                  </div>
                  <div className="flex justify-between items-center text-sm border-t border-[#E5E7E3]/60 pt-2.5">
                    <span className="flex items-center gap-2 text-[#525252] font-medium">
                      <Moon className="h-4 w-4 text-indigo-500" />
                      Night Slot (With Lights)
                    </span>
                    <span className="font-bold text-[#174E36] tabular-nums font-data">₹{prices.weekendNight}<span className="text-xs font-normal text-[#525252]">/hr</span></span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Promo Video */}
          {turf.videoUrl && (
            <>
              <hr className="border-[#E5E7E3]" />
              <div>
                <h2 className="font-heading text-lg sm:text-xl font-bold text-[#1C1C1C]">Promo Video</h2>
                <div className="mt-4 overflow-hidden rounded-2xl border border-[#E5E7E3] bg-black shadow-sm max-w-lg aspect-video">
                  <video
                    src={turf.videoUrl}
                    controls
                    preload="metadata"
                    className="h-full w-full object-contain"
                  />
                </div>
              </div>
            </>
          )}

          <hr className="border-[#E5E7E3]" />

          {/* Amenities */}
          <div>
            <h2 className="font-heading text-lg sm:text-xl font-bold text-[#1C1C1C]">Amenities offered</h2>
            <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
              {finalAmenities.map((amenity) => (
                <div
                  key={amenity.label}
                  className="flex items-center gap-3 rounded-2xl border border-[#E5E7E3] bg-white px-4 py-3 shadow-2xs"
                >
                  <span className="shrink-0">{amenity.icon}</span>
                  <span className="text-xs sm:text-sm font-semibold text-[#1C1C1C]">{amenity.label}</span>
                </div>
              ))}
            </div>
          </div>

          <hr className="border-[#E5E7E3]" />

          {/* Rules */}
          <div>
            <h2 className="font-heading text-lg sm:text-xl font-bold text-[#1C1C1C]">Rules &amp; Guidelines</h2>
            <ul className="mt-4 space-y-3">
              {rulesList.map((rule, index) => (
                <li key={index} className="flex items-start gap-3 text-sm text-[#525252] font-normal leading-relaxed">
                  <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-[#174E36]" />
                  <span>{rule}</span>
                </li>
              ))}
            </ul>
          </div>

          <hr className="border-[#E5E7E3]" />

          {/* Cancellation Policy */}
          <div>
            <h2 className="font-heading text-lg sm:text-xl font-bold text-[#1C1C1C]">Cancellation Policy</h2>
            <div className="mt-4 rounded-3xl border border-[#E5E7E3] bg-white p-6 shadow-xs space-y-4">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#525252]">
                Refunds based on slot cancellation time:
              </p>
              
              <div className="grid gap-3 sm:grid-cols-3">
                <div className="rounded-2xl bg-[#EAF7E3]/80 border border-[#16803C]/20 p-4">
                  <p className="text-[11px] font-bold text-[#174E36]">72+ hours before</p>
                  <p className="mt-1 text-xl font-extrabold text-[#174E36] tabular-nums font-data">100% Refund</p>
                  <p className="mt-0.5 text-xs text-[#525252]">of turf portion</p>
                </div>
                <div className="rounded-2xl bg-amber-50/80 border border-amber-200 p-4">
                  <p className="text-[11px] font-bold text-amber-800">24 to 72 hours before</p>
                  <p className="mt-1 text-xl font-extrabold text-amber-950 tabular-nums font-data">50% Refund</p>
                  <p className="mt-0.5 text-xs text-[#525252]">of turf portion</p>
                </div>
                <div className="rounded-2xl bg-rose-50/80 border border-rose-200 p-4">
                  <p className="text-[11px] font-bold text-rose-800">Less than 24 hours</p>
                  <p className="mt-1 text-xl font-extrabold text-rose-950 tabular-nums font-data">No Refund</p>
                  <p className="mt-0.5 text-xs text-[#525252]">late cancellation</p>
                </div>
              </div>

              <div className="rounded-2xl bg-[#F7F8F6] p-4 text-xs sm:text-sm text-[#525252] space-y-2 leading-relaxed font-normal">
                <p className="flex items-start gap-2">
                  <Info className="h-4 w-4 text-[#174E36] shrink-0 mt-0.5" />
                  <span><strong>Pending Approval:</strong> If a booking is still pending owner approval, it will receive a <strong>100% refund</strong> upon cancellation.</span>
                </p>
                <p className="flex items-start gap-2">
                  <Banknote className="h-4 w-4 text-[#174E36] shrink-0 mt-0.5" />
                  <span><strong>Full Cash Bookings:</strong> Cancellations made less than 24 hours before the slot are marked as late cancellations. 3 late cancellations within 90 days temporarily disables the Full Cash option.</span>
                </p>
              </div>
            </div>
          </div>

          {/* Owner details */}
          {turf.owner && (
            <div className="rounded-3xl border border-[#E5E7E3] bg-white p-6 shadow-xs">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-[#525252]">Venue Operator</h3>
              <div className="mt-4 flex items-center gap-4">
                <div className="grid h-12 w-12 place-items-center rounded-2xl bg-[#174E36] text-lg font-bold text-white shadow-2xs">
                  {turf.owner.name.slice(0, 1)}
                </div>
                <div>
                  <p className="text-base font-bold text-[#1C1C1C]">{turf.owner.name}</p>
                  <p className="text-xs text-[#525252] flex items-center gap-1.5 mt-1 font-medium tabular-nums font-data">
                    <Phone className="h-3.5 w-3.5 text-[#174E36]" />
                    <span>{turf.owner.contactNumber}</span>
                  </p>
                </div>
              </div>
            </div>
          )}

          <hr className="border-[#E5E7E3]" />

          {/* Reviews List */}
          <div>
            <h2 className="font-heading text-lg sm:text-xl font-bold text-[#1C1C1C]">Reviews &amp; Ratings</h2>
            {turf.customerReviews && turf.customerReviews.length > 0 ? (
              <div className="mt-5 space-y-4">
                {turf.customerReviews.map((review) => (
                  <div key={review.id} className="rounded-2xl border border-[#E5E7E3] bg-white p-5 shadow-2xs space-y-2">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm font-bold text-[#1C1C1C]">{review.reviewerName}</p>
                        <p className="text-xs text-[#525252] font-medium tabular-nums font-data">
                          {new Date(review.createdAt).toLocaleDateString("en-IN", {
                            day: "numeric",
                            month: "short",
                            year: "numeric",
                          })}
                        </p>
                      </div>
                      {renderStars(review.rating)}
                    </div>
                    {review.comment && <p className="text-sm text-[#525252] font-normal leading-relaxed">{review.comment}</p>}
                  </div>
                ))}
              </div>
            ) : (
              <p className="mt-4 text-xs sm:text-sm font-normal text-[#525252]">
                No reviews recorded yet for this venue. Be the first to play and review!
              </p>
            )}
          </div>
        </article>

        {/* Right Column: Sticky Booking Widget (Desktop) */}
        <aside className="hidden lg:block h-fit lg:sticky lg:top-24">
          <div className="rounded-3xl border border-[#E5E7E3] bg-white p-6 shadow-xl shadow-black/5">
            <span className="text-xs font-semibold text-[#525252]">Starting from</span>
            <p className="mt-1 text-3xl font-extrabold text-[#174E36] tabular-nums font-data">
              ₹{startingPrice}
              <span className="text-sm font-normal text-[#525252]"> / hour</span>
            </p>
            
            <div className="mt-6 space-y-4">
              <div className="rounded-2xl bg-[#F7F8F6] p-4 space-y-3 border border-[#E5E7E3]">
                <div className="flex justify-between items-center text-xs text-[#525252] font-medium">
                  <span className="flex items-center gap-1.5">
                    <Calendar className="h-3.5 w-3.5 text-[#174E36]" />
                    Instant confirmation
                  </span>
                  <span className="flex items-center gap-1 font-bold text-[#16803C]">
                    <Zap className="h-3.5 w-3.5 text-[#43B512] fill-[#43B512]" />
                    Available
                  </span>
                </div>
                <div className="flex justify-between items-center text-xs text-[#525252] font-medium border-t border-[#E5E7E3] pt-2.5">
                  <span className="flex items-center gap-1.5">
                    <Ruler className="h-3.5 w-3.5 text-[#174E36]" />
                    Size
                  </span>
                  <span className="font-bold text-[#1C1C1C]">{turf.turfSize}</span>
                </div>
              </div>

              <Link href={`/book-slot?turfId=${turf.id}`} className="block">
                <Button className="w-full py-3.5 text-sm font-semibold">
                  Select Slots &amp; Book
                </Button>
              </Link>
            </div>
          </div>
        </aside>
      </div>

      {/* Floating Bottom Booking Bar on Mobile */}
      <div className="lg:hidden fixed bottom-0 left-0 right-0 z-30 border-t border-[#E5E7E3] bg-white/95 px-5 py-3.5 backdrop-blur-md shadow-2xl pb-safe flex items-center justify-between">
        <div>
          <span className="block text-xs font-medium text-[#525252]">
            Starting from
          </span>
          <p className="text-xl sm:text-2xl font-extrabold text-[#174E36] tabular-nums font-data">
            ₹{startingPrice}
            <span className="text-xs font-normal text-[#525252]"> / hr</span>
          </p>
        </div>
        <Link href={`/book-slot?turfId=${turf.id}`}>
          <Button className="px-5 py-2.5 text-sm font-semibold">
            Book Slot
          </Button>
        </Link>
      </div>
    </div>
  );
}

