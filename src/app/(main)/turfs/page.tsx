"use client";

import { useSearchParams } from "next/navigation";
import { useEffect, useState, useMemo, useCallback, Suspense } from "react";
import { turfService } from "@/services";
import type { Turf } from "@/types/domain";
import { Empty } from "@/components/ui";
import { TurfCard } from "@/components/turf-card";
import { Search, X, SlidersHorizontal, RefreshCw, Compass } from "lucide-react";

function normalize(value: Turf[] | { data: Turf[] }): Turf[] {
  return Array.isArray(value) ? value : value?.data ?? [];
}

const QUICK_FILTERS = [
  "All",
  "Football",
  "Cricket",
  "Box Cricket",
  "Multi-sport",
];

type SortOption = "default" | "rating" | "price_asc";

function TurfsContent() {
  const searchParams = useSearchParams();
  const initialQuery = searchParams.get("q") ?? "";

  const [query, setQuery] = useState(initialQuery);
  const [selectedSport, setSelectedSport] = useState("All");
  const [sortBy, setSortBy] = useState<SortOption>("default");
  const [turfs, setTurfs] = useState<Turf[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async (searchParam?: string) => {
    const term = searchParam !== undefined ? searchParam : query;
    setLoading(true);
    setError("");
    try {
      const data = term.trim()
        ? await turfService.search(term.trim())
        : await turfService.list(1, 30);
      setTurfs(normalize(data));
    } catch (caughtError: unknown) {
      setTurfs([]);
      setError(
        (caughtError as { message?: string }).message ??
          "Could not load turfs. Please verify your connection."
      );
    } finally {
      setLoading(false);
    }
  }, [query]);

  useEffect(() => {
    void load(initialQuery);
  }, [initialQuery, load]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void load(query);
  };

  const handleFilterClick = (filter: string) => {
    setSelectedSport(filter);
  };

  const resetAllFilters = () => {
    setQuery("");
    setSelectedSport("All");
    setSortBy("default");
    void load("");
  };

  // Filter and sort the client results
  const displayedTurfs = useMemo(() => {
    let result = [...turfs];

    // Sport filter
    if (selectedSport !== "All") {
      const cat = selectedSport.toLowerCase();
      result = result.filter((t) => {
        const type = (t.sportsType || "").toLowerCase();
        if (cat === "football") return type.includes("foot") || type === "both";
        if (cat === "cricket") return type.includes("crick") || type === "both";
        if (cat === "box cricket")
          return type.includes("box") || type.includes("crick") || type === "both";
        if (cat === "multi-sport")
          return type.includes("both") || type.includes("multi");
        return true;
      });
    }

    // Sort options
    if (sortBy === "rating") {
      result.sort((a, b) => (b.rating ?? 0) - (a.rating ?? 0));
    } else if (sortBy === "price_asc") {
      const getMinPrice = (t: Turf) =>
        t.weekdayDayPrice ?? t.dayPrice ?? t.weekendDayPrice ?? 999999;
      result.sort((a, b) => getMinPrice(a) - getMinPrice(b));
    }

    return result;
  }, [turfs, selectedSport, sortBy]);

  const hasActiveFilters = query.trim() !== "" || selectedSport !== "All" || sortBy !== "default";

  return (
    <div className="mx-auto max-w-6xl px-4 py-5 sm:px-6 sm:py-8 lg:px-8">
      {/* ========================================================= */}
      {/* 1. PAGE HEADER                                            */}
      {/* ========================================================= */}
      <div>
        <div className="inline-flex items-center gap-2 text-xs font-semibold text-[#174E36]">
          <span className="h-2 w-2 rounded-full bg-[#43B512]" />
          <span>Explore Turf Grounds</span>
        </div>
        <h1 className="mt-1 font-heading text-[26px] sm:text-[30px] lg:text-[34px] font-extrabold tracking-tight text-[#1C1C1C] leading-[1.2]">
          Find your perfect turf
        </h1>
        <p className="mt-1 max-w-xl text-xs sm:text-sm text-[#525252] leading-relaxed">
          Search top-rated pitches across Thane and Mumbai. Lock in your slot with real-time confirmation.
        </p>
      </div>

      {/* ========================================================= */}
      {/* 2. DISCOVERY TOOLBAR & FILTERS                            */}
      {/* ========================================================= */}
      <div className="mt-6 rounded-2xl border border-[#E5E7E3] bg-white p-4 shadow-2xs sm:p-5">
        {/* Search Bar */}
        <form onSubmit={handleSearchSubmit} className="flex flex-col gap-2.5 sm:flex-row">
          <div className="relative flex-1">
            <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#525252]/70" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search by turf name, location, or sport (e.g. SY Turf, Diva, Football)"
              className="w-full rounded-xl border border-[#E5E7E3] bg-[#F7F8F6] py-2.5 pl-10 pr-9 text-sm font-normal text-[#1C1C1C] placeholder:text-[#525252]/60 transition-all focus:border-[#174E36] focus:bg-white focus:outline-none focus:ring-3 focus:ring-[#EAF7E3]"
            />
            {query && (
              <button
                type="button"
                onClick={() => {
                  setQuery("");
                  void load("");
                }}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-[#525252] hover:text-[#1C1C1C]"
                aria-label="Clear search query"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>

          <button
            type="submit"
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#174E36] px-5 py-2.5 text-sm font-semibold text-white shadow-2xs transition hover:bg-[#123e2b] active:scale-95"
          >
            <span>Search</span>
          </button>
        </form>

        {/* Filter Chips & Sort Controls */}
        <div className="mt-4 flex flex-col justify-between gap-3 border-t border-[#E5E7E3]/60 pt-3 sm:flex-row sm:items-center">
          {/* Quick Sport Chips */}
          <div className="scrollbar-none flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0">
            <span className="text-xs font-semibold text-[#525252] mr-1 shrink-0">
              Sport:
            </span>
            {QUICK_FILTERS.map((f) => {
              const isSelected = selectedSport === f;
              return (
                <button
                  key={f}
                  type="button"
                  onClick={() => handleFilterClick(f)}
                  className={`shrink-0 rounded-full px-3 py-1 text-xs sm:text-[13px] font-semibold transition-all ${
                    isSelected
                      ? "bg-[#174E36] text-white shadow-2xs"
                      : "border border-[#E5E7E3] bg-white text-[#525252] hover:bg-[#F7F8F6] hover:text-[#1C1C1C]"
                  }`}
                >
                  {f}
                </button>
              );
            })}
          </div>

          {/* Sort By Dropdown */}
          <div className="flex items-center gap-2 shrink-0">
            <SlidersHorizontal className="h-3.5 w-3.5 text-[#525252]" />
            <label htmlFor="sort-select" className="text-xs sm:text-[13px] font-medium text-[#525252]">
              Sort:
            </label>
            <select
              id="sort-select"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortOption)}
              className="rounded-lg border border-[#E5E7E3] bg-white px-2.5 py-1 text-xs sm:text-[13px] font-semibold text-[#1C1C1C] focus:border-[#174E36] focus:outline-none"
            >
              <option value="default">Recommended</option>
              <option value="rating">Top Rated</option>
              <option value="price_asc">Price: Low to High</option>
            </select>
          </div>
        </div>
      </div>

      {/* ========================================================= */}
      {/* 3. VENUE RESULTS AREA                                     */}
      {/* ========================================================= */}
      <div className="mt-7">
        {!loading && (
          <div className="mb-4 flex items-center justify-between text-xs sm:text-[13px] text-[#525252]">
            <p className="font-medium">
              Showing{" "}
              <span className="font-bold text-[#1C1C1C] tabular-nums font-data">
                {displayedTurfs.length}
              </span>{" "}
              {displayedTurfs.length === 1 ? "venue" : "venues"}
              {query && <span> for &ldquo;{query}&rdquo;</span>}
            </p>

            {hasActiveFilters && (
              <button
                onClick={resetAllFilters}
                className="font-semibold text-[#174E36] underline hover:text-[#123e2b]"
              >
                Reset all filters
              </button>
            )}
          </div>
        )}

        {/* Loading Skeletons */}
        {loading ? (
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3, 4, 5, 6].map((n) => (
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
        ) : error ? (
          /* Error State */
          <div className="rounded-2xl border border-red-200 bg-red-50 p-6 text-center">
            <p className="text-sm font-semibold text-[#DC2626]">{error}</p>
            <button
              onClick={() => void load(query)}
              className="mt-4 inline-flex items-center gap-2 rounded-xl bg-[#174E36] px-4 py-2.5 text-sm font-semibold text-white shadow-2xs hover:bg-[#123e2b]"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              <span>Retry Search</span>
            </button>
          </div>
        ) : displayedTurfs.length > 0 ? (
          /* Populated Turfs Grid */
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {displayedTurfs.map((turf) => (
              <TurfCard key={turf.id} turf={turf} />
            ))}
          </div>
        ) : (
          /* Empty State */
          <Empty
            title="No matching turfs found"
            icon={Compass}
            action={
              <button
                onClick={resetAllFilters}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#174E36] px-4 py-2.5 text-sm font-semibold text-white shadow-2xs hover:bg-[#123e2b]"
              >
                <span>Reset All Filters</span>
              </button>
            }
          >
            We couldn’t find any venues matching your current criteria. Try adjusting keywords, changing sport type, or clearing filters.
          </Empty>
        )}
      </div>
    </div>
  );
}

export default function TurfsPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-6xl px-4 py-12 text-center text-xs text-[#525252]">
          Loading venue catalogue...
        </div>
      }
    >
      <TurfsContent />
    </Suspense>
  );
}

