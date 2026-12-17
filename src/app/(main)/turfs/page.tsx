"use client";

import { useSearchParams } from "next/navigation";
import { useEffect, useState, useMemo, useCallback, Suspense } from "react";
import { turfService } from "@/services";
import type { Turf } from "@/types/domain";
import { Empty } from "@/components/ui";
import { TurfCard } from "@/components/turf-card";
import { Search, X, SlidersHorizontal, RefreshCw, Check, ChevronDown } from "lucide-react";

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

const SORT_OPTIONS: { value: SortOption; label: string }[] = [
  { value: "default", label: "Recommended" },
  { value: "rating", label: "Top Rated" },
  { value: "price_asc", label: "Price: Low–High" },
];

function TurfsContent() {
  const searchParams = useSearchParams();
  const initialQuery = searchParams.get("q") ?? "";

  const [query, setQuery] = useState(initialQuery);
  const [selectedSport, setSelectedSport] = useState("All");
  const [sortBy, setSortBy] = useState<SortOption>("default");
  const [sortOpen, setSortOpen] = useState(false);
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
  const activeSortLabel = SORT_OPTIONS.find((o) => o.value === sortBy)?.label ?? "Recommended";

  return (
    <div className="mx-auto max-w-6xl px-4 py-5 sm:px-6 sm:py-8 lg:px-8">
      {/* ========================================================= */}
      {/* 1. CLEAN PAGE HEADER                                      */}
      {/* ========================================================= */}
      <div className="flex items-center justify-between gap-3">
        <h1 className="font-heading text-2xl sm:text-3xl font-extrabold tracking-tight text-ink">
          Explore
        </h1>
        {!loading && (
          <span className="text-xs sm:text-sm font-medium text-ink-muted tabular-nums">
            {displayedTurfs.length} {displayedTurfs.length === 1 ? "ground" : "grounds"}
          </span>
        )}
      </div>

      {/* ========================================================= */}
      {/* 2. DISCOVERY TOOLBAR & CUSTOM SORT                        */}
      {/* ========================================================= */}
      <div className="mt-4 space-y-3">
        {/* Search Bar */}
        <form
          onSubmit={handleSearchSubmit}
          className="flex items-center gap-2 rounded-2xl border border-line bg-surface p-1.5 focus-within:border-brand transition-colors"
        >
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted" strokeWidth={1.75} />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search turf, area, or sport..."
              className="min-h-[44px] w-full bg-transparent py-2 pl-9 pr-9 text-base sm:text-sm text-ink placeholder:text-ink-muted/60 focus:outline-none"
            />
            {query && (
              <button
                type="button"
                onClick={() => {
                  setQuery("");
                  void load("");
                }}
                className="absolute right-1 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-lg text-ink-muted hover:text-ink"
                aria-label="Clear search query"
              >
                <X className="h-4 w-4" strokeWidth={1.75} />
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

        {/* Filter Chips & Tactile Sort Trigger */}
        <div className="flex flex-col justify-between gap-2.5 sm:flex-row sm:items-center">
          <div className="scrollbar-none -mx-4 flex items-center gap-1.5 overflow-x-auto px-4 sm:mx-0 sm:px-0">
            {QUICK_FILTERS.map((f) => {
              const isSelected = selectedSport === f;
              return (
                <button
                  key={f}
                  type="button"
                  onClick={() => handleFilterClick(f)}
                  className={`min-h-[38px] sm:min-h-[34px] shrink-0 rounded-full px-3.5 py-1.5 text-xs sm:text-[13px] font-semibold transition-transform duration-100 active:scale-[0.97] ${
                    isSelected
                      ? "bg-brand text-[#000000]"
                      : "border border-line bg-surface-2 text-ink-muted hover:text-ink"
                  }`}
                >
                  {f}
                </button>
              );
            })}
          </div>

          {/* Custom Sort Trigger + Desktop Popover */}
          <div className="relative flex items-center justify-between sm:justify-end gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setSortOpen((prev) => !prev)}
              aria-haspopup="listbox"
              aria-expanded={sortOpen}
              className="inline-flex min-h-[40px] sm:min-h-[36px] items-center gap-2 rounded-full border border-line bg-surface px-3.5 py-1.5 text-xs sm:text-[13px] font-semibold text-ink transition-colors hover:bg-surface-2 active:scale-[0.98]"
            >
              <SlidersHorizontal className="h-3.5 w-3.5 text-brand" strokeWidth={1.75} />
              <span>{activeSortLabel}</span>
              <ChevronDown
                className={`h-3.5 w-3.5 text-ink-muted transition-transform duration-150 ${
                  sortOpen ? "rotate-180" : ""
                }`}
                strokeWidth={1.75}
              />
            </button>

            {hasActiveFilters && (
              <button
                type="button"
                onClick={resetAllFilters}
                className="min-h-[36px] px-2 text-xs font-semibold text-brand hover:underline"
              >
                Reset
              </button>
            )}

            {/* Desktop Floating Popover */}
            {sortOpen && (
              <>
                <div
                  className="fixed inset-0 z-30 hidden sm:block"
                  onClick={() => setSortOpen(false)}
                  aria-hidden="true"
                />
                <div
                  role="listbox"
                  aria-label="Sort grounds"
                  className="hidden sm:block absolute right-0 top-full mt-2 z-40 w-52 overflow-hidden rounded-2xl border border-line bg-surface p-1.5 shadow-lg animate-rise"
                >
                  {SORT_OPTIONS.map((opt) => {
                    const active = sortBy === opt.value;
                    return (
                      <button
                        key={opt.value}
                        type="button"
                        role="option"
                        aria-selected={active}
                        onClick={() => {
                          setSortBy(opt.value);
                          setSortOpen(false);
                        }}
                        className={`flex min-h-[40px] w-full items-center justify-between rounded-xl px-3 text-left text-[13px] font-semibold transition-colors ${
                          active
                            ? "bg-surface-2 text-ink"
                            : "text-ink-muted hover:bg-surface-2/60 hover:text-ink"
                        }`}
                      >
                        <span>{opt.label}</span>
                        {active && <Check className="h-4 w-4 text-brand" strokeWidth={2.2} />}
                      </button>
                    );
                  })}
                </div>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Mobile iOS-Style Sort Bottom Sheet */}
      {sortOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 sm:hidden"
          onClick={() => setSortOpen(false)}
        >
          <div
            role="listbox"
            aria-label="Sort grounds"
            onClick={(e) => e.stopPropagation()}
            className="w-full rounded-t-3xl border-t border-line bg-surface px-4 pt-3 pb-safe animate-rise"
          >
            <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-line" />
            <div className="mb-2 flex items-center justify-between px-1">
              <p className="font-heading text-base font-bold text-ink">Sort by</p>
              <button
                type="button"
                onClick={() => setSortOpen(false)}
                aria-label="Close sort options"
                className="flex h-8 w-8 items-center justify-center rounded-full text-ink-muted hover:bg-surface-2"
              >
                <X className="h-4 w-4" strokeWidth={1.75} />
              </button>
            </div>
            <div className="divide-y divide-line pb-4">
              {SORT_OPTIONS.map((opt) => {
                const active = sortBy === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    role="option"
                    aria-selected={active}
                    onClick={() => {
                      setSortBy(opt.value);
                      setSortOpen(false);
                    }}
                    className="flex min-h-[50px] w-full items-center justify-between px-1 text-left text-[15px] font-semibold text-ink active:bg-surface-2/60"
                  >
                    <span className={active ? "text-ink font-bold" : "text-ink-muted"}>
                      {opt.label}
                    </span>
                    {active && <Check className="h-5 w-5 text-brand" strokeWidth={2.2} />}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* ========================================================= */}
      {/* 3. VENUE RESULTS AREA                                     */}
      {/* ========================================================= */}
      <div className="mt-5">

        {/* Loading Skeletons */}
        {loading ? (
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3, 4, 5, 6].map((n) => (
              <div
                key={n}
                className="overflow-hidden rounded-2xl border border-line bg-surface p-3 shadow-2xs animate-pulse"
              >
                <div className="aspect-[16/10] w-full rounded-xl bg-line/60" />
                <div className="mt-4 space-y-2 p-1">
                  <div className="h-4 w-3/4 rounded bg-line/70" />
                  <div className="h-3 w-1/2 rounded bg-line/50" />
                  <div className="mt-4 flex gap-2">
                    <div className="h-10 flex-1 rounded-xl bg-line/70" />
                    <div className="h-10 w-16 rounded-xl bg-line/50" />
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : error ? (
          /* Error State */
          <div className="rounded-2xl border border-error/25 bg-error/10 p-6 text-center">
            <p className="text-sm font-semibold text-error">{error}</p>
            <button
              onClick={() => void load(query)}
              className="mt-4 inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-brand px-4 py-2.5 text-sm font-semibold text-[#000000] hover:bg-brand-hover"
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
            title="No matching grounds"
            icon={Search}
            action={
              <button
                onClick={resetAllFilters}
                className="inline-flex min-h-[44px] items-center justify-center rounded-xl bg-brand px-5 py-2.5 text-sm font-semibold text-[#000000] hover:bg-brand-hover"
              >
                Reset Filters
              </button>
            }
          >
            Try another sport or clear your search.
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
        <div className="mx-auto max-w-6xl px-4 py-12 text-center text-xs text-ink-muted">
          Loading venue catalogue...
        </div>
      }
    >
      <TurfsContent />
    </Suspense>
  );
}
