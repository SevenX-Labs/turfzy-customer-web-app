"use client";

import { useEffect, useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import { gamificationService } from "@/services";
import { Spinner } from "@/components/ui";
import { useToast } from "@/components/toast";
import { 
  Trophy, Flame, Clock, Award, Star, RefreshCw, 
  Play, Sparkles, ShieldAlert, Info, ShieldCheck
} from "lucide-react";

interface LeaderboardUser {
  name: string;
  points: number;
  totalMatches?: number;
  totalHours?: number;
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

export default function LeaderboardPage() {
  const router = useRouter();
  const { toast } = useToast();
  const [stats, setStats] = useState<GamificationStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [sortBy, setSortBy] = useState<"points" | "totalMatches" | "totalHours">("points");
  const [leaderboardList, setLeaderboardList] = useState<any[]>([]);
  const [leaderboardLoading, setLeaderboardLoading] = useState(false);
  const [showPenaltyModal, setShowPenaltyModal] = useState(false);
  const [showRulesModal, setShowRulesModal] = useState(false);

  const fetchOverallStats = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    try {
      const res = await gamificationService.overall();
      const data = (res && (res as any).data !== undefined ? (res as any).data : res) as GamificationStats;
      setStats(data);
      if (data && data.inactivityPenaltyApplied && data.penaltyReason) {
        setShowPenaltyModal(true);
      }
    } catch (err: any) {
      toast("Error loading stats", "error", err.message || "Failed to load overall stats.");
    } finally {
      if (!silent) setLoading(false);
    }
  }, [toast]);

  const fetchFilteredLeaderboard = useCallback(async () => {
    setLeaderboardLoading(true);
    try {
      let res;
      if (sortBy === "points") {
        res = await gamificationService.leaderboardByPoints();
      } else if (sortBy === "totalMatches") {
        res = await gamificationService.leaderboardByMatches();
      } else {
        res = await gamificationService.leaderboardByHours();
      }
      const list = (res && (res as any).data !== undefined ? (res as any).data : res) as any[];
      setLeaderboardList(list || []);
    } catch (err: any) {
      toast("Error loading leaderboard", "error", err.message || "Failed to sort leaderboard.");
    } finally {
      setLeaderboardLoading(false);
    }
  }, [sortBy, toast]);

  useEffect(() => {
    fetchOverallStats();
  }, [fetchOverallStats]);

  useEffect(() => {
    fetchFilteredLeaderboard();
  }, [sortBy, fetchFilteredLeaderboard]);

  // Listen to the custom gamification-update event dispatched from AppShell
  useEffect(() => {
    const handleGamificationUpdate = () => {
      fetchOverallStats(true);
      fetchFilteredLeaderboard();
    };

    window.addEventListener("gamification-update", handleGamificationUpdate);
    return () => {
      window.removeEventListener("gamification-update", handleGamificationUpdate);
    };
  }, [fetchOverallStats, fetchFilteredLeaderboard]);

  if (loading) {
    return (
      <div className="grid min-h-[60vh] place-items-center">
        <div className="flex flex-col items-center gap-3">
          <Spinner />
          <p className="text-xs font-bold uppercase tracking-wider text-zinc-500">Loading Player Arena...</p>
        </div>
      </div>
    );
  }

  const handleBookNow = () => {
    router.push("/turfs");
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-5 sm:px-6 sm:py-8 lg:px-8">
      {/* ========================================================= */}
      {/* 1. PAGE HEADER                                            */}
      {/* ========================================================= */}
      <header className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="inline-flex items-center gap-2 text-xs font-semibold text-[#174E36]">
            <Trophy className="h-3.5 w-3.5 text-[#16803C]" />
            <span>Player Arena &amp; Rankings</span>
          </div>
          <h1 className="mt-1 font-heading text-[26px] sm:text-[30px] lg:text-[34px] font-extrabold tracking-tight text-[#1C1C1C] leading-[1.2]">
            Player Leaderboard
          </h1>
          <p className="mt-1 text-xs sm:text-sm text-[#525252] leading-relaxed">
            Track your progress, build streaks, and see how you rank across city players.
          </p>
        </div>

        <button
          onClick={() => {
            fetchOverallStats();
            fetchFilteredLeaderboard();
            toast("Stats Refreshed", "success", "Your standings are up to date.");
          }}
          className="self-start sm:self-auto inline-flex items-center gap-1.5 rounded-xl border border-[#E5E7E3] bg-white px-4 py-2.5 text-sm font-semibold text-[#1C1C1C] shadow-2xs transition hover:bg-[#F7F8F6] active:scale-95"
        >
          <RefreshCw className="h-3.5 w-3.5 text-[#525252]" />
          <span>Refresh Stats</span>
        </button>
      </header>

      {/* Inactivity Penalty Banner */}
      {stats?.inactivityPenaltyApplied && stats.penaltyReason && (
        <div className="mb-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 rounded-2xl border border-amber-200 bg-amber-50 p-4 shadow-2xs">
          <div className="flex gap-3">
            <div className="mt-0.5 rounded-xl bg-amber-100 p-2 text-[#D97706] shrink-0">
              <ShieldAlert className="h-4 w-4" />
            </div>
            <div>
              <h3 className="text-xs font-bold text-amber-950">Inactivity Notice</h3>
              <p className="mt-0.5 text-xs text-amber-900 leading-relaxed">{stats.penaltyReason}</p>
            </div>
          </div>
          <button
            onClick={() => setShowPenaltyModal(true)}
            className="text-xs font-semibold text-amber-950 underline hover:text-amber-800 shrink-0"
          >
            Policy details
          </button>
        </div>
      )}

      {/* Main Grid: Left Column for Personal Stats, Right Column for Leaderboard */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Side: Stats and Nudges (5 cols) */}
        <section className="lg:col-span-5 space-y-4">
          {/* Nudge Banner Card */}
          <div className="rounded-2xl border border-[#E5E7E3] bg-white p-5 shadow-2xs">
            <div className="flex items-center gap-2">
              <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#EAF7E3] text-[#174E36]">
                <Sparkles className="h-4 w-4 stroke-[2]" />
              </span>
              <span className="text-xs font-bold text-[#174E36]">
                Match Day Tip
              </span>
            </div>

            <p className="mt-3 font-heading text-[16px] sm:text-[17px] font-bold leading-snug text-[#1C1C1C]">
              {stats?.nudge || "Keep playing to rank up and maintain your streak!"}
            </p>

            <button
              onClick={handleBookNow}
              className="mt-4 inline-flex items-center gap-2 rounded-xl bg-[#174E36] px-4 py-2.5 text-sm font-semibold text-white shadow-2xs transition hover:bg-[#123e2b] active:scale-95"
            >
              <span>Book a Game Now</span>
              <Play className="h-3 w-3 fill-white" />
            </button>
          </div>

          {/* Unified Personal Statistics Cards */}
          <div className="grid grid-cols-2 gap-3">
            {/* Rank Card */}
            <div className="rounded-2xl border border-[#E5E7E3] bg-white p-4 shadow-2xs">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#EAF7E3] text-[#174E36]">
                <Trophy className="h-4 w-4 stroke-[2]" />
              </div>
              <p className="mt-3 font-heading text-2xl sm:text-3xl font-extrabold tracking-tight text-[#1C1C1C] tabular-nums font-data">
                #{stats?.leaderboard?.currentUser?.rank ?? "—"}
              </p>
              <p className="mt-0.5 text-xs font-medium text-[#525252]">Current Rank</p>
            </div>

            {/* Total Points */}
            <div className="rounded-2xl border border-[#E5E7E3] bg-white p-4 shadow-2xs">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#EAF7E3] text-[#174E36]">
                <Star className="h-4 w-4 stroke-[2]" />
              </div>
              <p className="mt-3 font-heading text-2xl sm:text-3xl font-extrabold tracking-tight text-[#174E36] tabular-nums font-data">
                {stats?.points ?? 0}
              </p>
              <p className="mt-0.5 text-xs font-medium text-[#525252]">Total Points</p>
            </div>

            {/* Matches Played */}
            <div className="rounded-2xl border border-[#E5E7E3] bg-white p-4 shadow-2xs">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#F7F8F6] text-[#525252]">
                <Award className="h-4 w-4 stroke-[2]" />
              </div>
              <p className="mt-3 font-heading text-2xl sm:text-3xl font-extrabold tracking-tight text-[#1C1C1C] tabular-nums font-data">
                {stats?.totalMatches ?? 0}
              </p>
              <p className="mt-0.5 text-xs font-medium text-[#525252]">Games Played</p>
            </div>

            {/* Active Streak */}
            <div className="rounded-2xl border border-[#E5E7E3] bg-white p-4 shadow-2xs">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-50 text-[#D97706]">
                <Flame className="h-4 w-4 stroke-[2]" />
              </div>
              <p className="mt-3 font-heading text-2xl sm:text-3xl font-extrabold tracking-tight text-[#1C1C1C] tabular-nums font-data">
                {stats?.streak ?? 0} <span className="text-xs font-semibold text-[#525252] font-sans">days</span>
              </p>
              <p className="mt-0.5 text-xs font-medium text-[#525252]">Active Streak</p>
            </div>
          </div>

          {/* Gamification Rules Link Banner */}
          <div className="rounded-2xl border border-[#E5E7E3] bg-white p-4 shadow-2xs flex items-center justify-between">
            <div className="flex items-center gap-3 min-w-0">
              <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#F7F8F6] text-[#174E36] shrink-0">
                <Info className="h-4 w-4 stroke-[2]" />
              </div>
              <div className="min-w-0">
                <p className="text-xs sm:text-sm font-semibold text-[#1C1C1C]">How points work?</p>
                <p className="text-xs text-[#525252] truncate">Earn +10 pts on completed matches</p>
              </div>
            </div>
            <button
              onClick={() => setShowRulesModal(true)}
              className="text-xs sm:text-sm font-semibold text-[#174E36] hover:underline shrink-0 ml-2"
            >
              View Rules
            </button>
          </div>
        </section>

        {/* Right Side: Leaderboard System (7 cols) */}
        <section className="lg:col-span-7">
          <div className="overflow-hidden rounded-2xl border border-[#E5E7E3] bg-white shadow-2xs">
            {/* Header + Tabs Selector */}
            <div className="border-b border-[#E5E7E3] bg-[#F7F8F6] p-4">
              <div className="flex items-center justify-between mb-3">
                <div>
                  <h2 className="font-heading text-base font-bold text-[#1C1C1C]">City Rankings</h2>
                  <p className="text-xs text-[#525252]">Live standings across active players</p>
                </div>
                <div className="flex items-center gap-1.5 text-xs font-semibold text-[#16803C] bg-[#EAF7E3] px-2.5 py-1 rounded-full">
                  <ShieldCheck className="h-3.5 w-3.5 stroke-[2]" />
                  <span>Verified</span>
                </div>
              </div>

              {/* Sorting Tabs */}
              <div className="grid grid-cols-3 gap-1 rounded-xl bg-[#E5E7E3]/60 p-1">
                <button
                  onClick={() => setSortBy("points")}
                  className={`flex items-center justify-center gap-1.5 rounded-lg py-1.5 text-xs sm:text-sm font-semibold transition-all ${
                    sortBy === "points"
                      ? "bg-[#174E36] text-white shadow-2xs"
                      : "text-[#525252] hover:text-[#1C1C1C]"
                  }`}
                >
                  <Trophy className="h-3.5 w-3.5" />
                  <span>Points</span>
                </button>

                <button
                  onClick={() => setSortBy("totalMatches")}
                  className={`flex items-center justify-center gap-1.5 rounded-lg py-1.5 text-xs sm:text-sm font-semibold transition-all ${
                    sortBy === "totalMatches"
                      ? "bg-[#174E36] text-white shadow-2xs"
                      : "text-[#525252] hover:text-[#1C1C1C]"
                  }`}
                >
                  <Award className="h-3.5 w-3.5" />
                  <span>Matches</span>
                </button>

                <button
                  onClick={() => setSortBy("totalHours")}
                  className={`flex items-center justify-center gap-1.5 rounded-lg py-1.5 text-xs sm:text-sm font-semibold transition-all ${
                    sortBy === "totalHours"
                      ? "bg-[#174E36] text-white shadow-2xs"
                      : "text-[#525252] hover:text-[#1C1C1C]"
                  }`}
                >
                  <Clock className="h-3.5 w-3.5" />
                  <span>Hours</span>
                </button>
              </div>
            </div>

            {/* Leaderboard Rows */}
            <div className="p-3 sm:p-4 min-h-[340px] relative">
              {leaderboardLoading ? (
                <div className="absolute inset-0 bg-white/80 backdrop-blur-2xs grid place-items-center z-10">
                  <Spinner />
                </div>
              ) : null}

              {leaderboardList.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-16 text-center">
                  <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#EAF7E3] text-[#174E36] mb-3">
                    <Award className="h-6 w-6 stroke-[1.8]" />
                  </div>
                  <p className="font-heading text-sm font-semibold text-[#1C1C1C]">No rankings recorded yet</p>
                  <p className="text-xs text-[#525252] mt-1">Book your first match to claim rank #1!</p>
                </div>
              ) : (
                <div className="space-y-1.5">
                  {leaderboardList.map((user, idx) => {
                    const rank = idx + 1;
                    const isCurrentUser = user.name === "You" || user.isCurrentUser;

                    let rankBadge = "bg-[#F7F8F6] text-[#525252] border-[#E5E7E3]";
                    if (rank === 1) {
                      rankBadge = "bg-amber-100 text-amber-900 border-amber-300 font-bold";
                    } else if (rank === 2) {
                      rankBadge = "bg-slate-100 text-slate-800 border-slate-300 font-bold";
                    } else if (rank === 3) {
                      rankBadge = "bg-amber-50 text-amber-900 border-amber-200 font-bold";
                    }

                    return (
                      <div
                        key={idx}
                        className={`flex items-center justify-between rounded-xl border p-3 transition-colors ${
                          isCurrentUser
                            ? "border-[#174E36] bg-[#EAF7E3]/40"
                            : "border-[#E5E7E3]/80 bg-white hover:bg-[#F7F8F6]"
                        }`}
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          {/* Rank indicator */}
                          <div
                            className={`flex h-7 w-7 items-center justify-center rounded-lg border text-xs font-bold tabular-nums font-data shrink-0 ${rankBadge}`}
                          >
                            {rank}
                          </div>

                          {/* Player details */}
                          <div className="min-w-0">
                            <p
                              className={`text-xs sm:text-sm truncate ${
                                isCurrentUser
                                  ? "font-bold text-[#174E36]"
                                  : "font-semibold text-[#1C1C1C]"
                              }`}
                            >
                              {isCurrentUser ? `${user.name} (You)` : user.name}
                            </p>
                            <p className="text-xs text-[#525252] tabular-nums font-data">
                              {sortBy === "points"
                                ? `${user.points} Points`
                                : sortBy === "totalMatches"
                                ? `${user.totalMatches || user.matches || 0} Matches`
                                : `${user.totalHours || user.hours || 0} Hours`}
                            </p>
                          </div>
                        </div>

                        {/* Metric Value */}
                        <div className="text-right shrink-0">
                          <span className="font-heading text-xs sm:text-sm font-bold text-[#174E36] tabular-nums font-data">
                            {sortBy === "points" && `${user.points} pts`}
                            {sortBy === "totalMatches" && `${user.totalMatches || 0} games`}
                            {sortBy === "totalHours" &&
                              `${
                                (user.totalHours || 0) % 1 === 0
                                  ? user.totalHours || 0
                                  : (user.totalHours || 0).toFixed(1)
                              }h`}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Compact Current User Rank Bar */}
            {stats?.leaderboard?.currentUser && (
              <div className="bg-[#174E36] text-white p-3.5 sm:p-4 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#43B512] text-[#174E36] font-heading font-extrabold text-xs tabular-nums font-data shadow-2xs">
                    #{stats.leaderboard.currentUser.rank}
                  </div>
                  <div>
                    <p className="text-xs sm:text-sm font-bold text-white">Your Rank</p>
                    <p className="text-xs text-[#EAF7E3] tabular-nums font-data">
                      {stats.leaderboard.currentUser.points} points overall
                    </p>
                  </div>
                </div>

                <span className="rounded-full bg-white/15 px-3 py-1 text-xs font-semibold text-[#EAF7E3]">
                  {stats.leaderboard.currentUser.rank <= 10 ? "Top 10 Player" : "Challenger"}
                </span>
              </div>
            )}
          </div>
        </section>
      </div>

      {/* Inactivity Rules Modal */}
      {showPenaltyModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl border border-[#E5E7E3] animate-in zoom-in-95 duration-200">
            <div className="flex items-center gap-3 text-amber-700">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-100">
                <ShieldAlert className="h-5 w-5" />
              </div>
              <h2 className="font-heading text-lg font-bold text-[#1C1C1C]">Inactivity Decay Policy</h2>
            </div>
            
            <div className="mt-4 space-y-3.5">
              <p className="text-sm text-[#525252] leading-relaxed">
                To maintain a fair and competitive leaderboard, Turfzy rewards active players. Here is how decay functions:
              </p>
              
              <div className="rounded-xl bg-amber-50/70 p-4 border border-amber-200 space-y-2.5">
                <div className="flex items-start gap-2.5">
                  <span className="h-1.5 w-1.5 rounded-full bg-amber-600 mt-2 shrink-0" />
                  <p className="text-xs sm:text-sm text-amber-950 leading-relaxed">
                    <strong>5-Day Grace Rule:</strong> A streak remains active if you play a game within 5 days of your last session.
                  </p>
                </div>
                <div className="flex items-start gap-2.5">
                  <span className="h-1.5 w-1.5 rounded-full bg-amber-600 mt-2 shrink-0" />
                  <p className="text-xs sm:text-sm text-amber-950 leading-relaxed">
                    <strong>Progressive Decay:</strong> For every 5 consecutive days without completing a booking, your active streak decreases by 1. No points are deducted.
                  </p>
                </div>
              </div>

              <p className="text-xs sm:text-sm text-[#525252] leading-relaxed">
                Book a new game to stop decay, rebuild your streak, and start earning bonus points again!
              </p>
            </div>
            
            <div className="mt-6 flex justify-end">
              <button
                onClick={() => setShowPenaltyModal(false)}
                className="w-full sm:w-auto rounded-xl bg-[#174E36] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#123e2b] transition active:scale-95 shadow-2xs"
              >
                Got it, let&apos;s play!
              </button>
            </div>
          </div>
        </div>
      )}

      {/* How to Earn Points Rules Modal */}
      {showRulesModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl border border-[#E5E7E3] animate-in zoom-in-95 duration-200">
            <div className="flex items-center gap-3 text-[#174E36]">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#EAF7E3] text-[#174E36]">
                <Trophy className="h-5 w-5" />
              </div>
              <h2 className="font-heading text-lg font-bold text-[#1C1C1C]">How to Earn Points</h2>
            </div>
            
            <div className="mt-4 space-y-3">
              <p className="text-sm text-[#525252] leading-relaxed">
                Earn points, build streaks, and climb the Turfzy leaderboard by playing regularly!
              </p>
              
              <div className="space-y-2.5">
                <div className="rounded-xl bg-[#EAF7E3]/60 p-3.5 border border-[#174E36]/20 flex items-start gap-3">
                  <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-[#174E36] text-white text-xs font-bold tabular-nums font-data shrink-0">1</span>
                  <div className="text-xs sm:text-sm text-[#1C1C1C] leading-relaxed">
                    <strong>Match Completion:</strong> Earn <strong className="text-[#174E36]">+10 Points</strong> and <strong className="text-[#174E36]">+1 Streak day</strong> on every completed booking.
                  </div>
                </div>

                <div className="rounded-xl bg-amber-50/70 p-3.5 border border-amber-200 flex items-start gap-3">
                  <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-amber-200 text-amber-900 text-xs font-bold tabular-nums font-data shrink-0">2</span>
                  <div className="text-xs sm:text-sm text-[#1C1C1C] leading-relaxed">
                    <strong>5-Day Grace Rule:</strong> Play at least once every 5 days to preserve streak progression.
                  </div>
                </div>

                <div className="rounded-xl bg-red-50/70 p-3.5 border border-red-200 flex items-start gap-3">
                  <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-red-200 text-red-900 text-xs font-bold tabular-nums font-data shrink-0">3</span>
                  <div className="text-xs sm:text-sm text-[#1C1C1C] leading-relaxed">
                    <strong>Penalties:</strong> Cancelling deducts <strong className="text-red-700">-2 Pts</strong>. No Show deducts <strong className="text-red-700">-5 Pts</strong>.
                  </div>
                </div>
              </div>
            </div>
            
            <div className="mt-6 flex justify-end">
              <button
                onClick={() => setShowRulesModal(false)}
                className="w-full sm:w-auto rounded-xl bg-[#174E36] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#123e2b] transition active:scale-95 shadow-2xs"
              >
                Close Guidance
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
