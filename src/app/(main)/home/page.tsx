"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, useMemo } from "react";
import {
  homeService,
  turfService,
  bookingService,
  profileService,
  gamificationService,
} from "@/services";
import { PROFILE_UPDATED_EVENT } from "@/services/profile.service";
import type { Turf, Booking, UserProfile } from "@/types/domain";
import { TurfCard } from "@/components/turf-card";
import { PlayerAvatar, resolveAvatarUrl, StatusBadge, type AvatarCandidate } from "@/components/ui";
import { useToast } from "@/components/toast";
import {
  Search,
  MapPin,
  Calendar,
  Clock,
  X,
  Share2,
  QrCode,
  Star,
  Compass,
} from "lucide-react";

type TopPlayer = AvatarCandidate & {
  name: string;
  username?: string;
  points: number;
  rank?: number;
  isCurrentUser?: boolean;
};

function normalizeTurfs(value: Turf[] | { data?: Turf[] } | null | undefined): Turf[] {
  if (!value) return [];
  return Array.isArray(value) ? value : value.data ?? [];
}

function normalizeBookings(value: Booking[] | { data?: Booking[] } | null | undefined): Booking[] {
  if (!value) return [];
  return Array.isArray(value) ? value : value.data ?? [];
}

const CATEGORIES = ["All", "Football", "Cricket", "Box Cricket", "Multi-Sport"];

function getTurfImage(turf: Turf) {
  return (
    turf.groundDayUrl ||
    turf.groundNightUrl ||
    turf.images?.find((img) => !img.toLowerCase().includes("entrance")) ||
    turf.images?.[0] ||
    turf.entranceUrl ||
    "/images/turf-fallback.jpg"
  );
}

function getMinPrice(turf: Turf) {
  return (
    turf.weekdayDayPrice ??
    turf.dayPrice ??
    (turf.weekendDayPrice
      ? Math.min(turf.weekendDayPrice, turf.weekendNightPrice ?? turf.weekendDayPrice)
      : undefined)
  );
}

