"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { authService, settingsService, turfService } from "@/services";
import { clearToken } from "@/lib/api";
import type { Turf } from "@/types/domain";
import { useTheme, type Theme } from "@/components/theme-provider";
import { Spinner } from "@/components/ui";
import {
  Bell,
  Bookmark,
  Calendar,
  Check,
  ChevronRight,
  FileText,
  HelpCircle,
  KeyRound,
  LogOut,
  Monitor,
  Moon,
  Shield,
  Sun,
  Tag,
  Trash2,
  UserPen,
  X,
  AlertCircle,
} from "lucide-react";

type NotificationPrefs = {
  bookingAlerts: boolean;
  offerAlerts: boolean;
  reminderAlerts?: boolean;
};

type SavedTurfRow = {
  savedId?: string;
  turfDetails: Turf;
};

const THEME_OPTIONS: { value: Theme; label: string; icon: typeof Sun }[] = [
  { value: "light", label: "Light", icon: Sun },
  { value: "dark", label: "Dark", icon: Moon },
  { value: "system", label: "System", icon: Monitor },
];

export default function SettingsPage() {
  const router = useRouter();
  const { theme, setTheme } = useTheme();
  const [settings, setSettings] = useState<NotificationPrefs | null>(null);
  const [savedToast, setSavedToast] = useState("");
  const [error, setError] = useState("");
  const [logoutModalOpen, setLogoutModalOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  // Saved Turfs sheet/modal
  const [savedOpen, setSavedOpen] = useState(false);
  const [savedLoading, setSavedLoading] = useState(false);
  const [savedTurfs, setSavedTurfs] = useState<SavedTurfRow[]>([]);

  // MPIN Security modal
  const [mpinOpen, setMpinOpen] = useState(false);
  const [mpinMode, setMpinMode] = useState<"change" | "create">("change");
  const [currentMpin, setCurrentMpin] = useState("");
  const [newMpin, setNewMpin] = useState("");
  const [confirmMpin, setConfirmMpin] = useState("");
  const [mpinBusy, setMpinBusy] = useState(false);
  const [mpinFeedback, setMpinFeedback] = useState("");
  const [mpinError, setMpinError] = useState("");

  useEffect(() => {
    let active = true;
    settingsService
      .notifications()
      .then((r) => {
        if (active) {
          const d = r.data as NotificationPrefs & { promotions?: boolean };
          setSettings({
            bookingAlerts: Boolean(d?.bookingAlerts ?? true),
            offerAlerts: Boolean(d?.offerAlerts ?? d?.promotions ?? true),
            reminderAlerts: Boolean(d?.reminderAlerts ?? true),
          });
        }
      })
      .catch(() => {
        if (active) {
          setSettings({
            bookingAlerts: true,
            offerAlerts: true,
            reminderAlerts: true,
          });
        }
      });
    return () => {
      active = false;
    };
  }, []);

  const toggleNotification = async (key: keyof NotificationPrefs) => {
    if (!settings) return;
    const prev = settings;
    const next: NotificationPrefs = { ...settings, [key]: !settings[key] };
    setSettings(next);
    setError("");
    setSavedToast("");

    try {
      await settingsService.updateNotifications(next);
      setSavedToast("Saved");
      window.setTimeout(() => setSavedToast(""), 2000);
    } catch {
      setSettings(prev);
      setError("Could not update notification setting.");
    }
  };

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

  const submitMpin = async (e: React.FormEvent) => {
    e.preventDefault();
    setMpinError("");
    setMpinFeedback("");

    if (!/^\d{4}$|^\d{6}$/.test(newMpin)) {
      setMpinError("MPIN must be 4 or 6 digits.");
      return;
    }
    if (newMpin !== confirmMpin) {
      setMpinError("MPIN entries do not match.");
      return;
    }

    setMpinBusy(true);
    try {
      if (mpinMode === "change") {
        await authService.changeMpin(currentMpin, newMpin, confirmMpin);
        setMpinFeedback("MPIN updated.");
      } else {
        await authService.createMpin(newMpin, confirmMpin);
        setMpinFeedback("MPIN created.");
      }
      setCurrentMpin("");
      setNewMpin("");
      setConfirmMpin("");
    } catch (err: unknown) {
      setMpinError((err as { message?: string })?.message || "Failed to update MPIN.");
    } finally {
      setMpinBusy(false);
    }
  };

  const handleLogout = async () => {
    setLoggingOut(true);
    try {
      await authService.logout();
    } catch {
      // Ignore network errors on logout
    } finally {
      clearToken();
      try {
        sessionStorage.clear();
      } catch {}
      router.replace("/login");
    }
  };

  const notificationOptions: {
    key: keyof NotificationPrefs;
    label: string;
    icon: typeof Bell;
  }[] = [
    { key: "bookingAlerts", label: "Booking Confirmations", icon: Bell },
    { key: "reminderAlerts", label: "Match Reminders", icon: Calendar },
    { key: "offerAlerts", label: "Offers & Deals", icon: Tag },
  ];

  return (
    <div className="mx-auto max-w-2xl px-4 py-5 sm:px-6 sm:py-8 lg:px-8 space-y-5">
      {/* Header */}
      <div className="flex items-center justify-between">
        <h1 className="font-heading text-2xl sm:text-3xl font-extrabold tracking-tight text-ink">
          Settings
        </h1>
        {savedToast && (
          <span className="inline-flex items-center gap-1 rounded-full bg-brand-soft px-2.5 py-1 text-xs font-semibold text-brand-deep">
            <Check className="h-3.5 w-3.5" strokeWidth={2.2} />
            <span>{savedToast}</span>
          </span>
        )}
      </div>

      {error && (
        <div
          role="alert"
          className="flex items-center gap-2 rounded-2xl border border-error/25 bg-error/10 p-3.5 text-xs sm:text-sm font-medium text-error"
        >
          <AlertCircle className="h-4 w-4 shrink-0" strokeWidth={1.75} />
          <span>{error}</span>
        </div>
      )}

      {/* 1. Appearance Segmented Control */}
      <section className="space-y-2">
        <p className="px-1 text-xs font-semibold uppercase tracking-wider text-ink-muted">
          Appearance
        </p>
        <div className="rounded-2xl border border-line bg-surface p-2">
          <div
            role="radiogroup"
            aria-label="Theme preference"
            className="grid grid-cols-3 gap-1 rounded-xl bg-canvas dark:bg-[#18181B] p-1"
          >
            {THEME_OPTIONS.map(({ value, label, icon: Icon }) => {
              const active = theme === value;
              return (
                <button
                  key={value}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  onClick={() => setTheme(value)}
                  className={`inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-lg px-2 text-xs sm:text-[13px] font-semibold transition-colors ${
                    active
                      ? "bg-brand text-[#000000]"
                      : "text-ink-muted hover:text-ink"
                  }`}
                >
                  <Icon className="h-4 w-4 shrink-0" strokeWidth={1.75} />
                  <span>{label}</span>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* 2. Account */}
      <section className="space-y-2">
        <p className="px-1 text-xs font-semibold uppercase tracking-wider text-ink-muted">
          Account
        </p>
        <div className="overflow-hidden rounded-2xl border border-line bg-surface divide-y divide-line">
          <Link
            href="/profile/edit"
            className="flex min-h-[52px] items-center justify-between px-4 py-3 transition-colors hover:bg-surface-2/60 active:bg-surface-2"
          >
            <div className="flex items-center gap-3 min-w-0">
              <UserPen className="h-5 w-5 shrink-0 text-ink-muted" strokeWidth={1.75} />
              <span className="text-sm font-semibold text-ink">Edit Profile</span>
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

          <button
            type="button"
            onClick={() => {
              setMpinError("");
              setMpinFeedback("");
              setMpinOpen(true);
            }}
            className="flex min-h-[52px] w-full items-center justify-between px-4 py-3 text-left transition-colors hover:bg-surface-2/60 active:bg-surface-2"
          >
            <div className="flex items-center gap-3 min-w-0">
              <KeyRound className="h-5 w-5 shrink-0 text-ink-muted" strokeWidth={1.75} />
              <span className="text-sm font-semibold text-ink">Change MPIN / Security</span>
            </div>
            <ChevronRight className="h-4 w-4 text-ink-muted/60 shrink-0" strokeWidth={1.75} />
          </button>
        </div>
      </section>

      {/* 3. Notifications */}
      <section className="space-y-2">
        <p className="px-1 text-xs font-semibold uppercase tracking-wider text-ink-muted">
          Notifications
        </p>
        <div className="overflow-hidden rounded-2xl border border-line bg-surface">
          {!settings ? (
            <div className="flex items-center justify-center py-8">
              <Spinner />
            </div>
          ) : (
            <div className="divide-y divide-line">
              {notificationOptions.map(({ key, label, icon: Icon }) => {
                const isChecked = Boolean(settings[key]);
                return (
                  <button
                    key={key}
                    type="button"
                    role="switch"
                    aria-checked={isChecked}
                    onClick={() => void toggleNotification(key)}
                    className="flex min-h-[52px] w-full items-center justify-between gap-3 px-4 py-3 text-left transition-colors hover:bg-surface-2/60 active:bg-surface-2"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <Icon
                        className={`h-5 w-5 shrink-0 ${
                          isChecked ? "text-brand" : "text-ink-muted"
                        }`}
                        strokeWidth={1.75}
                      />
                      <span className="text-sm font-semibold text-ink truncate">
                        {label}
                      </span>
                    </div>

                    <span
                      className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors duration-200 ${
                        isChecked ? "bg-brand" : "bg-surface-2 border border-line"
                      }`}
                    >
                      <span
                        className={`inline-block h-4.5 w-4.5 transform rounded-full bg-white shadow-xs transition-transform duration-200 ${
                          isChecked ? "translate-x-5.5" : "translate-x-1"
                        }`}
                      />
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </section>

      {/* 4. More */}
      <section className="space-y-2">
        <p className="px-1 text-xs font-semibold uppercase tracking-wider text-ink-muted">
          More
        </p>
        <div className="overflow-hidden rounded-2xl border border-line bg-surface divide-y divide-line">
          <Link
            href="/support"
            className="flex min-h-[52px] items-center justify-between px-4 py-3 transition-colors hover:bg-surface-2/60"
          >
            <div className="flex items-center gap-3 min-w-0">
              <HelpCircle className="h-5 w-5 shrink-0 text-ink-muted" strokeWidth={1.75} />
              <span className="text-sm font-semibold text-ink">Help &amp; Support</span>
            </div>
            <ChevronRight className="h-4 w-4 text-ink-muted/60 shrink-0" strokeWidth={1.75} />
          </Link>

          <Link
            href="/terms"
            className="flex min-h-[52px] items-center justify-between px-4 py-3 transition-colors hover:bg-surface-2/60"
          >
            <div className="flex items-center gap-3 min-w-0">
              <FileText className="h-5 w-5 shrink-0 text-ink-muted" strokeWidth={1.75} />
              <span className="text-sm font-semibold text-ink">Terms &amp; Conditions</span>
            </div>
            <ChevronRight className="h-4 w-4 text-ink-muted/60 shrink-0" strokeWidth={1.75} />
          </Link>

          <Link
            href="/privacy-policy"
            className="flex min-h-[52px] items-center justify-between px-4 py-3 transition-colors hover:bg-surface-2/60"
          >
            <div className="flex items-center gap-3 min-w-0">
              <Shield className="h-5 w-5 shrink-0 text-ink-muted" strokeWidth={1.75} />
              <span className="text-sm font-semibold text-ink">Privacy Policy</span>
            </div>
            <ChevronRight className="h-4 w-4 text-ink-muted/60 shrink-0" strokeWidth={1.75} />
          </Link>

          <div className="flex min-h-[52px] items-center justify-between px-4 py-3">
            <span className="text-sm font-semibold text-ink pl-8">App Version</span>
            <span className="text-xs font-data font-medium text-ink-muted tabular-nums">
              3.2.0
            </span>
          </div>
        </div>
      </section>

      {/* 5. Sign Out Row */}
      <section>
        <button
          type="button"
          onClick={() => setLogoutModalOpen(true)}
          className="flex min-h-[50px] w-full items-center justify-center gap-2 rounded-2xl border border-line bg-surface px-4 text-sm font-semibold text-error transition-colors hover:bg-error/10 active:scale-[0.99]"
        >
          <LogOut className="h-4 w-4" strokeWidth={1.75} />
          <span>Sign Out</span>
        </button>
      </section>

      {/* Saved Turfs Modal / Sheet */}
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
                </div>
              ) : (
                savedTurfs.map((row) => {
                  const t = row.turfDetails;
                  if (!t) return null;
                  return (
                    <div key={t.id} className="flex items-center justify-between gap-3 py-3">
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

      {/* MPIN / Security Modal */}
      {mpinOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/60 sm:p-4"
          onClick={() => setMpinOpen(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label="MPIN Security"
            onClick={(e) => e.stopPropagation()}
            className="w-full sm:max-w-sm rounded-t-3xl sm:rounded-2xl border-t sm:border border-line bg-surface p-5 pb-safe animate-rise"
          >
            <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-line sm:hidden" />
            <div className="flex items-center justify-between pb-3 border-b border-line">
              <h3 className="font-heading text-base font-bold text-ink">MPIN Security</h3>
              <button
                type="button"
                onClick={() => setMpinOpen(false)}
                aria-label="Close"
                className="flex h-8 w-8 items-center justify-center rounded-full text-ink-muted hover:bg-surface-2"
              >
                <X className="h-4 w-4" strokeWidth={1.75} />
              </button>
            </div>

            <div className="mt-4 grid grid-cols-2 gap-1 rounded-xl bg-canvas dark:bg-[#18181B] p-1 border border-line">
              {(
                [
                  { value: "change", label: "Change MPIN" },
                  { value: "create", label: "Set New MPIN" },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.value}
                  type="button"
                  onClick={() => {
                    setMpinMode(tab.value);
                    setMpinError("");
                    setMpinFeedback("");
                  }}
                  className={`min-h-[38px] rounded-lg text-xs font-semibold transition-colors ${
                    mpinMode === tab.value
                      ? "bg-brand text-[#000000]"
                      : "text-ink-muted hover:text-ink"
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <form onSubmit={submitMpin} className="mt-4 space-y-3">
              {mpinMode === "change" && (
                <div>
                  <label className="block text-xs font-semibold text-ink-muted mb-1">
                    Current MPIN
                  </label>
                  <input
                    type="password"
                    inputMode="numeric"
                    maxLength={6}
                    value={currentMpin}
                    onChange={(e) => setCurrentMpin(e.target.value.replace(/\D/g, ""))}
                    required
                    placeholder="4 or 6 digits"
                    className="min-h-[44px] w-full rounded-xl border border-line bg-surface-2 px-3.5 text-base sm:text-sm text-ink focus:border-brand focus:outline-none tabular-nums font-data"
                  />
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-ink-muted mb-1">
                  New MPIN
                </label>
                <input
                  type="password"
                  inputMode="numeric"
                  maxLength={6}
                  value={newMpin}
                  onChange={(e) => setNewMpin(e.target.value.replace(/\D/g, ""))}
                  required
                  placeholder="4 or 6 digits"
                  className="min-h-[44px] w-full rounded-xl border border-line bg-surface-2 px-3.5 text-base sm:text-sm text-ink focus:border-brand focus:outline-none tabular-nums font-data"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-ink-muted mb-1">
                  Confirm MPIN
                </label>
                <input
                  type="password"
                  inputMode="numeric"
                  maxLength={6}
                  value={confirmMpin}
                  onChange={(e) => setConfirmMpin(e.target.value.replace(/\D/g, ""))}
                  required
                  placeholder="Repeat MPIN"
                  className="min-h-[44px] w-full rounded-xl border border-line bg-surface-2 px-3.5 text-base sm:text-sm text-ink focus:border-brand focus:outline-none tabular-nums font-data"
                />
              </div>

              {mpinError && (
                <p className="text-xs font-semibold text-error">{mpinError}</p>
              )}
              {mpinFeedback && (
                <p className="text-xs font-semibold text-brand">{mpinFeedback}</p>
              )}

              <button
                type="submit"
                disabled={mpinBusy}
                className="h-11 w-full rounded-xl bg-brand text-sm font-semibold text-[#000000] hover:bg-brand-hover disabled:opacity-50"
              >
                {mpinBusy ? "Saving..." : mpinMode === "change" ? "Update MPIN" : "Create MPIN"}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Confirmation Dialog for Sign Out */}
      {logoutModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="signout-modal-title"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60"
        >
          <div className="w-full max-w-sm rounded-2xl bg-surface p-5 border border-line space-y-4 animate-rise">
            <h3 id="signout-modal-title" className="text-base font-bold text-ink font-heading">
              Sign out of Turfzy?
            </h3>
            <p className="text-xs sm:text-sm text-ink-muted leading-relaxed">
              You can sign back in anytime with your mobile number.
            </p>
            <div className="flex gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => setLogoutModalOpen(false)}
                disabled={loggingOut}
                className="h-11 flex-1 rounded-xl border border-line bg-surface-2 text-sm font-semibold text-ink hover:bg-line/40 transition"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleLogout}
                disabled={loggingOut}
                className="h-11 flex-1 rounded-xl bg-error text-sm font-semibold text-white hover:bg-error/90 transition disabled:opacity-60"
              >
                {loggingOut ? "Signing out..." : "Sign Out"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
