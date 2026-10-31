import Link from "next/link";
import { turfService } from "@/services";
import type { Turf } from "@/types/domain";
import { ArrowRight, Star, MapPin, Compass } from "lucide-react";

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

export function TurfCard({ turf }: { turf: Turf }) {
  // Select authentic pitch photos and filter out unrelated pet advertisements
  const rawImage =
    turf.groundDayUrl ??
    turf.groundNightUrl ??
    turf.images?.find((img) => !img.toLowerCase().includes("entrance") && !isAdBanner(img)) ??
    turf.images?.[0] ??
    turf.entranceUrl;

  const image = isAdBanner(rawImage) ? "/images/turf-fallback.jpg" : rawImage;

  const prefetch = () => turfService.prefetch(turf.id);

  // Price calculation for preview tag
  const minPrice =
    turf.weekdayDayPrice ??
    turf.dayPrice ??
    (turf.weekendDayPrice ? Math.min(turf.weekendDayPrice, turf.weekendNightPrice ?? turf.weekendDayPrice) : undefined);

  const sportDisplay =
    turf.sportsType === "BOTH"
      ? "Football & Cricket"
      : turf.sportsType ?? "Multi-Sport";

  return (
    <article className="group flex flex-col overflow-hidden rounded-2xl border border-[#E5E7E3] bg-white shadow-2xs transition-all duration-200 hover:-translate-y-1 hover:border-[#43B512]/40 hover:shadow-md">
      <Link
        href={`/turfs/${turf.id}`}
        onMouseEnter={prefetch}
        onFocus={prefetch}
        className="relative block aspect-[16/10] overflow-hidden bg-[#F7F8F6]"
      >
        {image ? (
          <img
            src={image}
            alt={turf.name}
            loading="lazy"
            onError={(e) => {
              // Graceful fallback to dark pitch styling if URL fails
              e.currentTarget.style.display = "none";
              if (e.currentTarget.nextElementSibling) {
                (e.currentTarget.nextElementSibling as HTMLElement).style.display = "flex";
              }
            }}
            className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-105"
          />
        ) : null}

        {/* Fallback container if image missing or errored */}
        <div
          className={`grid h-full place-items-center bg-gradient-to-br from-[#174E36] to-[#0f3424] text-[#EAF7E3] ${
            image ? "hidden" : "flex"
          }`}
        >
          <div className="flex flex-col items-center gap-2">
            <Compass className="h-8 w-8 text-[#43B512] stroke-[1.75]" />
            <span className="font-heading text-xs font-semibold tracking-wider text-[#EAF7E3]/80 uppercase">
              Turfzy Verified Arena
            </span>
          </div>
        </div>

        {/* Subtle gradient overlay for text readability */}
        <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-black/10 to-transparent pointer-events-none" />

        {/* Top Badges */}
        <div className="absolute top-3 left-3 right-3 flex items-center justify-between gap-2">
          <span className="inline-flex items-center rounded-full bg-[#174E36]/90 px-2.5 py-1 text-xs font-semibold text-[#EAF7E3] backdrop-blur-md shadow-2xs">
            {sportDisplay}
          </span>
          {turf.turfSize && (
            <span className="rounded-full bg-white/95 px-2.5 py-0.5 text-xs font-medium text-[#1C1C1C] shadow-2xs backdrop-blur-md">
              {turf.turfSize}
            </span>
          )}
        </div>

        {/* Bottom Rating and Pricing on Image */}
        <div className="absolute bottom-3 left-3 right-3 flex items-end justify-between">
          <div className="inline-flex items-center gap-1.5 rounded-full bg-white/95 px-2.5 py-1 text-xs font-semibold text-[#1C1C1C] shadow-2xs backdrop-blur-md">
            <Star className="h-3.5 w-3.5 fill-[#D97706] text-[#D97706]" />
            <span className="font-bold tabular-nums">{turf.rating ? turf.rating.toFixed(1) : "New"}</span>
            {turf.reviewCount ? (
              <span className="text-xs font-normal text-[#525252] tabular-nums">
                ({turf.reviewCount})
              </span>
            ) : null}
          </div>
          {minPrice !== undefined ? (
            <div className="rounded-full bg-[#174E36]/95 px-3 py-1 text-xs font-bold text-white shadow-2xs backdrop-blur-md">
              <span className="text-[11px] font-normal text-[#EAF7E3]">from </span>
              <span className="font-bold tabular-nums">₹{minPrice}</span>
              <span className="text-[11px] font-normal text-[#EAF7E3]">/hr</span>
            </div>
          ) : null}
        </div>
      </Link>

      <div className="flex flex-1 flex-col justify-between p-4 sm:p-5">
        <div>
          <h3 className="font-heading text-[17px] sm:text-[18px] font-bold tracking-tight text-[#1C1C1C] group-hover:text-[#174E36] transition-colors leading-snug">
            {turf.name}
          </h3>
          <p className="mt-1 flex items-center gap-1.5 text-xs sm:text-[13px] text-[#525252] font-medium">
            <MapPin className="h-3.5 w-3.5 shrink-0 text-[#43B512]" />
            <span className="truncate">
              {[turf.address, turf.city].filter(Boolean).join(", ") || "Prime Sports Venue"}
            </span>
          </p>
        </div>

        <div className="mt-4 flex items-center gap-2 pt-3 border-t border-[#E5E7E3]/70">
          <Link
            href={`/turfs/${turf.id}`}
            onMouseEnter={prefetch}
            onFocus={prefetch}
            className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#174E36] px-3.5 py-2.5 text-sm font-semibold text-white shadow-2xs transition hover:bg-[#123e2b] active:scale-[0.98]"
          >
            <span>Book Now</span>
            <ArrowRight className="h-3.5 w-3.5 stroke-[2.2]" />
          </Link>
          <Link
            href={`/book-slot?turfId=${turf.id}`}
            className="inline-flex items-center justify-center rounded-xl border border-[#E5E7E3] bg-white px-3.5 py-2.5 text-sm font-semibold text-[#1C1C1C] transition hover:bg-[#F7F8F6] hover:border-[#d0d3cd] active:scale-[0.98]"
          >
            Slots
          </Link>
        </div>
      </div>
    </article>
  );
}