export default function HomePage() {
  const router = useRouter();
  const { toast } = useToast();

  const [recommendedTurfs, setRecommendedTurfs] = useState<Turf[]>([]);
  const [allTurfs, setAllTurfs] = useState<Turf[]>([]);
  const [homeCity, setHomeCity] = useState<string | null>(null);
  const [upcomingBooking, setUpcomingBooking] = useState<Booking | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [topPlayers, setTopPlayers] = useState<TopPlayer[]>([]);
  const [myRank, setMyRank] = useState<{ rank: number; points: number } | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [activeCategory, setActiveCategory] = useState("All");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let isMounted = true;

    Promise.allSettled([
      homeService.get(),
      turfService.list(1, 24).then(normalizeTurfs),
      bookingService.list().then(normalizeBookings),
      profileService.get(Date.now()).then((res) => res.data),
      gamificationService.overall(),
    ]).then(([homeRes, listRes, bookingsRes, profileRes, gamificationRes]) => {
      if (!isMounted) return;

      const listTurfs =
        listRes.status === "fulfilled" ? listRes.value : [];

      let sectionRecommended: Turf[] = [];
      const mergedMap = new Map<string, Turf>();

      if (homeRes.status === "fulfilled" && homeRes.value) {
        const homePayload = homeRes.value;
        const sections =
          homePayload.sections ?? homePayload.data?.sections ?? [];
        const resolvedCity =
          homePayload.userCity ?? homePayload.data?.userCity ?? null;
        if (resolvedCity) setHomeCity(resolvedCity);

        const preferredSection =
          sections.find((s) => s.sectionType === "top-recommended") ??
          sections.find((s) => Array.isArray(s.turfs) && s.turfs.length > 0);
        if (preferredSection?.turfs?.length) {
          sectionRecommended = preferredSection.turfs;
        }

        sections.forEach((sec) => {
          sec.turfs?.forEach((t) => {
            if (t?.id && !mergedMap.has(t.id)) mergedMap.set(t.id, t);
          });
        });
      }

      listTurfs.forEach((t) => {
        if (t?.id && !mergedMap.has(t.id)) mergedMap.set(t.id, t);
      });

      const mergedList = Array.from(mergedMap.values());
      setAllTurfs(mergedList.length > 0 ? mergedList : listTurfs);
      setRecommendedTurfs(
        sectionRecommended.length > 0
          ? sectionRecommended
          : (mergedList.length > 0 ? mergedList : listTurfs).slice(0, 6)
      );

      if (profileRes.status === "fulfilled" && profileRes.value) {
        setProfile(profileRes.value);
      }

      if (bookingsRes.status === "fulfilled" && bookingsRes.value.length > 0) {
        const today = new Date();
        today.setHours(0, 0, 0, 0);

        const activeFuture = bookingsRes.value.find((b) => {
          if (!["CONFIRMED", "PENDING"].includes(b.bookingStatus)) return false;
          const bDate = new Date(b.bookingDate);
          return bDate >= today;
        });

        setUpcomingBooking(activeFuture ?? null);
      }

      if (gamificationRes.status === "fulfilled" && gamificationRes.value) {
        const raw = gamificationRes.value as Record<string, unknown>;
        const payload = (raw.data !== undefined ? raw.data : raw) as {
          leaderboard?: {
            top10?: TopPlayer[];
            currentUser?: { rank: number; name: string; points: number };
          };
        };
        const top3 = payload?.leaderboard?.top10?.slice(0, 3) ?? [];
        setTopPlayers(top3);
        if (payload?.leaderboard?.currentUser) {
          setMyRank({
            rank: payload.leaderboard.currentUser.rank,
            points: payload.leaderboard.currentUser.points,
          });
        }
      }

      setLoading(false);
    });

    const handleProfileUpdated = (event: Event) => {
      const detail = (event as CustomEvent<Partial<UserProfile>>).detail;
      if (!detail || !isMounted) return;
      setProfile((prev) => (prev ? { ...prev, ...detail } : (detail as UserProfile)));
    };

    window.addEventListener(PROFILE_UPDATED_EVENT, handleProfileUpdated);

    return () => {
      isMounted = false;
      window.removeEventListener(PROFILE_UPDATED_EVENT, handleProfileUpdated);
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

  const shareBooking = () => {
    if (!upcomingBooking) return;
    const pinNote = upcomingBooking.checkInPin
      ? ` Gate PIN: ${upcomingBooking.checkInPin}`
      : "";
    const text = `Join my match at ${
      upcomingBooking.turf?.name || "the turf"
    } on ${upcomingBooking.bookingDate} at ${upcomingBooking.startTime}.${pinNote}`;
    if (navigator.share) {
      navigator.share({ title: "Turfzy Match Pass", text }).catch(() => {});
    } else {
      navigator.clipboard?.writeText(text);
      toast("Match details copied", "info", "Share with your squad.");
    }
  };

  const filteredTurfs = useMemo(() => {
    return allTurfs.filter((t) => {
      if (activeCategory !== "All") {
        const type = (t.sportsType || "").toLowerCase();
        const cat = activeCategory.toLowerCase();
        if (cat === "football" && !type.includes("foot") && type !== "both")
          return false;
        if (cat === "cricket" && !type.includes("crick") && type !== "both")
          return false;
        if (
          cat === "box cricket" &&
          !type.includes("box") &&
          !type.includes("crick") &&
          type !== "both"
        )
          return false;
        if (
          cat === "multi-sport" &&
          !type.includes("both") &&
          !type.includes("multi")
        )
          return false;
      }

      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase().trim();
        const matchName = t.name.toLowerCase().includes(q);
        const matchCity = (t.city || "").toLowerCase().includes(q);
        const matchAddress = (t.address || "").toLowerCase().includes(q);
        const matchSport = (t.sportsType || "").toLowerCase().includes(q);
        if (!matchName && !matchCity && !matchAddress && !matchSport)
          return false;
      }

      return true;
    });
  }, [allTurfs, activeCategory, searchQuery]);

  const firstName = profile?.name ? profile.name.trim().split(" ")[0] : "Player";
  const displayCity = profile?.city || profile?.currentCity || homeCity || "Nearby";
  const isFiltering = activeCategory !== "All" || searchQuery.trim().length > 0;

  return (
    <div className="mx-auto max-w-6xl space-y-6 px-4 py-4 sm:px-6 sm:py-7 lg:px-8">
      {/* ========================================================= */}
      {/* 1. COMPACT GREETING & SEARCH                              */}
      {/* ========================================================= */}
      <section className="space-y-3.5">
        <div className="flex items-center justify-between gap-3">
          <div className="min-w-0">
            <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-ink-muted">
              <MapPin className="h-3.5 w-3.5 text-brand shrink-0" />
              <span className="truncate">{displayCity}</span>
            </div>
            <h1 className="mt-0.5 font-heading text-2xl sm:text-3xl font-extrabold tracking-tight text-ink truncate">
              Hi, {firstName}
            </h1>
          </div>

          <Link
            href="/turfs"
            className="inline-flex h-10 sm:h-11 shrink-0 items-center justify-center rounded-xl bg-brand px-4 text-sm font-semibold text-[#000000] transition-transform duration-100 hover:bg-brand-hover active:scale-[0.97]"
          >
            Explore
          </Link>
        </div>

        <form
          onSubmit={handleSearchSubmit}
          className="flex items-center gap-2 rounded-2xl border border-line bg-surface p-1.5 focus-within:border-brand transition-colors"
        >
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search turf, area, or sport..."
              className="min-h-[44px] w-full bg-transparent py-2 pl-9 pr-9 text-base sm:text-sm text-ink placeholder:text-ink-muted/60 focus:outline-none"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery("")}
                aria-label="Clear search"
                className="absolute right-1 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-lg text-ink-muted hover:text-ink"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>
          <button
            type="submit"
            className="inline-flex h-11 shrink-0 items-center justify-center rounded-xl bg-brand px-4 sm:px-5 text-sm font-semibold text-[#000000] transition-transform duration-100 hover:bg-brand-hover active:scale-[0.97]"
          >
            Search
          </button>
        </form>
      </section>

      {/* ========================================================= */}
      {/* 2. RECOMMENDED VENUES IMAGE STRIP (VISUAL FIRST)          */}
      {/* ========================================================= */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="font-heading text-lg sm:text-xl font-bold tracking-tight text-ink">
            Recommended Venues
          </h2>
          <Link
            href="/turfs"
            className="text-xs sm:text-sm font-semibold text-brand hover:underline"
          >
            See all
          </Link>
        </div>

        {loading ? (
          <div className="scrollbar-none -mx-4 flex gap-3.5 overflow-x-auto px-4 sm:mx-0 sm:grid sm:grid-cols-2 lg:grid-cols-3 sm:px-0">
            {[1, 2, 3].map((n) => (
              <div
                key={n}
                className="w-[78vw] max-w-[320px] shrink-0 sm:w-auto sm:max-w-none animate-pulse overflow-hidden rounded-2xl border border-line bg-surface"
              >
                <div className="aspect-[16/10] w-full bg-surface-2" />
                <div className="p-3.5 space-y-2">
                  <div className="h-4 w-2/3 rounded bg-surface-2" />
                  <div className="h-3 w-1/2 rounded bg-surface-2" />
                </div>
              </div>
            ))}
          </div>
        ) : recommendedTurfs.length > 0 ? (
          <div className="scrollbar-none -mx-4 flex gap-3.5 overflow-x-auto px-4 snap-x snap-mandatory sm:mx-0 sm:grid sm:grid-cols-2 lg:grid-cols-3 sm:px-0 sm:overflow-visible">
            {recommendedTurfs.slice(0, 6).map((turf, index) => {
              const image = getTurfImage(turf);
              const minPrice = getMinPrice(turf);
              return (
                <Link
                  key={turf.id}
                  href={`/turfs/${turf.id}`}
                  onMouseEnter={() => turfService.prefetch(turf.id)}
                  className="group w-[78vw] max-w-[320px] shrink-0 snap-start overflow-hidden rounded-2xl border border-line bg-surface transition-colors hover:border-ink-muted/40 active:scale-[0.99] sm:w-auto sm:max-w-none"
                >
                  <div className="relative aspect-[16/10] overflow-hidden bg-surface-2">
                    <img
                      src={image}
                      alt={turf.name}
                      loading={index < 2 ? "eager" : "lazy"}
                      decoding="async"
                      sizes="(max-width: 640px) 78vw, (max-width: 1024px) 50vw, 33vw"
                      onError={(e) => {
                        if (!e.currentTarget.src.includes("/images/turf-fallback.jpg")) {
                          e.currentTarget.src = "/images/turf-fallback.jpg";
                        }
                      }}
                      className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                    />
                    <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/65 via-transparent to-transparent" />

                    <div className="absolute bottom-2.5 left-2.5 right-2.5 flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1 rounded-full bg-black/75 px-2.5 py-1 text-xs font-semibold text-white">
                        <Star className="h-3 w-3 fill-warning text-warning" />
                        <span className="tabular-nums">
                          {turf.rating ? turf.rating.toFixed(1) : "New"}
                        </span>
                      </span>

                      {minPrice !== undefined && (
                        <span className="rounded-full bg-brand px-2.5 py-1 text-xs font-bold text-[#000000] tabular-nums">
                          ₹{minPrice}/hr
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="p-3.5">
                    <h3 className="font-heading text-base font-bold text-ink truncate">
                      {turf.name}
                    </h3>
                    <p className="mt-0.5 flex items-center gap-1 text-xs text-ink-muted truncate">
                      <MapPin className="h-3 w-3 shrink-0" />
                      <span className="truncate">
                        {[turf.address, turf.city].filter(Boolean).join(", ") ||
                          "Sports Venue"}
                      </span>
                    </p>
                  </div>
                </Link>
              );
            })}
          </div>
        ) : (
          <div className="rounded-2xl border border-line bg-surface p-6 text-center">
            <Compass className="mx-auto h-6 w-6 text-brand" />
            <p className="mt-2 text-sm font-semibold text-ink">No venues available right now</p>
          </div>
        )}
      </section>

      {/* ========================================================= */}
      {/* 3. UPCOMING MATCH PASS (ONLY WHEN ONE EXISTS)             */}
      {/* ========================================================= */}
      {upcomingBooking && (
        <section>
          <div className="overflow-hidden rounded-2xl border border-line bg-[#0E0E10] text-white p-4 sm:p-5">
            <div className="flex flex-col justify-between gap-3.5 sm:flex-row sm:items-center">
              <div className="flex items-start gap-3 min-w-0">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white/10 text-brand">
                  <QrCode className="h-5 w-5" />
                </div>

                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-brand">
                      Upcoming Match
                    </span>
                    <StatusBadge status={upcomingBooking.bookingStatus} />
                    {upcomingBooking.checkInPin && (
                      <span className="rounded-md bg-white/10 px-2 py-0.5 font-data text-[11px] font-bold text-white tabular-nums">
                        PIN {upcomingBooking.checkInPin}
                      </span>
                    )}
                  </div>

                  <h2 className="mt-1 font-heading text-base sm:text-lg font-bold text-white truncate">
                    {upcomingBooking.turf?.name || "Booked Arena"}
                  </h2>

                  <div className="mt-1.5 flex flex-wrap items-center gap-x-3.5 gap-y-1 text-xs text-white/75">
                    <span className="inline-flex items-center gap-1 tabular-nums font-data">
                      <Calendar className="h-3.5 w-3.5 text-brand" />
                      <span>{upcomingBooking.bookingDate}</span>
                    </span>
                    <span className="inline-flex items-center gap-1 tabular-nums font-data">
                      <Clock className="h-3.5 w-3.5 text-brand" />
                      <span>
                        {upcomingBooking.startTime} – {upcomingBooking.endTime}
                      </span>
                    </span>
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={shareBooking}
                  aria-label="Share match pass"
                  className="inline-flex h-11 w-11 items-center justify-center rounded-xl border border-white/15 bg-white/10 text-white transition-transform duration-100 hover:bg-white/15 active:scale-[0.96]"
                >
                  <Share2 className="h-4 w-4" />
                </button>
                <Link
                  href={`/bookings/${upcomingBooking.id}`}
                  className="inline-flex h-11 flex-1 sm:flex-initial items-center justify-center rounded-xl bg-brand px-4 text-sm font-semibold text-[#000000] transition-transform duration-100 hover:bg-brand-hover active:scale-[0.98]"
                >
                  Entry QR
                </Link>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* ========================================================= */}
      {/* 4. SPORT FILTER PILLS & BROWSE GROUNDS                    */}
      {/* ========================================================= */}
      <section className="space-y-4">
        <div className="flex items-center justify-between gap-2">
          <h2 className="font-heading text-lg sm:text-xl font-bold tracking-tight text-ink">
            Browse by Sport
          </h2>
          {isFiltering && (
            <button
              type="button"
              onClick={() => {
                setActiveCategory("All");
                setSearchQuery("");
              }}
              className="text-xs font-semibold text-brand hover:underline"
            >
              Reset
            </button>
          )}
        </div>

        <div className="scrollbar-none -mx-4 flex items-center gap-2 overflow-x-auto px-4 sm:mx-0 sm:px-0">
          {CATEGORIES.map((cat) => {
            const active = activeCategory === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setActiveCategory(cat)}
                className={`min-h-[40px] sm:min-h-[36px] shrink-0 rounded-full px-4 py-1.5 text-xs sm:text-[13px] font-semibold transition-transform duration-100 active:scale-[0.97] ${
                  active
                    ? "bg-brand text-[#000000]"
                    : "border border-line bg-surface-2 text-ink-muted hover:text-ink"
                }`}
              >
                {cat}
              </button>
            );
          })}
        </div>

        {!loading && filteredTurfs.length > 0 ? (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {filteredTurfs.slice(0, isFiltering ? 12 : 6).map((turf) => (
              <TurfCard key={turf.id} turf={turf} />
            ))}
          </div>
        ) : !loading ? (
          <div className="rounded-2xl border border-line bg-surface p-8 text-center">
            <p className="text-sm font-semibold text-ink">No matching grounds</p>
            <p className="mt-1 text-xs text-ink-muted">
              Try another sport filter or clear your search.
            </p>
          </div>
        ) : null}
      </section>

      {/* ========================================================= */}
      {/* 5. TOP PLAYERS PREVIEW (REAL GAMIFICATION DATA)          */}
      {/* ========================================================= */}
      <section className="space-y-2.5">
        <div className="flex items-center justify-between">
          <h2 className="font-heading text-lg font-bold tracking-tight text-ink">
            Top Players
          </h2>
          <Link
            href="/leaderboard"
            className="inline-flex min-h-[44px] items-center text-xs sm:text-sm font-semibold text-brand hover:underline"
          >
            See all
          </Link>
        </div>

        <div className="overflow-hidden rounded-2xl border border-line bg-surface divide-y divide-line">
          {topPlayers.length > 0 ? (
            <>
              {topPlayers.map((player, idx) => {
                const rank = idx + 1;
                const isMe =
                  player.isCurrentUser ||
                  player.name === "You" ||
                  (Boolean(profile?.username) && player.username === profile?.username) ||
                  (Boolean(profile?.name) && player.name === profile?.name) ||
                  (myRank?.rank !== undefined &&
                    rank === myRank.rank &&
                    (!profile?.name || player.name === "You" || player.name === profile.name));
                const playerAvatar = isMe ? resolveAvatarUrl(profile) : null;

                return (
                  <div
                    key={`${player.name}-${idx}`}
                    className="flex items-center justify-between gap-3 px-4 py-3"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span
                        className={`w-4 text-center font-data text-xs tabular-nums shrink-0 ${
                          rank === 1 ? "text-brand font-bold" : "text-ink-muted font-semibold"
                        }`}
                      >
                        {rank}
                      </span>
                      <PlayerAvatar
                        src={playerAvatar}
                        name={player.name}
                        size="md"
                        highlight={rank === 1}
                      />
                      <div className="min-w-0">
                        <p className="truncate font-heading text-sm font-semibold text-ink">
                          {player.name}
                        </p>
                        {player.username && (
                          <p className="truncate text-xs text-ink-muted">
                            @{player.username}
                          </p>
                        )}
                      </div>
                    </div>
                    <span className="font-data text-xs sm:text-sm font-bold text-ink tabular-nums shrink-0">
                      {player.points} pts
                    </span>
                  </div>
                );
              })}
              {myRank && (
                <div className="flex items-center justify-between bg-surface-2/60 px-4 py-2.5 text-xs">
                  <span className="font-semibold text-ink-muted">
                    Your Rank <strong className="text-ink tabular-nums">#{myRank.rank}</strong>
                  </span>
                  <span className="font-data font-bold text-ink tabular-nums">
                    {myRank.points} pts
                  </span>
                </div>
              )}
            </>
          ) : (
            <div className="px-4 py-3.5 text-xs sm:text-sm text-ink-muted">
              No standings yet — play a match to claim #1
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
