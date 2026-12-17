import Link from "next/link";
import { turfService } from "@/services";
import type { Turf } from "@/types/domain";
import { Star, MapPin, Compass } from "lucide-react";

export function TurfCard({ turf }: { turf: Turf }) {
  const image =
    turf.groundDayUrl ||
    turf.groundNightUrl ||
    turf.images?.find((img) => !img.toLowerCase().includes("entrance")) ||
    turf.images?.[0] ||
    turf.entranceUrl ||
    "/images/turf-fallback.jpg";

  const prefetch = () => turfService.prefetch(turf.id);

  const minPrice =
    turf.weekdayDayPrice ??
    turf.dayPrice ??
    (turf.weekendDayPrice ? Math.min(turf.weekendDayPrice, turf.weekendNightPrice ?? turf.weekendDayPrice) : undefined);

  const sportDisplay =
    turf.sportsType === "BOTH"
      ? "Football & Cricket"
      : turf.sportsType ?? "Multi-Sport";

  return (
    <article className="group flex flex-col overflow-hidden rounded-2xl border border-line bg-surface transition-colors duration-150 hover:border-ink-muted/35">
      <Link
        href={`/turfs/${turf.id}`}
        onMouseEnter={prefetch}
        onFocus={prefetch}
        className="relative block aspect-[16/10] overflow-hidden bg-surface-2"
      >
        {image ? (
          <img
            src={image}
            alt={turf.name}
            loading="lazy"
            decoding="async"
            sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
            onError={(e) => {
              if (!e.currentTarget.src.includes("/images/turf-fallback.jpg")) {
                e.currentTarget.src = "/images/turf-fallback.jpg";
              } else {
                e.currentTarget.style.display = "none";
                if (e.currentTarget.nextElementSibling) {
                  (e.currentTarget.nextElementSibling as HTMLElement).style.display = "flex";
                }
              }
            }}
            className="h-full w-full object-cover"
          />
        ) : null}

        <div
          className={`grid h-full place-items-center bg-[#0E0E10] text-ink-muted ${
            image ? "hidden" : "flex"
          }`}
        >
          <div className="flex flex-col items-center gap-1.5">
            <Compass className="h-7 w-7 text-brand stroke-[1.75]" />
            <span className="font-heading text-[11px] font-semibold tracking-wider uppercase">
              Turfzy Arena
            </span>
          </div>
        </div>

        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/65 via-transparent to-black/15" />

        {/* Top Badges */}
        <div className="absolute top-3 left-3 right-3 flex items-center justify-between gap-2">
          <span className="inline-flex items-center rounded-full bg-black/75 px-2.5 py-1 text-[11px] font-semibold text-white">
            {sportDisplay}
          </span>
          {turf.turfSize && (
            <span className="rounded-full bg-black/75 px-2.5 py-1 text-[11px] font-semibold text-white/90">
              {turf.turfSize}
            </span>
          )}
        </div>

        {/* Bottom Rating & High-Contrast Price Chip */}
        <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between gap-2">
          <div className="inline-flex items-center gap-1 rounded-full bg-black/75 px-2.5 py-1 text-xs font-semibold text-white">
            <Star className="h-3.5 w-3.5 fill-warning text-warning" />
            <span className="tabular-nums">{turf.rating ? turf.rating.toFixed(1) : "New"}</span>
            {turf.reviewCount ? (
              <span className="text-[11px] font-normal text-white/75 tabular-nums">
                ({turf.reviewCount})
              </span>
            ) : null}
          </div>
          {minPrice !== undefined ? (
            <div className="rounded-full bg-brand px-3 py-1 text-xs font-bold text-[#000000] tabular-nums">
              ₹{minPrice}<span className="font-semibold opacity-80">/hr</span>
            </div>
          ) : null}
        </div>
      </Link>

      <div className="flex flex-1 flex-col justify-between p-4">
        <div>
          <h3 className="font-heading text-base font-bold tracking-tight text-ink leading-snug">
            {turf.name}
          </h3>
          <p className="mt-1 flex items-center gap-1.5 text-[13px] text-ink-muted">
            <MapPin className="h-3.5 w-3.5 shrink-0 text-ink-muted" />
            <span className="truncate">
              {[turf.address, turf.city].filter(Boolean).join(", ") || "Sports Venue"}
            </span>
          </p>
        </div>

        <div className="mt-3.5 flex items-center gap-2">
          <Link
            href={`/turfs/${turf.id}`}
            onMouseEnter={prefetch}
            onFocus={prefetch}
            className="inline-flex h-11 flex-1 items-center justify-center rounded-xl bg-brand px-4 text-[14px] font-semibold text-[#000000] transition-transform duration-100 hover:bg-brand-hover active:scale-[0.98]"
          >
            Book
          </Link>
          <Link
            href={`/book-slot?turfId=${turf.id}`}
            className="inline-flex h-11 items-center justify-center rounded-xl border border-line bg-surface-2 px-4 text-[14px] font-semibold text-ink transition-transform duration-100 hover:bg-line/40 active:scale-[0.98]"
          >
            Slots
          </Link>
        </div>
      </div>
    </article>
  );
}
