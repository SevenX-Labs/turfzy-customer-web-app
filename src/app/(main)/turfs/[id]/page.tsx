"use client";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { turfService, bookingService } from "@/services";
import { HoldWindowBanner } from "@/components/HoldWindowBanner";
import type { ActiveWaitlistClaim } from "@/types/domain";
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
        <div className="h-64 rounded-2xl bg-line/70 md:h-[450px]" />
        <div className="hidden h-64 rounded-2xl bg-line/70 md:block md:h-[450px]" />
      </div>
      <div className="mt-8 grid gap-8 lg:grid-cols-[1fr_330px]">
        <div className="space-y-4">
          <div className="h-4 w-28 rounded bg-line/70" />
          <div className="h-10 max-w-md rounded bg-line/70" />
          <div className="h-5 max-w-sm rounded bg-line/50" />
          <div className="mt-8 h-20 max-w-xl rounded bg-line/50" />
        </div>
        <div className="h-44 rounded-2xl bg-line/50" />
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
  const [activeClaim, setActiveClaim] = useState<ActiveWaitlistClaim | null>(null);
  const [currentImageIndex, setCurrentImageIndex] = useState(0);
  const carouselRef = useRef<HTMLDivElement>(null);
  const pauseUntilRef = useRef<number>(0);
  const dragStartXRef = useRef<number | null>(null);
  const dragStartScrollRef = useRef<number>(0);

  useEffect(() => {
    void (async () => {
      await Promise.resolve();
      const cachedTurf = turfService.cached(id);
      setError("");
      bookingService.activeClaim(id).then((r) => { if (r?.data) setActiveClaim(r.data); }).catch(() => null);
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

  // Gather media assets
  const mediaList: string[] = [];
  if (turf?.groundDayUrl) mediaList.push(turf.groundDayUrl);
  if (turf?.groundNightUrl) mediaList.push(turf.groundNightUrl);
  if (turf?.entranceUrl) mediaList.push(turf.entranceUrl);
  if (Array.isArray(turf?.images)) {
    turf.images.forEach((img) => {
      if (img && typeof img === "string" && !mediaList.includes(img)) {
        mediaList.push(img);
      }
    });
  }

  const images = mediaList.length > 0 ? mediaList : ["/images/turf-fallback.jpg"];
  const imagesCount = images.length;

  const scrollToSlide = (idx: number, pauseAuto = true) => {
    if (pauseAuto) {
      pauseUntilRef.current = Date.now() + 5000;
    }
    setCurrentImageIndex(idx);
    const el = carouselRef.current;
    if (el) {
      el.scrollTo({ left: idx * el.clientWidth, behavior: "smooth" });
    }
  };

  // Auto-slide effect for images (pauses briefly after user swipe/tap)
  useEffect(() => {
    if (imagesCount <= 1) return;
    const interval = window.setInterval(() => {
      if (Date.now() < pauseUntilRef.current) return;
      const el = carouselRef.current;
      setCurrentImageIndex((prev) => {
        const next = (prev + 1) % imagesCount;
        if (el) {
          el.scrollTo({ left: next * el.clientWidth, behavior: "smooth" });
        }
        return next;
      });
    }, 3500);
    return () => window.clearInterval(interval);
  }, [imagesCount]);

  if (!turf && error) {
    return (
      <div className="mx-auto grid min-h-[60vh] max-w-lg place-items-center p-6 text-center">
        <div>
          <AlertTriangle className="h-12 w-12 text-error mx-auto animate-bounce" />
          <h1 className="mt-4 font-heading text-2xl font-extrabold text-ink">Turf details unavailable</h1>
          <p className="mt-2 text-sm leading-6 text-ink-muted">{error}</p>
          <button
            onClick={() => window.location.reload()}
            className="mt-6 min-h-[44px] rounded-xl bg-brand px-5 py-3 text-sm font-semibold text-[#000000] hover:bg-brand-hover transition"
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
    turf.floodLights && { label: "Floodlights", icon: <Lightbulb className="h-5 w-5 text-brand" /> },
    turf.parking && { label: "Parking Available", icon: <Car className="h-5 w-5 text-brand" /> },
    turf.washroom && { label: "Washrooms", icon: <ShowerHead className="h-5 w-5 text-brand" /> },
    turf.changingRoom && { label: "Changing Rooms", icon: <Shirt className="h-5 w-5 text-brand" /> },
    turf.drinkingWater && { label: "Drinking Water", icon: <Droplet className="h-5 w-5 text-brand" /> },
    turf.seatingArea && { label: "Seating Area", icon: <Sofa className="h-5 w-5 text-brand" /> },
    turf.cafeteria && { label: "Cafeteria", icon: <Coffee className="h-5 w-5 text-brand" /> },
  ].filter(Boolean) as { label: string; icon: React.ReactNode }[];

  const finalAmenities = amenitiesList.length
    ? amenitiesList
    : [
        { label: "Verified Venue", icon: <ShieldCheck className="h-5 w-5 text-brand" /> },
        { label: "Secure Booking", icon: <Lock className="h-5 w-5 text-brand" /> },
        { label: "Sport-ready Ground", icon: <Zap className="h-5 w-5 text-brand" /> },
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
      <div className="flex gap-0.5 text-warning">
        {Array.from({ length: 5 }).map((_, i) => (
          <Star
            key={i}
            className={`h-4 w-4 ${i < filled ? "fill-warning text-warning" : "text-line"}`}
          />
        ))}
      </div>
    );
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-4 pb-40 sm:px-6 sm:py-6 lg:px-9 lg:pb-12">
      {activeClaim && (
        <HoldWindowBanner
          claim={activeClaim}
          onExpired={() => setActiveClaim(null)}
        />
      )}
      {/* 1. Media Section: Touch-Swipe & Scroll-Snap Carousel */}
      <div className="relative overflow-hidden rounded-2xl bg-[#0E0E10] aspect-[16/10] sm:aspect-[16/9] max-h-[460px] w-full">
        {images.length > 0 ? (
          <div
            ref={carouselRef}
            onTouchStart={() => {
              pauseUntilRef.current = Date.now() + 5000;
            }}
            onMouseDown={(e) => {
              if (!carouselRef.current || images.length <= 1) return;
              pauseUntilRef.current = Date.now() + 5000;
              dragStartXRef.current = e.clientX;
              dragStartScrollRef.current = carouselRef.current.scrollLeft;
            }}
            onMouseMove={(e) => {
              if (dragStartXRef.current === null || !carouselRef.current) return;
              const delta = dragStartXRef.current - e.clientX;
              carouselRef.current.scrollLeft = dragStartScrollRef.current + delta;
            }}
            onMouseUp={() => {
              dragStartXRef.current = null;
            }}
            onMouseLeave={() => {
              dragStartXRef.current = null;
            }}
            onScroll={() => {
              const el = carouselRef.current;
              if (!el || el.clientWidth === 0) return;
              const idx = Math.round(el.scrollLeft / el.clientWidth);
              if (idx >= 0 && idx < images.length && idx !== currentImageIndex) {
                setCurrentImageIndex(idx);
              }
            }}
            className="scrollbar-none flex h-full w-full overflow-x-auto snap-x snap-mandatory cursor-grab active:cursor-grabbing"
          >
            {images.map((src, idx) => (
              <div
                key={`${src}-${idx}`}
                className="relative h-full w-full shrink-0 snap-center snap-always select-none"
              >
                <img
                  src={src}
                  alt={`${turf.name} photo ${idx + 1}`}
                  loading={idx === 0 ? "eager" : "lazy"}
                  decoding="async"
                  draggable={false}
                  sizes="(max-width: 1024px) 100vw, 1100px"
                  onError={(e) => {
                    if (!e.currentTarget.src.includes("/images/turf-fallback.jpg")) {
                      e.currentTarget.src = "/images/turf-fallback.jpg";
                    }
                  }}
                  className="h-full w-full object-cover"
                />
              </div>
            ))}
          </div>
        ) : (
          <div className="flex h-full items-center justify-center bg-gradient-to-br from-ink to-brand-deep text-5xl">
            ⚽
          </div>
        )}

        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-black/20" />

        {/* Top Floating Badges */}
        <div className="pointer-events-none absolute top-3.5 left-3.5 right-3.5 flex items-center justify-between">
          <span className="rounded-full bg-[#141715]/90 px-3 py-1 text-xs font-semibold text-white">
            {turf.sportsType ?? "Multi-Sport"}
          </span>
          {turf.turfSize && (
            <span className="rounded-full bg-surface/95 px-3 py-1 text-xs font-semibold text-ink border border-line/60">
              {turf.turfSize}
            </span>
          )}
        </div>

        {/* Slide Dots Indicator */}
        {images.length > 1 && (
          <div className="absolute bottom-3.5 left-1/2 flex -translate-x-1/2 items-center gap-1.5 rounded-full bg-[#141715]/75 px-3 py-1.5">
            {images.map((_, idx) => (
              <button
                key={idx}
                type="button"
                aria-label={`Go to photo ${idx + 1}`}
                onClick={() => scrollToSlide(idx)}
                className={`h-2 rounded-full transition-all duration-150 ${
                  idx === currentImageIndex ? "w-6 bg-brand" : "w-2 bg-white/55 hover:bg-white"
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
                <span className="inline-flex items-center gap-1.5 rounded-full bg-warning/10 border border-warning/25 px-3 py-1 text-xs font-bold text-amber-800 dark:text-amber-300 tabular-nums font-data">
                  <Star className="h-3.5 w-3.5 fill-warning text-warning" />
                  <span>{turf.rating.toFixed(1)}</span>
                  {turf.reviewCount !== undefined && turf.reviewCount > 0 ? (
                    <span className="font-medium text-amber-700/80 dark:text-amber-300/80">({turf.reviewCount} reviews)</span>
                  ) : null}
                </span>
              ) : (
                <span className="rounded-full bg-brand-soft border border-brand/25 px-3 py-1 text-xs font-bold text-brand-deep">
                  ★ New Venue
                </span>
              )}
            </div>

            <h1 className="mt-3 font-heading text-[26px] sm:text-[32px] lg:text-[36px] font-extrabold tracking-tight text-ink leading-[1.2]">
              {turf.name}
            </h1>

            <div className="mt-3 space-y-2">
              <p className="flex items-center gap-2 text-sm text-ink-muted font-medium">
                <MapPin className="h-4 w-4 shrink-0 text-brand" />
                <span>{[turf.address, turf.city, turf.pincode].filter(Boolean).join(", ")}</span>
              </p>
              {turf.openTime && turf.closeTime && (
                <p className="flex items-center gap-2 text-sm font-semibold text-ink tabular-nums font-data">
                  <Clock className="h-4 w-4 shrink-0 text-brand" />
                  <span>Operating hours: {formatTime(turf.openTime)} - {formatTime(turf.closeTime)}</span>
                </p>
              )}
            </div>
          </div>

          <hr className="border-line" />

          {/* Description */}
          <div>
            <h2 className="font-heading text-lg sm:text-xl font-bold text-ink">About the Venue</h2>
            <p className="mt-3 leading-relaxed text-sm sm:text-base text-ink-muted font-normal whitespace-pre-line">
              {turf.description ?? "A premium sports venue equipped with quality turf, ideal for casual games, league tournaments, and professional training sessions."}
            </p>
          </div>

          <hr className="border-line" />

          {/* Pricing Grid */}
          <div>
            <h2 className="font-heading text-lg sm:text-xl font-bold text-ink">Pricing structure</h2>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <div className="rounded-2xl border border-line bg-surface p-5 shadow-xs">
                <div className="flex items-center justify-between">
                  <p className="text-sm font-bold text-ink">Weekdays (Mon - Fri)</p>
                  <span className="rounded-full bg-canvas border border-line px-2.5 py-0.5 text-xs font-semibold text-ink-muted">Regular</span>
                </div>
                <div className="mt-4 space-y-3">
                  <div className="flex justify-between items-center text-sm">
                    <span className="flex items-center gap-2 text-ink-muted font-medium">
                      <Sun className="h-4 w-4 text-warning" />
                      Day Slot (Before Sunset)
                    </span>
                    <span className="font-bold text-ink tabular-nums font-data">₹{prices.weekdayDay}<span className="text-xs font-normal text-ink-muted">/hr</span></span>
                  </div>
                  <div className="flex justify-between items-center text-sm border-t border-line/60 pt-2.5">
                    <span className="flex items-center gap-2 text-ink-muted font-medium">
                      <Moon className="h-4 w-4 text-info" />
                      Night Slot (With Lights)
                    </span>
                    <span className="font-bold text-ink tabular-nums font-data">₹{prices.weekdayNight}<span className="text-xs font-normal text-ink-muted">/hr</span></span>
                  </div>
                </div>
              </div>

              <div className="rounded-2xl border border-line bg-surface p-5 shadow-xs">
                <div className="flex items-center justify-between">
                  <p className="text-sm font-bold text-ink">Weekends (Sat - Sun)</p>
                  <span className="rounded-full bg-brand-soft border border-brand/25 px-2.5 py-0.5 text-xs font-semibold text-brand-deep">Prime</span>
                </div>
                <div className="mt-4 space-y-3">
                  <div className="flex justify-between items-center text-sm">
                    <span className="flex items-center gap-2 text-ink-muted font-medium">
                      <Sun className="h-4 w-4 text-warning" />
                      Day Slot (Before Sunset)
                    </span>
                    <span className="font-bold text-ink tabular-nums font-data">₹{prices.weekendDay}<span className="text-xs font-normal text-ink-muted">/hr</span></span>
                  </div>
                  <div className="flex justify-between items-center text-sm border-t border-line/60 pt-2.5">
                    <span className="flex items-center gap-2 text-ink-muted font-medium">
                      <Moon className="h-4 w-4 text-info" />
                      Night Slot (With Lights)
                    </span>
                    <span className="font-bold text-ink tabular-nums font-data">₹{prices.weekendNight}<span className="text-xs font-normal text-ink-muted">/hr</span></span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Promo Video */}
          {turf.videoUrl && (
            <>
              <hr className="border-line" />
              <div>
                <h2 className="font-heading text-lg sm:text-xl font-bold text-ink">Promo Video</h2>
                <div className="mt-4 overflow-hidden rounded-2xl border border-line bg-black shadow-sm max-w-lg aspect-video">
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

          <hr className="border-line" />

          {/* Amenities */}
          <div>
            <h2 className="font-heading text-lg sm:text-xl font-bold text-ink">Amenities offered</h2>
            <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
              {finalAmenities.map((amenity) => (
                <div
                  key={amenity.label}
                  className="flex items-center gap-3 rounded-2xl border border-line bg-surface px-4 py-3 shadow-2xs"
                >
                  <span className="shrink-0">{amenity.icon}</span>
                  <span className="text-xs sm:text-sm font-semibold text-ink">{amenity.label}</span>
                </div>
              ))}
            </div>
          </div>

          <hr className="border-line" />

          {/* Rules */}
          <div>
            <h2 className="font-heading text-lg sm:text-xl font-bold text-ink">Rules &amp; Guidelines</h2>
            <ul className="mt-4 space-y-3">
              {rulesList.map((rule, index) => (
                <li key={index} className="flex items-start gap-3 text-sm text-ink-muted font-normal leading-relaxed">
                  <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-brand" />
                  <span>{rule}</span>
                </li>
              ))}
            </ul>
          </div>

          <hr className="border-line" />

          {/* Cancellation Policy */}
          <div>
            <h2 className="font-heading text-lg sm:text-xl font-bold text-ink">Cancellation Policy</h2>
            <div className="mt-4 rounded-2xl border border-line bg-surface p-6 shadow-xs space-y-4">
              <p className="text-xs font-semibold uppercase tracking-wider text-ink-muted">
                Refunds based on slot cancellation time:
              </p>

              <div className="grid gap-3 sm:grid-cols-3">
                <div className="rounded-2xl bg-brand-soft/80 border border-brand/25 p-4">
                  <p className="text-[11px] font-bold text-brand-deep">72+ hours before</p>
                  <p className="mt-1 text-xl font-extrabold text-brand-deep tabular-nums font-data">100% Refund</p>
                  <p className="mt-0.5 text-xs text-ink-muted">of turf portion</p>
                </div>
                <div className="rounded-2xl bg-warning/10 border border-warning/25 p-4">
                  <p className="text-[11px] font-bold text-amber-800 dark:text-amber-300">24 to 72 hours before</p>
                  <p className="mt-1 text-xl font-extrabold text-ink tabular-nums font-data">50% Refund</p>
                  <p className="mt-0.5 text-xs text-ink-muted">of turf portion</p>
                </div>
                <div className="rounded-2xl bg-error/10 border border-error/25 p-4">
                  <p className="text-[11px] font-bold text-error">Less than 24 hours</p>
                  <p className="mt-1 text-xl font-extrabold text-ink tabular-nums font-data">No Refund</p>
                  <p className="mt-0.5 text-xs text-ink-muted">late cancellation</p>
                </div>
              </div>

              <div className="rounded-2xl bg-canvas p-4 text-xs sm:text-sm text-ink-muted space-y-2 leading-relaxed font-normal">
                <p className="flex items-start gap-2">
                  <Info className="h-4 w-4 text-brand shrink-0 mt-0.5" />
                  <span><strong>Pending Approval:</strong> If a booking is still pending owner approval, it will receive a <strong>100% refund</strong> upon cancellation.</span>
                </p>
                <p className="flex items-start gap-2">
                  <Banknote className="h-4 w-4 text-brand shrink-0 mt-0.5" />
                  <span><strong>Full Cash Bookings:</strong> Cancellations made less than 24 hours before the slot are marked as late cancellations. 3 late cancellations within 90 days temporarily disables the Full Cash option.</span>
                </p>
              </div>
            </div>
          </div>

          {/* Owner details */}
          {turf.owner && (
            <div className="rounded-2xl border border-line bg-surface p-6 shadow-xs">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-ink-muted">Venue Operator</h3>
              <div className="mt-4 flex items-center gap-4">
                <div className="grid h-12 w-12 place-items-center rounded-2xl bg-brand text-lg font-bold text-[#000000]">
                  {turf.owner.name.slice(0, 1)}
                </div>
                <div>
                  <p className="text-base font-bold text-ink">{turf.owner.name}</p>
                  <p className="text-xs text-ink-muted flex items-center gap-1.5 mt-1 font-medium tabular-nums font-data">
                    <Phone className="h-3.5 w-3.5 text-brand" />
                    <span>{turf.owner.contactNumber}</span>
                  </p>
                </div>
              </div>
            </div>
          )}

          <hr className="border-line" />

          {/* Reviews List */}
          <div>
            <h2 className="font-heading text-lg sm:text-xl font-bold text-ink">Reviews &amp; Ratings</h2>
            {turf.customerReviews && turf.customerReviews.length > 0 ? (
              <div className="mt-5 space-y-4">
                {turf.customerReviews.map((review) => (
                  <div key={review.id} className="rounded-2xl border border-line bg-surface p-5 shadow-2xs space-y-2">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm font-bold text-ink">{review.reviewerName}</p>
                        <p className="text-xs text-ink-muted font-medium tabular-nums font-data">
                          {new Date(review.createdAt).toLocaleDateString("en-IN", {
                            day: "numeric",
                            month: "short",
                            year: "numeric",
                          })}
                        </p>
                      </div>
                      {renderStars(review.rating)}
                    </div>
                    {review.comment && <p className="text-sm text-ink-muted font-normal leading-relaxed">{review.comment}</p>}
                  </div>
                ))}
              </div>
            ) : (
              <p className="mt-4 text-xs sm:text-sm font-normal text-ink-muted">
                No reviews recorded yet for this venue. Be the first to play and review!
              </p>
            )}
          </div>
        </article>

        {/* Right Column: Sticky Booking Widget (Desktop) */}
        <aside className="hidden lg:block h-fit lg:sticky lg:top-24">
          <div className="rounded-2xl border border-line bg-surface p-6 shadow-xs">
            <span className="text-xs font-semibold text-ink-muted">Starting from</span>
            <p className="mt-1 text-3xl font-extrabold text-ink tabular-nums font-data">
              ₹{startingPrice}
              <span className="text-sm font-normal text-ink-muted"> / hour</span>
            </p>

            <div className="mt-6 space-y-4">
              <div className="rounded-2xl bg-surface-2 p-4 space-y-3 border border-line">
                <div className="flex justify-between items-center text-xs text-ink-muted font-medium">
                  <span className="flex items-center gap-1.5">
                    <Calendar className="h-3.5 w-3.5 text-brand" />
                    Instant confirmation
                  </span>
                  <span className="flex items-center gap-1 font-bold text-brand-deep">
                    <Zap className="h-3.5 w-3.5 text-brand fill-brand" />
                    Available
                  </span>
                </div>
                <div className="flex justify-between items-center text-xs text-ink-muted font-medium border-t border-line pt-2.5">
                  <span className="flex items-center gap-1.5">
                    <Ruler className="h-3.5 w-3.5 text-brand" />
                    Size
                  </span>
                  <span className="font-bold text-ink">{turf.turfSize}</span>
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

      {/* Floating Bottom Booking Bar on Mobile (positioned cleanly above mobile bottom nav, solid surface) */}
      <div className="lg:hidden fixed bottom-[calc(3.5rem+env(safe-area-inset-bottom,0px))] left-0 right-0 z-30 border-t border-line bg-surface dark:bg-[#0A0A0C] px-4 py-3 flex items-center justify-between">
        <div>
          <span className="block text-xs font-medium text-ink-muted">
            Starting from
          </span>
          <p className="text-xl sm:text-2xl font-extrabold text-ink tabular-nums font-data">
            ₹{startingPrice}
            <span className="text-xs font-normal text-ink-muted"> / hr</span>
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

