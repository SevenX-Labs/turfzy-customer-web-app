"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, useMemo } from "react";
import { turfService, bookingService, profileService } from "@/services";
import type { Turf, Booking, UserProfile } from "@/types/domain";
import { TurfCard } from "@/components/turf-card";
import { StatusBadge } from "@/components/ui";
import {
  Search,
  MapPin,
  Calendar,
  Clock,
  ArrowRight,
  ChevronRight,
  Trophy,
  Compass,
  Ticket,
  Sparkles,
} from "lucide-react";

function normalizeTurfs(value: Turf[] | { data: Turf[] }): Turf[] {
  return Array.isArray(value) ? value : value?.data ?? [];
}

function normalizeBookings(value: Booking[] | { data: Booking[] }): Booking[] {
  return Array.isArray(value) ? value : value?.data ?? [];
}

const CATEGORIES = [
  "All Grounds",
  "Football",
  "Cricket",
  "Box Cricket",
  "Multi-Sport",
];

export default function HomePage() {
  const router = useRouter();
  const [turfs, setTurfs] = useState<Turf[]>([]);
  const [upcomingBooking, setUpcomingBooking] = useState<Booking | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [activeCategory, setActiveCategory] = useState("All Grounds");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let isMounted = true;

    // Load turfs, profile, and upcoming booking in parallel
    Promise.allSettled([
      turfService.list(1, 24).then(normalizeTurfs),
      bookingService.list().then(normalizeBookings),
      profileService.get().then((res) => res.data),
    ]).then(([turfsResult, bookingsResult, profileResult]) => {
      if (!isMounted) return;

      if (turfsResult.status === "fulfilled") {
        setTurfs(turfsResult.value);
      }

      if (profileResult.status === "fulfilled") {
        setProfile(profileResult.value);
      }

      if (bookingsResult.status === "fulfilled") {
        const bookings = bookingsResult.value;
        const now = new Date();
        now.setHours(0, 0, 0, 0);

        // Find earliest future or confirmed booking
        const future = bookings.find((b) => {
          if (b.bookingStatus === "CANCELLED") return false;
          const bDate = new Date(b.bookingDate);
          return bDate >= now;
        });

        setUpcomingBooking(future || bookings[0] || null);
      }

      setLoading(false);
    });

    return () => {
      isMounted = false;
    };
  }, []);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      router.push(`/turfs?q=${encodeURIComponent(searchQuery.trim())}`);
    } else {
      router.push("/turfs");
    }
  };

  const filteredTurfs = useMemo(() => {
    if (activeCategory === "All Grounds") return turfs;
    return turfs.filter((t) => {
      const type = (t.sportsType || "").toLowerCase();
      const cat = activeCategory.toLowerCase();
      if (cat === "football") return type.includes("foot") || type === "both";
      if (cat === "cricket") return type.includes("crick") || type === "both";
      if (cat === "box cricket") return type.includes("box") || type.includes("crick") || type === "both";
      if (cat === "multi-sport") return type.includes("both") || type.includes("multi");
      return true;
    });
  }, [turfs, activeCategory]);

  const firstName = profile?.name ? profile.name.trim().split(" ")[0] : "Player";

  return (
    <div className="mx-auto max-w-6xl px-4 py-5 sm:px-6 sm:py-8 lg:px-8">
      {/* ========================================================= */}
      {/* 1. WELCOME & LOCATION CONTEXT                             */}
      {/* ========================================================= */}
      <section className="flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#174E36]">
            <span className="h-1.5 w-1.5 rounded-full bg-[#43B512]" />
            <span>Ready for your next game</span>
          </div>
          <h1 className="mt-1 font-heading text-[26px] sm:text-[30px] lg:text-[34px] font-extrabold tracking-tight text-[#1C1C1C] leading-[1.2]">
            Welcome back, {firstName}
          </h1>
          <p className="mt-1 flex items-center gap-1.5 text-xs sm:text-[13.5px] text-[#525252] font-medium">
            <MapPin className="h-3.5 w-3.5 text-[#43B512]" />
            <span>
              {profile?.city ? `${profile.city}, Maharashtra` : "Thane & Mumbai Region"}
            </span>
            <span className="text-[#E5E7E3]">•</span>
            <span>Live ground availability</span>
          </p>
        </div>

        {/* Quick Action Badges (Desktop) */}
        <div className="mt-3 flex items-center gap-2 sm:mt-0">
          <Link
            href="/turfs"
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#E5E7E3] bg-white px-3.5 py-2 text-sm font-semibold text-[#1C1C1C] shadow-2xs transition hover:bg-[#F7F8F6] active:scale-95"
          >
            <Compass className="h-4 w-4 text-[#174E36]" />
            <span>Browse All</span>
          </Link>
          <Link
            href="/leaderboard"
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#E5E7E3] bg-white px-3.5 py-2 text-sm font-semibold text-[#1C1C1C] shadow-2xs transition hover:bg-[#F7F8F6] active:scale-95"
          >
            <Trophy className="h-4 w-4 text-[#D97706]" />
            <span>Leaderboard</span>
          </Link>
        </div>
      </section>

      {/* ========================================================= */}
      {/* 2. PROMINENT SEARCH TOOLBAR                               */}
      {/* ========================================================= */}
      <section className="mt-6">
        <form
          onSubmit={handleSearchSubmit}
          className="flex flex-col gap-2 rounded-2xl border border-[#E5E7E3] bg-white p-2.5 shadow-2xs transition-all focus-within:border-[#174E36] focus-within:ring-3 focus-within:ring-[#EAF7E3] sm:flex-row sm:items-center sm:p-2"
        >
          <div className="relative flex-1">
            <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#525252]" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by turf name, area, or sport (e.g. SY Turf, Diva, Football)"
              className="w-full rounded-xl bg-transparent py-2.5 pl-10 pr-4 text-sm font-normal text-[#1C1C1C] placeholder:text-[#525252]/70 focus:outline-none"
            />
          </div>

          <button
            type="submit"
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#174E36] px-5 py-2.5 text-sm font-semibold text-white shadow-2xs transition hover:bg-[#123e2b] active:scale-95 tracking-wide"
          >
            <span>Search Turfs</span>
            <ArrowRight className="h-4 w-4 stroke-[2.2]" />
          </button>
        </form>

        {/* Quick Category Chips */}
        <div className="scrollbar-none mt-3.5 flex items-center gap-1.5 overflow-x-auto pb-1">
          {CATEGORIES.map((cat) => {
            const active = activeCategory === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setActiveCategory(cat)}
                className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs sm:text-[13px] font-semibold transition-all ${
                  active
                    ? "bg-[#174E36] text-white shadow-2xs"
                    : "border border-[#E5E7E3] bg-white text-[#525252] hover:bg-[#F7F8F6] hover:text-[#1C1C1C]"
                }`}
              >
                {cat}
              </button>
            );
          })}
        </div>
      </section>

      {/* ========================================================= */}
      {/* 3. UPCOMING RESERVATION CARD / DISCOVERY SUMMARY          */}
      {/* ========================================================= */}
      <section className="mt-7">
        {upcomingBooking ? (
          <div className="overflow-hidden rounded-2xl border border-[#E5E7E3] bg-white shadow-2xs">
            <div className="flex flex-col justify-between gap-4 p-5 sm:flex-row sm:items-center sm:p-6">
              <div className="flex items-start gap-3.5">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#EAF7E3] text-[#174E36]">
                  <Ticket className="h-5 w-5 stroke-[1.8]" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold uppercase tracking-wider text-[#525252]">
                      Upcoming Match
                    </span>
                    <StatusBadge status={upcomingBooking.bookingStatus} />
                  </div>
                  <h3 className="mt-1 font-heading text-[18px] sm:text-[20px] font-bold text-[#1C1C1C] tracking-tight">
                    {upcomingBooking.turf?.name || "Reserved Sports Venue"}
                  </h3>
                  <div className="mt-2 flex flex-wrap items-center gap-3 text-xs sm:text-[13px] text-[#525252] font-medium">
                    <span className="inline-flex items-center gap-1.5 tabular-nums">
                      <Calendar className="h-3.5 w-3.5 text-[#174E36]" />
                      <span>{upcomingBooking.bookingDate}</span>
                    </span>
                    <span className="inline-flex items-center gap-1.5 tabular-nums">
                      <Clock className="h-3.5 w-3.5 text-[#174E36]" />
                      <span>
                        {upcomingBooking.startTime} - {upcomingBooking.endTime}
                      </span>
                    </span>
                    {upcomingBooking.turf?.city && (
                      <span className="inline-flex items-center gap-1.5">
                        <MapPin className="h-3.5 w-3.5 text-[#43B512]" />
                        <span>{upcomingBooking.turf.city}</span>
                      </span>
                    )}
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2 border-t border-[#E5E7E3]/60 pt-3 sm:border-0 sm:pt-0">
                <Link
                  href={`/bookings/${upcomingBooking.id}`}
                  className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-[#174E36] px-4 py-2.5 text-sm font-semibold text-white shadow-2xs transition hover:bg-[#123e2b] active:scale-95 sm:w-auto"
                >
                  <span>View Entry Pass</span>
                  <ChevronRight className="h-4 w-4" />
                </Link>
              </div>
            </div>
          </div>
        ) : (
          <div className="flex flex-col items-center justify-between gap-4 rounded-2xl border border-dashed border-[#E5E7E3] bg-[#EAF7E3]/30 p-5 sm:flex-row sm:p-6">
            <div className="flex items-center gap-3.5 text-center sm:text-left">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#EAF7E3] text-[#174E36]">
                <Sparkles className="h-5 w-5 stroke-[1.8]" />
              </div>
              <div>
                <p className="font-heading text-[15px] font-bold text-[#1C1C1C]">
                  No upcoming games scheduled
                </p>
                <p className="text-xs sm:text-sm text-[#525252] font-normal leading-relaxed">
                  Lock in a turf slot today and earn points towards the city leaderboard.
                </p>
              </div>
            </div>
            <Link
              href="/turfs"
              className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-[#174E36] px-4 py-2.5 text-sm font-semibold text-white shadow-2xs transition hover:bg-[#123e2b] active:scale-95"
            >
              <span>Explore Turfs</span>
              <ArrowRight className="h-4 w-4 stroke-[2.2]" />
            </Link>
          </div>
        )}
      </section>

      {/* ========================================================= */}
      {/* 4. FEATURED TURFS LISTING                                 */}
      {/* ========================================================= */}
      <section className="mt-9">
        <div className="mb-4 flex items-center justify-between">
          <div>
            <h2 className="font-heading text-[20px] sm:text-[22px] font-bold text-[#1C1C1C] tracking-tight leading-snug">
              Featured Venues
            </h2>
            <p className="text-xs sm:text-sm text-[#525252] font-normal">
              Verified pitches available for immediate slot reservation
            </p>
          </div>

          <Link
            href="/turfs"
            className="group inline-flex items-center gap-1 text-sm font-semibold text-[#174E36] hover:text-[#123e2b]"
          >
            <span>View all</span>
            <ChevronRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
          </Link>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3].map((n) => (
              <div
                key={n}
                className="overflow-hidden rounded-2xl border border-[#E5E7E3] bg-white p-3 shadow-2xs animate-pulse"
              >
                <div className="aspect-[16/10] w-full rounded-xl bg-[#E5E7E3]/60" />
                <div className="mt-4 space-y-2 p-1">
                  <div className="h-4 w-3/4 rounded bg-[#E5E7E3]/70" />
                  <div className="h-3 w-1/2 rounded bg-[#E5E7E3]/50" />
                  <div className="mt-4 flex gap-2">
                    <div className="h-8 flex-1 rounded-xl bg-[#E5E7E3]/70" />
                    <div className="h-8 w-16 rounded-xl bg-[#E5E7E3]/50" />
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : filteredTurfs.length > 0 ? (
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {filteredTurfs.slice(0, 6).map((turf) => (
              <TurfCard key={turf.id} turf={turf} />
            ))}
          </div>
        ) : (
          <div className="rounded-2xl border border-dashed border-[#E5E7E3] bg-white p-10 text-center">
            <Compass className="mx-auto h-8 w-8 text-[#525252]/50 stroke-[1.8]" />
            <h3 className="mt-3 font-heading text-base font-semibold text-[#1C1C1C]">
              No grounds found for &ldquo;{activeCategory}&rdquo;
            </h3>
            <p className="mt-1 text-xs text-[#525252]">
              Try selecting another sports category or clear the active filter.
            </p>
            <button
              onClick={() => setActiveCategory("All Grounds")}
              className="mt-4 inline-flex items-center gap-1.5 rounded-xl border border-[#E5E7E3] bg-white px-4 py-2 text-xs font-semibold text-[#174E36] transition hover:bg-[#F7F8F6]"
            >
              Show All Grounds
            </button>
          </div>
        )}
      </section>
    </div>
  );
}