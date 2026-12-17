"use client";

import Link from "next/link";
import { useEffect, useState, FormEvent } from "react";
import {
  profileService,
  authService,
  gamificationService,
  turfService,
} from "@/services";
import { PROFILE_UPDATED_EVENT } from "@/services/profile.service";
import { getToken } from "@/lib/api";
import type { Turf, UserProfile } from "@/types/domain";
import { Button, Field, PlayerAvatar, resolveAvatarUrl, Spinner } from "@/components/ui";
import {
  Calendar,
  Settings,
  HelpCircle,
  MapPin,
  ChevronRight,
  Edit3,
  Trophy,
  Check,
  RefreshCw,
  AlertCircle,
  LogIn,
  Loader2,
  Camera,
  Bookmark,
  Bell,
  X,
  Trash2,
} from "lucide-react";

type ProfileState = "LOADING" | "READY" | "INCOMPLETE" | "ERROR" | "UNAUTHENTICATED";

type PlayerMiniStats = {
  matches: number;
  hours: number;
  rank: number | null;
};

type SavedTurfRow = {
  savedId?: string;
  turfDetails: Turf;
};

export default function ProfilePage() {
  const [state, setState] = useState<ProfileState>("LOADING");
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [phone, setPhone] = useState("");
  const [stats, setStats] = useState<PlayerMiniStats>({
    matches: 0,
    hours: 0,
    rank: null,
  });
  const [errorMsg, setErrorMsg] = useState("");
  const [saving, setSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState("");

  // Saved Turfs modal state
  const [savedOpen, setSavedOpen] = useState(false);
  const [savedLoading, setSavedLoading] = useState(false);
  const [savedTurfs, setSavedTurfs] = useState<SavedTurfRow[]>([]);

  // Incomplete profile setup fields
  const [name, setName] = useState("");
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [city, setCity] = useState("");
  const [stateName, setStateName] = useState("");
  const [pincode, setPincode] = useState("");
  const [preferredSport, setPreferredSport] = useState<"FOOTBALL" | "CRICKET">("FOOTBALL");

  const populateProfile = (p: UserProfile) => {
    setProfile(p);
    setName(p.name || "");
    setUsername(p.username || "");
    setEmail(p.email || "");
    setCity(p.city || p.currentCity || "");
    setStateName(p.state || "");
    setPincode(p.pincode || "");
    if (p.phone) setPhone(p.phone);
    if (p.preferredSport === "CRICKET" || p.preferredSport === "FOOTBALL") {
      setPreferredSport(p.preferredSport);
    }
  };

  const loadProfile = async () => {
    setState("LOADING");
    setErrorMsg("");
    setSaveSuccess("");

    const token = getToken();
    if (!token) {
      setState("UNAUTHENTICATED");
      return;
    }

    // Fetch gamification overview in parallel (non-blocking)
    gamificationService
      .overall()
      .then((res) => {
        const raw = res as Record<string, unknown>;
        const data = (raw?.data !== undefined ? raw.data : raw) as {
          totalMatches?: number;
          totalHours?: number;
          leaderboard?: {
            currentUser?: { rank?: number; totalMatches?: number; totalHours?: number };
          };
        };
        const current = data?.leaderboard?.currentUser;
        setStats({
          matches: data?.totalMatches ?? current?.totalMatches ?? 0,
          hours: data?.totalHours ?? current?.totalHours ?? 0,
          rank: current?.rank ?? null,
        });
      })
      .catch(() => {});

    try {
      const res = await profileService.get(Date.now());
      if (res && res.data) {
        populateProfile(res.data);
        setState("READY");
        return;
      }
    } catch (caughtError: unknown) {
      if ((caughtError as { status?: number })?.status === 401) {
        setState("UNAUTHENTICATED");
        return;
      }
    }

    try {
      const meRes = await authService.getMe(Date.now());
      const meData = meRes?.data;
      if (meData?.phone) setPhone(meData.phone);

      if (meData?.profile) {
        populateProfile(meData.profile);
        setState("READY");
      } else {
        setState("INCOMPLETE");
      }
    } catch (meError: unknown) {
      const errObj = meError as { status?: number; message?: string };
      if (errObj?.status === 401) {
        setState("UNAUTHENTICATED");
      } else {
        setErrorMsg(errObj?.message || "Could not load profile.");
        setState("ERROR");
      }
    }
  };

  useEffect(() => {
    void loadProfile();
    const handleProfileUpdated = (event: Event) => {
      const detail = (event as CustomEvent<Partial<UserProfile>>).detail;
      if (!detail) return;
      setProfile((prev) => (prev ? { ...prev, ...detail } : (detail as UserProfile)));
    };
    window.addEventListener(PROFILE_UPDATED_EVENT, handleProfileUpdated);
    return () => {
      window.removeEventListener(PROFILE_UPDATED_EVENT, handleProfileUpdated);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const openSavedTurfs = async () => {
    setSavedOpen(true);
    setSavedLoading(true);
    try {
      const res = await turfService.getSaved();
      const list = Array.isArray(res) ? res : res?.data ?? [];
      setSavedTurfs(list as SavedTurfRow[]);
    } catch {
      setSavedTurfs([]);
    } finally {
      setSavedLoading(false);
    }
  };

  const removeSavedTurf = async (turfId: string) => {
    setSavedTurfs((prev) => prev.filter((row) => row.turfDetails?.id !== turfId));
    try {
      await turfService.unsave(turfId);
    } catch {
      // ignore
    }
  };

  const handleCreateProfile = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setErrorMsg("");
    setSaveSuccess("");

    try {
      const createRes = await profileService.create({
        name: name.trim(),
        username: username.trim(),
        email: email.trim(),
        city: city.trim() || undefined,
        state: stateName.trim() || undefined,
        pincode: pincode.trim() || undefined,
        preferredSport,
        phone: phone || undefined,
      });

      if (createRes?.data) populateProfile(createRes.data);
      setState("READY");
      setSaveSuccess("Profile created.");
    } catch (saveErr: unknown) {
      setErrorMsg(
        (saveErr as { message?: string })?.message ||
          "Failed to create profile. Please check your inputs."
      );
    } finally {
      setSaving(false);
    }
  };

  if (state === "LOADING") {
    return (
      <div className="grid min-h-[60vh] place-items-center">
        <div className="flex flex-col items-center gap-3">
          <Spinner />
          <p className="text-xs font-semibold text-ink-muted">Loading profile...</p>
        </div>
      </div>
    );
  }

  if (state === "UNAUTHENTICATED") {
    return (
      <div className="mx-auto max-w-md px-4 py-16 text-center">
        <LogIn className="mx-auto h-8 w-8 text-brand mb-3" strokeWidth={1.75} />
        <h2 className="font-heading text-xl font-bold text-ink">Sign in required</h2>
        <p className="mt-1.5 text-sm text-ink-muted">
          Sign in to view your player card and bookings.
        </p>
        <Link
          href="/login"
          className="mt-6 inline-flex h-11 items-center justify-center rounded-xl bg-brand px-6 text-sm font-semibold text-[#000000] hover:bg-brand-hover"
        >
          Sign In
        </Link>
      </div>
    );
  }

  if (state === "ERROR") {
    return (
      <div className="mx-auto max-w-md px-4 py-16 text-center">
        <AlertCircle className="mx-auto h-8 w-8 text-error mb-3" strokeWidth={1.75} />
        <h2 className="font-heading text-xl font-bold text-ink">Could not load profile</h2>
        <p className="mt-1.5 text-sm text-ink-muted">{errorMsg}</p>
        <button
          onClick={loadProfile}
          className="mt-6 inline-flex h-11 items-center gap-2 rounded-xl bg-brand px-5 text-sm font-semibold text-[#000000] hover:bg-brand-hover"
        >
          <RefreshCw className="h-4 w-4" strokeWidth={1.75} />
          <span>Try Again</span>
        </button>
      </div>
    );
  }

  const displayCity = profile?.city || profile?.currentCity;
  const sportLabel =
    profile?.preferredSport === "CRICKET"
      ? "Cricket"
      : profile?.preferredSport === "FOOTBALL"
      ? "Football"
      : null;

  return (
    <div className="mx-auto max-w-3xl px-4 py-5 sm:px-6 sm:py-8 lg:px-8 space-y-6">
      {/* Clean Page Header */}
      <div className="flex items-center justify-between gap-3">
        <h1 className="font-heading text-2xl sm:text-3xl font-extrabold tracking-tight text-ink">
          {state === "INCOMPLETE" ? "Complete Profile" : "Profile"}
        </h1>
        {state === "READY" && (
          <Link
            href="/profile/edit"
            className="inline-flex h-10 items-center gap-1.5 rounded-full border border-line bg-surface-2 px-3.5 text-xs sm:text-sm font-semibold text-ink hover:bg-line/40 active:scale-95"
          >
            <Edit3 className="h-3.5 w-3.5 text-brand" strokeWidth={1.75} />
            <span>Edit</span>
          </Link>
        )}
      </div>

      {saveSuccess && (
        <div className="flex items-center gap-2 rounded-2xl border border-brand/30 bg-brand-soft p-3.5 text-xs sm:text-sm font-semibold text-brand-deep">
          <Check className="h-4 w-4 shrink-0" strokeWidth={2} />
          <span>{saveSuccess}</span>
        </div>
      )}

      {errorMsg && (
        <div className="flex items-center gap-2 rounded-2xl border border-error/25 bg-error/10 p-3.5 text-xs sm:text-sm font-semibold text-error">
          <AlertCircle className="h-4 w-4 shrink-0" strokeWidth={1.75} />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* ========================================================= */}
      {/* 1. PLAYER CARD HERO                                       */}
      {/* ========================================================= */}
      {state === "READY" && (
        <section className="rounded-2xl border border-line bg-surface p-5 sm:p-6">
          <div className="flex items-center gap-4">
            {/* Avatar with tap-to-edit camera badge */}
            <Link
              href="/profile/edit"
              aria-label="Edit avatar and profile"
              className="relative shrink-0 group active:scale-95 transition-transform"
            >
              <PlayerAvatar
                src={resolveAvatarUrl(profile)}
                name={profile?.name}
                size="xl"
                highlight={!resolveAvatarUrl(profile)}
                className="h-18 w-18 sm:h-20 sm:w-20 text-2xl"
              />
              <span className="absolute -bottom-0.5 -right-0.5 flex h-7 w-7 items-center justify-center rounded-full bg-brand text-[#000000] ring-2 ring-surface">
                <Camera className="h-3.5 w-3.5" strokeWidth={2} />
              </span>
            </Link>

            <div className="min-w-0 flex-1">
              <h2 className="font-heading text-xl sm:text-2xl font-extrabold tracking-tight text-ink truncate">
                {profile?.name}
              </h2>

              <div className="mt-1 flex flex-wrap items-center gap-2 text-xs font-medium text-ink-muted">
                <span className="truncate">@{profile?.username}</span>
                {displayCity && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-surface-2 px-2.5 py-0.5 text-ink">
                    <MapPin className="h-3 w-3 text-brand" strokeWidth={1.75} />
                    <span>{displayCity}</span>
                  </span>
                )}
                {sportLabel && (
                  <span className="rounded-full bg-brand-soft px-2.5 py-0.5 font-semibold text-brand-deep">
                    {sportLabel}
                  </span>
                )}
              </div>

              {(profile?.email || phone) && (
                <p className="mt-1.5 text-xs text-ink-muted truncate tabular-nums font-data">
                  {[profile?.email, phone ? `+91 ${phone}` : null]
                    .filter(Boolean)
                    .join(" · ")}
                </p>
              )}
            </div>
          </div>

          {/* 3-Column Inline Stat Strip */}
          <div className="mt-5 grid grid-cols-3 divide-x divide-line border-t border-line pt-4 text-center">
            <div>
              <p className="font-heading text-xl sm:text-2xl font-extrabold text-ink tabular-nums font-data">
                {stats.matches}
              </p>
              <p className="mt-0.5 text-xs font-medium text-ink-muted">Matches</p>
            </div>
            <div>
              <p className="font-heading text-xl sm:text-2xl font-extrabold text-ink tabular-nums font-data">
                {stats.hours % 1 === 0 ? stats.hours : stats.hours.toFixed(1)}
              </p>
              <p className="mt-0.5 text-xs font-medium text-ink-muted">Hours</p>
            </div>
            <div>
              <p className="font-heading text-xl sm:text-2xl font-extrabold text-brand tabular-nums font-data">
                {stats.rank ? `#${stats.rank}` : "—"}
              </p>
              <p className="mt-0.5 text-xs font-medium text-ink-muted">Rank</p>
            </div>
          </div>
        </section>
      )}

      {/* ========================================================= */}
      {/* INCOMPLETE PROFILE SETUP (FIRST-TIME USERS)               */}
      {/* ========================================================= */}
      {state === "INCOMPLETE" && (
        <form
          onSubmit={handleCreateProfile}
          className="rounded-2xl border border-line bg-surface p-5 sm:p-6 space-y-4"
        >
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-ink-muted mb-1.5">
                Full Name *
              </label>
              <Field
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
                placeholder="e.g. Rahul Sharma"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-ink-muted mb-1.5">
                Username *
              </label>
              <div className="relative">
                <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-xs font-semibold text-ink-muted">
                  @
                </span>
                <Field
                  className="pl-8"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  required
                  placeholder="rahul_plays"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-ink-muted mb-1.5">
                Email Address *
              </label>
              <Field
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                placeholder="rahul@example.com"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-ink-muted mb-1.5">
                Primary Sport
              </label>
              <div
                role="radiogroup"
                aria-label="Primary sport"
                className="grid min-h-[44px] grid-cols-2 gap-1 rounded-xl border border-line bg-surface-2 p-1"
              >
                {(
                  [
                    { value: "FOOTBALL", label: "Football" },
                    { value: "CRICKET", label: "Cricket" },
                  ] as const
                ).map((opt) => {
                  const active = preferredSport === opt.value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      role="radio"
                      aria-checked={active}
                      onClick={() => setPreferredSport(opt.value)}
                      className={`rounded-lg text-xs sm:text-sm font-semibold transition-colors ${
                        active
                          ? "bg-brand text-[#000000]"
                          : "text-ink-muted hover:text-ink"
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-ink-muted mb-1.5">
                City
              </label>
              <Field
                value={city}
                onChange={(e) => setCity(e.target.value)}
                placeholder="Mumbai"
              />
            </div>
          </div>

          <Button
            type="submit"
            disabled={saving || !name.trim() || !username.trim() || !email.trim()}
            className="w-full"
          >
            {saving ? (
              <span className="flex items-center gap-2">
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>Creating...</span>
              </span>
            ) : (
              "Create Profile"
            )}
          </Button>
        </form>
      )}

      {/* ========================================================= */}
      {/* 2. QUICK ACTIONS GROUP                                    */}
      {/* ========================================================= */}
      <section className="space-y-2">
        <p className="px-1 text-xs font-semibold uppercase tracking-wider text-ink-muted">
          Quick Actions
        </p>
        <div className="overflow-hidden rounded-2xl border border-line bg-surface divide-y divide-line">
          <Link
            href="/profile/edit"
            className="flex min-h-[52px] items-center justify-between px-4 py-3 transition-colors hover:bg-surface-2/60 active:bg-surface-2"
          >
            <div className="flex items-center gap-3 min-w-0">
              <Edit3 className="h-5 w-5 shrink-0 text-ink-muted" strokeWidth={1.75} />
              <span className="text-sm font-semibold text-ink">Edit Profile</span>
            </div>
            <ChevronRight className="h-4 w-4 text-ink-muted/60 shrink-0" strokeWidth={1.75} />
          </Link>

          <Link
            href="/bookings"
            className="flex min-h-[52px] items-center justify-between px-4 py-3 transition-colors hover:bg-surface-2/60 active:bg-surface-2"
          >
            <div className="flex items-center gap-3 min-w-0">
              <Calendar className="h-5 w-5 shrink-0 text-ink-muted" strokeWidth={1.75} />
              <span className="text-sm font-semibold text-ink">My Bookings</span>
            </div>
            <ChevronRight className="h-4 w-4 text-ink-muted/60 shrink-0" strokeWidth={1.75} />
          </Link>

          <button
            type="button"
            onClick={openSavedTurfs}
            className="flex min-h-[52px] w-full items-center justify-between px-4 py-3 text-left transition-colors hover:bg-surface-2/60 active:bg-surface-2"
          >
            <div className="flex items-center gap-3 min-w-0">
              <Bookmark className="h-5 w-5 shrink-0 text-ink-muted" strokeWidth={1.75} />
              <span className="text-sm font-semibold text-ink">Saved Turfs</span>
            </div>
            <ChevronRight className="h-4 w-4 text-ink-muted/60 shrink-0" strokeWidth={1.75} />
          </button>

          <Link
            href="/notifications"
            className="flex min-h-[52px] items-center justify-between px-4 py-3 transition-colors hover:bg-surface-2/60 active:bg-surface-2"
          >
            <div className="flex items-center gap-3 min-w-0">
              <Bell className="h-5 w-5 shrink-0 text-ink-muted" strokeWidth={1.75} />
              <span className="text-sm font-semibold text-ink">Notifications</span>
            </div>
            <ChevronRight className="h-4 w-4 text-ink-muted/60 shrink-0" strokeWidth={1.75} />
          </Link>
        </div>
      </section>

      {/* ========================================================= */}
      {/* 3. PREFERENCES & SUPPORT GROUP                            */}
      {/* ========================================================= */}
      <section className="space-y-2">
        <p className="px-1 text-xs font-semibold uppercase tracking-wider text-ink-muted">
          Preferences &amp; Support
        </p>
        <div className="overflow-hidden rounded-2xl border border-line bg-surface divide-y divide-line">
          <Link
            href="/leaderboard"
            className="flex min-h-[52px] items-center justify-between px-4 py-3 transition-colors hover:bg-surface-2/60 active:bg-surface-2"
          >
            <div className="flex items-center gap-3 min-w-0">
              <Trophy className="h-5 w-5 shrink-0 text-ink-muted" strokeWidth={1.75} />
              <span className="text-sm font-semibold text-ink">Rankings</span>
            </div>
            <ChevronRight className="h-4 w-4 text-ink-muted/60 shrink-0" strokeWidth={1.75} />
          </Link>

          <Link
            href="/settings"
            className="flex min-h-[52px] items-center justify-between px-4 py-3 transition-colors hover:bg-surface-2/60 active:bg-surface-2"
          >
            <div className="flex items-center gap-3 min-w-0">
              <Settings className="h-5 w-5 shrink-0 text-ink-muted" strokeWidth={1.75} />
              <span className="text-sm font-semibold text-ink">Settings</span>
            </div>
            <ChevronRight className="h-4 w-4 text-ink-muted/60 shrink-0" strokeWidth={1.75} />
          </Link>

          <Link
            href="/support"
            className="flex min-h-[52px] items-center justify-between px-4 py-3 transition-colors hover:bg-surface-2/60 active:bg-surface-2"
          >
            <div className="flex items-center gap-3 min-w-0">
              <HelpCircle className="h-5 w-5 shrink-0 text-ink-muted" strokeWidth={1.75} />
              <span className="text-sm font-semibold text-ink">Help &amp; Support</span>
            </div>
            <ChevronRight className="h-4 w-4 text-ink-muted/60 shrink-0" strokeWidth={1.75} />
          </Link>
        </div>
      </section>

      {/* ========================================================= */}
      {/* SAVED TURFS MODAL / SHEET                                 */}
      {/* ========================================================= */}
      {savedOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/60 sm:p-4"
          onClick={() => setSavedOpen(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Saved turfs"
            onClick={(e) => e.stopPropagation()}
            className="w-full sm:max-w-md rounded-t-3xl sm:rounded-2xl border-t sm:border border-line bg-surface p-5 pb-safe animate-rise max-h-[80vh] flex flex-col"
          >
            <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-line sm:hidden" />
            <div className="flex items-center justify-between pb-3 border-b border-line">
              <h3 className="font-heading text-base font-bold text-ink">Saved Turfs</h3>
              <button
                type="button"
                onClick={() => setSavedOpen(false)}
                aria-label="Close"
                className="flex h-8 w-8 items-center justify-center rounded-full text-ink-muted hover:bg-surface-2"
              >
                <X className="h-4 w-4" strokeWidth={1.75} />
              </button>
            </div>

            <div className="mt-3 flex-1 overflow-y-auto divide-y divide-line">
              {savedLoading ? (
                <div className="py-10 flex justify-center">
                  <Spinner />
                </div>
              ) : savedTurfs.length === 0 ? (
                <div className="py-10 text-center">
                  <Bookmark className="mx-auto h-7 w-7 text-ink-muted mb-2" strokeWidth={1.75} />
                  <p className="text-sm font-semibold text-ink">No saved turfs</p>
                  <p className="mt-1 text-xs text-ink-muted">
                    Bookmark grounds from Explore to access them quickly.
                  </p>
                </div>
              ) : (
                savedTurfs.map((row) => {
                  const t = row.turfDetails;
                  if (!t) return null;
                  return (
                    <div
                      key={t.id}
                      className="flex items-center justify-between gap-3 py-3"
                    >
                      <Link
                        href={`/turfs/${t.id}`}
                        onClick={() => setSavedOpen(false)}
                        className="min-w-0 flex-1"
                      >
                        <p className="text-sm font-semibold text-ink truncate">{t.name}</p>
                        <p className="text-xs text-ink-muted truncate">
                          {[t.address, t.city].filter(Boolean).join(", ") || "Sports Venue"}
                        </p>
                      </Link>
                      <button
                        type="button"
                        onClick={() => void removeSavedTurf(t.id)}
                        aria-label={`Remove ${t.name}`}
                        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-ink-muted hover:bg-error/10 hover:text-error"
                      >
                        <Trash2 className="h-4 w-4" strokeWidth={1.75} />
                      </button>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
