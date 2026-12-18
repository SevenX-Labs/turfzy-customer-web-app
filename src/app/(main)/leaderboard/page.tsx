"use client";

import { useEffect, useState, useCallback } from "react";
import { gamificationService, profileService } from "@/services";
import { PROFILE_UPDATED_EVENT } from "@/services/profile.service";
import type { UserProfile } from "@/types/domain";
import { PlayerAvatar, resolveAvatarUrl, Spinner, type AvatarCandidate } from "@/components/ui";
import { useToast } from "@/components/toast";
import {
  Trophy,
  Clock,
  Award,
  RefreshCw,
  ShieldAlert,
  ChevronRight,
  Info,
  X,
} from "lucide-react";

interface LeaderboardUser extends AvatarCandidate {
  name: string;
  username?: string;
  points: number;
  totalMatches?: number;
  matches?: number;
  totalHours?: number;
  hours?: number;
  isCurrentUser?: boolean;
}

interface GamificationStats {
  streak: number;
  points: number;
  totalMatches: number;
  totalHours: number;
  leaderboard: {
    top10: LeaderboardUser[];
    currentUser: {
      rank: number;
      name: string;
      points: number;
      totalMatches?: number;
      totalHours?: number;
    };
  };
  nudge: string;
  inactivityPenaltyApplied: boolean;
  penaltyReason: string | null;
}

type SortTab = "points" | "totalMatches" | "totalHours";

function formatMetric(user: LeaderboardUser, sortBy: SortTab) {
  if (sortBy === "points") return `${user.points ?? 0} pts`;
  if (sortBy === "totalMatches") return `${user.totalMatches ?? user.matches ?? 0} games`;
  const hrs = user.totalHours ?? user.hours ?? 0;
  return `${hrs % 1 === 0 ? hrs : hrs.toFixed(1)}h`;
}

export default function LeaderboardPage() {
  const { toast } = useToast();
  const [stats, setStats] = useState<GamificationStats | null>(null);
  const [myProfile, setMyProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [sortBy, setSortBy] = useState<SortTab>("points");
  const [leaderboardList, setLeaderboardList] = useState<LeaderboardUser[]>([]);
  const [leaderboardLoading, setLeaderboardLoading] = useState(false);
  const [showPenaltyModal, setShowPenaltyModal] = useState(false);
  const [showRulesModal, setShowRulesModal] = useState(false);

  const fetchOverallStats = useCallback(
    async (silent = false) => {
      if (!silent) setLoading(true);
      try {
        const res = await gamificationService.overall();
        const raw = res as Record<string, unknown>;
        const data = (
          raw && raw.data !== undefined ? raw.data : raw
        ) as GamificationStats;
        setStats(data);
        if (data?.inactivityPenaltyApplied && data.penaltyReason) {
          setShowPenaltyModal(true);
        }
      } catch (err: unknown) {
        const apiErr = err as { status?: number; message?: string };
        if (apiErr?.status !== 401) {
          toast("Error loading stats", "error", apiErr?.message || "Failed to load stats.");
        }
      } finally {
        if (!silent) setLoading(false);
      }
    },
    [toast]
  );

  const fetchFilteredLeaderboard = useCallback(async () => {
    setLeaderboardLoading(true);
    try {
      const res =
        sortBy === "points"
          ? await gamificationService.leaderboardByPoints()
          : sortBy === "totalMatches"
          ? await gamificationService.leaderboardByMatches()
          : await gamificationService.leaderboardByHours();

      const raw = res as Record<string, unknown> | LeaderboardUser[];
      const list = (
        !Array.isArray(raw) && raw?.data !== undefined ? raw.data : raw
      ) as LeaderboardUser[];
      setLeaderboardList(Array.isArray(list) ? list : []);
    } catch (err: unknown) {
      const apiErr = err as { status?: number; message?: string };
      if (apiErr?.status !== 401) {
        toast("Error loading rankings", "error", apiErr?.message || "Failed to load rankings.");
      }
    } finally {
      setLeaderboardLoading(false);
    }
  }, [sortBy, toast]);

  useEffect(() => {
    void fetchOverallStats();
    profileService
      .get(Date.now())
      .then((r) => {
        if (r?.data) setMyProfile(r.data);
      })
      .catch(() => {});

    const handleProfileUpdated = (event: Event) => {
      const detail = (event as CustomEvent<Partial<UserProfile>>).detail;
      if (!detail) return;
      setMyProfile((prev) => (prev ? { ...prev, ...detail } : (detail as UserProfile)));
    };
    window.addEventListener(PROFILE_UPDATED_EVENT, handleProfileUpdated);
    return () => {
      window.removeEventListener(PROFILE_UPDATED_EVENT, handleProfileUpdated);
    };
  }, [fetchOverallStats]);

  useEffect(() => {
    void fetchFilteredLeaderboard();
  }, [sortBy, fetchFilteredLeaderboard]);

  useEffect(() => {
    const handleGamificationUpdate = () => {
      void fetchOverallStats(true);
      void fetchFilteredLeaderboard();
    };
    window.addEventListener("gamification-update", handleGamificationUpdate);
    return () => {
      window.removeEventListener("gamification-update", handleGamificationUpdate);
    };
  }, [fetchOverallStats, fetchFilteredLeaderboard]);

  if (loading) {
    return (
      <div className="grid min-h-[60vh] place-items-center">
        <Spinner />
      </div>
    );
  }

  const topThree = leaderboardList.slice(0, 3);
  const restPlayers = leaderboardList.slice(3);

  // Order podium visual columns as #2 (left), #1 (center elevated), #3 (right)
  const podiumSlots: { player: LeaderboardUser | undefined; rank: number; center?: boolean }[] =
    topThree.length === 1
      ? [{ player: topThree[0], rank: 1, center: true }]
      : topThree.length === 2
      ? [
          { player: topThree[1], rank: 2 },
          { player: topThree[0], rank: 1, center: true },
        ]
      : [
          { player: topThree[1], rank: 2 },
          { player: topThree[0], rank: 1, center: true },
          { player: topThree[2], rank: 3 },
        ];

  return (
    <div className="mx-auto max-w-3xl px-4 py-5 sm:px-6 sm:py-8 lg:px-8 space-y-5">
      {/* 1. CLEAN HEADER + REFRESH */}
      <header className="flex items-center justify-between gap-3">
        <h1 className="font-heading text-2xl sm:text-3xl font-extrabold tracking-tight text-ink">
          Rankings
        </h1>
        <button
          type="button"
          onClick={() => {
            void fetchOverallStats(true);
            void fetchFilteredLeaderboard();
            toast("Rankings Updated", "success", "Latest standings loaded.");
          }}
          aria-label="Refresh rankings"
          className="inline-flex h-10 w-10 items-center justify-center rounded-full text-ink-muted transition-colors hover:bg-surface-2 hover:text-ink active:scale-95"
        >
          <RefreshCw className="h-4 w-4" strokeWidth={1.75} />
        </button>
      </header>

      {/* Inactivity Decay Banner (if triggered) */}
      {stats?.inactivityPenaltyApplied && stats.penaltyReason && (
        <div className="flex items-center justify-between gap-3 rounded-2xl border border-warning/35 bg-warning/10 p-3.5">
          <div className="flex items-center gap-2.5 min-w-0">
            <ShieldAlert className="h-4 w-4 shrink-0 text-warning" strokeWidth={1.75} />
            <p className="text-xs font-semibold text-ink truncate">{stats.penaltyReason}</p>
          </div>
          <button
            type="button"
            onClick={() => setShowPenaltyModal(true)}
            className="text-xs font-semibold text-brand shrink-0 hover:underline"
          >
            Details
          </button>
        </div>
      )}

      {/* 2. COMPACT SEGMENTED CONTROL (Points / Matches / Hours) */}
      <div className="grid grid-cols-3 gap-1 rounded-xl border border-line bg-canvas dark:bg-[#18181B] p-1">
        {(
          [
            { key: "points", label: "Points", icon: Trophy },
            { key: "totalMatches", label: "Matches", icon: Award },
            { key: "totalHours", label: "Hours", icon: Clock },
          ] as const
        ).map(({ key, label, icon: Icon }) => {
          const active = sortBy === key;
          return (
            <button
              key={key}
              type="button"
              onClick={() => setSortBy(key)}
              className={`flex min-h-[40px] items-center justify-center gap-1.5 rounded-lg text-xs sm:text-[13px] font-semibold transition-colors ${
                active ? "bg-brand text-[#000000]" : "text-ink-muted hover:text-ink"
              }`}
            >
              <Icon className="h-3.5 w-3.5" strokeWidth={1.75} />
              <span>{label}</span>
            </button>
          );
        })}
      </div>

      {/* 3. TOP 3 PODIUM + STANDINGS LIST FIRST */}
      <section className="relative space-y-4">
        {leaderboardLoading && (
          <div className="absolute inset-0 z-10 grid place-items-center rounded-2xl bg-canvas/75">
            <Spinner />
          </div>
        )}

        {leaderboardList.length === 0 ? (
          <div className="rounded-2xl border border-line bg-surface p-10 text-center">
            <Trophy className="mx-auto h-7 w-7 text-ink-muted mb-2.5" strokeWidth={1.75} />
            <p className="font-heading text-base font-bold text-ink">No rankings yet</p>
            <p className="mt-1 text-xs text-ink-muted">Play a match to claim #1</p>
          </div>
        ) : (
          <>
            {/* Top 3 Visual Podium */}
            <div
              className={`grid gap-2.5 items-end ${
                podiumSlots.length === 1
                  ? "grid-cols-1 max-w-xs mx-auto"
                  : podiumSlots.length === 2
                  ? "grid-cols-2"
                  : "grid-cols-3"
              }`}
            >
              {podiumSlots.map(({ player, rank, center }) => {
                if (!player) return null;
                const isMe =
                  player.isCurrentUser ||
                  player.name === "You" ||
                  (Boolean(myProfile?.username) && player.username === myProfile?.username) ||
                  (Boolean(myProfile?.name) && player.name === myProfile?.name) ||
                  (sortBy === "points" &&
                    stats?.leaderboard?.currentUser?.rank !== undefined &&
                    rank === stats.leaderboard.currentUser.rank &&
                    (!stats.leaderboard.currentUser.name ||
                      player.name === stats.leaderboard.currentUser.name));
                const playerAvatar = isMe ? resolveAvatarUrl(myProfile) : null;

                return (
                  <div
                    key={`${rank}-${player.name}`}
                    className={`flex flex-col items-center rounded-2xl border bg-surface px-2.5 text-center transition-colors ${
                      center
                        ? "border-brand ring-2 ring-brand pt-6 pb-5 sm:pt-7 sm:pb-6"
                        : "border-line pt-3.5 pb-3 sm:pt-4 sm:pb-4"
                    } ${isMe ? "bg-brand-soft/40" : ""}`}
                  >
                    <span
                      className={`mb-2 inline-flex items-center justify-center rounded-full px-2 py-0.5 text-[11px] font-bold tabular-nums font-data ${
                        rank === 1
                          ? "bg-brand text-[#000000]"
                          : "bg-surface-2 text-ink-muted"
                      }`}
                    >
                      #{rank}
                    </span>

                    <PlayerAvatar
                      src={playerAvatar}
                      name={player.name}
                      size={center ? "xl" : "lg"}
                      highlight={rank === 1}
                    />

                    <p className="mt-2 w-full truncate font-heading text-xs sm:text-sm font-bold text-ink">
                      {player.name}
                    </p>
                    <p
                      className={`mt-0.5 text-xs font-bold tabular-nums font-data ${
                        rank === 1 ? "text-brand" : "text-ink-muted"
                      }`}
                    >
                      {formatMetric(player, sortBy)}
                    </p>
                  </div>
                );
              })}
            </div>

            {/* Standings List (#4 onward) */}
            {restPlayers.length > 0 && (
              <div className="overflow-hidden rounded-2xl border border-line bg-surface divide-y divide-line">
                {restPlayers.map((user, idx) => {
                  const rank = idx + 4;
                  const isMe =
                    user.isCurrentUser ||
                    user.name === "You" ||
                    (Boolean(myProfile?.username) && user.username === myProfile?.username) ||
                    (Boolean(myProfile?.name) && user.name === myProfile?.name) ||
                    (sortBy === "points" &&
                      stats?.leaderboard?.currentUser?.rank !== undefined &&
                      rank === stats.leaderboard.currentUser.rank &&
                      (!stats.leaderboard.currentUser.name ||
                        user.name === stats.leaderboard.currentUser.name));
                  const userAvatar = isMe ? resolveAvatarUrl(myProfile) : null;
                  return (
                    <div
                      key={`${rank}-${user.name}`}
                      className={`flex items-center justify-between gap-3 px-4 py-3 ${
                        isMe ? "bg-brand-soft" : ""
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <span className="w-6 text-center text-xs font-bold text-ink-muted tabular-nums font-data shrink-0">
                          {rank}
                        </span>
                        <PlayerAvatar
                          src={userAvatar}
                          name={user.name}
                          size="md"
                          highlight={isMe}
                        />
                        <div className="min-w-0">
                          <p
                            className={`truncate text-sm font-semibold ${
                              isMe ? "text-brand-deep font-bold" : "text-ink"
                            }`}
                          >
                            {isMe ? `${user.name} (You)` : user.name}
                          </p>
                          {user.username && (
                            <p className="truncate text-xs text-ink-muted">
                              @{user.username}
                            </p>
                          )}
                        </div>
                      </div>

                      <span
                        className={`shrink-0 text-xs sm:text-sm font-semibold tabular-nums font-data ${
                          isMe ? "text-brand-deep" : "text-ink"
                        }`}
                      >
                        {formatMetric(user, sortBy)}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
          </>
        )}
      </section>

      {/* 4. YOUR STATS STRIP (BELOW LEADERBOARD) */}
      <section className="space-y-3 pt-1">
        <p className="px-1 text-xs font-semibold uppercase tracking-wider text-ink-muted">
          Your Stats
        </p>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 rounded-2xl border border-line bg-surface p-4">
          <div>
            <p className="text-xs font-medium text-ink-muted">Rank</p>
            <p className="mt-1 font-heading text-xl font-extrabold text-ink tabular-nums font-data">
              {stats?.leaderboard?.currentUser?.rank
                ? `#${stats.leaderboard.currentUser.rank}`
                : "—"}
            </p>
          </div>

          <div>
            <p className="text-xs font-medium text-ink-muted">Points</p>
            <p className="mt-1 font-heading text-xl font-extrabold text-brand tabular-nums font-data">
              {stats?.points ?? 0}
            </p>
          </div>

          <div>
            <p className="text-xs font-medium text-ink-muted">Games</p>
            <p className="mt-1 font-heading text-xl font-extrabold text-ink tabular-nums font-data">
              {stats?.totalMatches ?? stats?.leaderboard?.currentUser?.totalMatches ?? 0}
            </p>
          </div>

          <div>
            <p className="text-xs font-medium text-ink-muted">Streak</p>
            <p className="mt-1 font-heading text-xl font-extrabold text-ink tabular-nums font-data">
              {stats?.streak ?? 0}{" "}
              <span className="text-xs font-medium text-ink-muted">d</span>
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setShowRulesModal(true)}
          className="flex min-h-[50px] w-full items-center justify-between rounded-2xl border border-line bg-surface px-4 py-3.5 text-left transition-colors hover:bg-surface-2/60 active:scale-[0.99]"
        >
          <div className="flex items-center gap-2.5">
            <Info className="h-4 w-4 text-brand shrink-0" strokeWidth={1.75} />
            <span className="text-sm font-semibold text-ink">How points work</span>
          </div>
          <ChevronRight className="h-4 w-4 text-ink-muted" strokeWidth={1.75} />
        </button>
      </section>

      {/* Inactivity Decay Policy Modal */}
      {showPenaltyModal && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/60 sm:p-4"
          onClick={() => setShowPenaltyModal(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full sm:max-w-md rounded-t-3xl sm:rounded-2xl bg-surface p-5 border-t sm:border border-line animate-rise pb-safe"
          >
            <div className="flex items-center justify-between pb-3 border-b border-line">
              <h2 className="font-heading text-base font-bold text-ink">
                Streak Decay Policy
              </h2>
              <button
                type="button"
                onClick={() => setShowPenaltyModal(false)}
                aria-label="Close"
                className="flex h-8 w-8 items-center justify-center rounded-full text-ink-muted hover:bg-surface-2"
              >
                <X className="h-4 w-4" strokeWidth={1.75} />
              </button>
            </div>
            <div className="mt-4 space-y-2.5 text-xs sm:text-sm text-ink-muted leading-relaxed">
              <p>
                <strong className="text-ink">5-Day Grace Rule:</strong> Play at least once
                every 5 days to keep your streak active.
              </p>
              <p>
                <strong className="text-ink">Decay:</strong> Every 5 inactive days reduces
                your streak by 1. Earned points are not deducted for inactivity.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowPenaltyModal(false)}
              className="mt-5 h-11 w-full rounded-xl bg-brand text-sm font-semibold text-[#000000] hover:bg-brand-hover"
            >
              Got it
            </button>
          </div>
        </div>
      )}

      {/* How Points Work Modal */}
      {showRulesModal && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/60 sm:p-4"
          onClick={() => setShowRulesModal(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full sm:max-w-md rounded-t-3xl sm:rounded-2xl bg-surface p-5 border-t sm:border border-line animate-rise pb-safe"
          >
            <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-line sm:hidden" />
            <div className="flex items-center justify-between pb-3 border-b border-line">
              <h2 className="font-heading text-base font-bold text-ink">How points work</h2>
              <button
                type="button"
                onClick={() => setShowRulesModal(false)}
                aria-label="Close"
                className="flex h-8 w-8 items-center justify-center rounded-full text-ink-muted hover:bg-surface-2"
              >
                <X className="h-4 w-4" strokeWidth={1.75} />
              </button>
            </div>

            <div className="mt-2 divide-y divide-line">
              <div className="flex min-h-[48px] items-center justify-between gap-3 py-2.5">
                <span className="text-sm font-semibold text-ink">Completed match</span>
                <span className="rounded-full bg-brand-soft px-2.5 py-1 text-xs font-bold text-brand tabular-nums font-data">
                  +10 pts
                </span>
              </div>
              <div className="flex min-h-[48px] items-center justify-between gap-3 py-2.5">
                <span className="text-sm font-semibold text-ink">Active streak</span>
                <span className="rounded-full bg-brand-soft px-2.5 py-1 text-xs font-bold text-brand tabular-nums font-data">
                  +1 day
                </span>
              </div>
              <div className="flex min-h-[48px] items-center justify-between gap-3 py-2.5">
                <span className="text-sm font-semibold text-ink">5-day grace window</span>
                <span className="rounded-full bg-surface-2 px-2.5 py-1 text-xs font-semibold text-ink-muted tabular-nums font-data">
                  Keeps streak
                </span>
              </div>
              <div className="flex min-h-[48px] items-center justify-between gap-3 py-2.5">
                <span className="text-sm font-semibold text-ink">Inactivity decay (5d+)</span>
                <span className="rounded-full bg-surface-2 px-2.5 py-1 text-xs font-semibold text-ink-muted tabular-nums font-data">
                  -1d streak
                </span>
              </div>
              <div className="flex min-h-[48px] items-center justify-between gap-3 py-2.5">
                <span className="text-sm font-semibold text-ink">Booking cancelled</span>
                <span className="rounded-full bg-error/10 px-2.5 py-1 text-xs font-bold text-error tabular-nums font-data">
                  -2 pts
                </span>
              </div>
              <div className="flex min-h-[48px] items-center justify-between gap-3 py-2.5">
                <span className="text-sm font-semibold text-ink">No show</span>
                <span className="rounded-full bg-error/10 px-2.5 py-1 text-xs font-bold text-error tabular-nums font-data">
                  -5 pts
                </span>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setShowRulesModal(false)}
              className="mt-4 h-11 w-full rounded-xl bg-brand text-sm font-semibold text-[#000000] hover:bg-brand-hover"
            >
              Done
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
