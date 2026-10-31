"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { authService, settingsService } from "@/services";
import { Button, Spinner } from "@/components/ui";
import {
  Bell,
  Check,
  Shield,
  FileText,
  Lock,
  ChevronRight,
  Sparkles,
  Calendar,
  Loader2,
  AlertCircle,
  LogOut,
  HelpCircle,
  SlidersHorizontal,
} from "lucide-react";

type Settings = {
  bookingAlerts: boolean;
  promotions: boolean;
  reminderAlerts?: boolean;
};

export default function SettingsPage() {
  const router = useRouter();
  const [settings, setSettings] = useState<Settings | null>(null);
  const [saved, setSaved] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [logoutModalOpen, setLogoutModalOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  useEffect(() => {
    let active = true;
    settingsService
      .notifications()
      .then((r) => {
        if (active) setSettings(r.data);
      })
      .catch(() => {
        if (active) {
          setSettings({
            bookingAlerts: true,
            promotions: true,
            reminderAlerts: true,
          });
        }
      });
    return () => {
      active = false;
    };
  }, []);

  if (!settings) {
    return (
      <div className="flex min-h-[60vh] flex-col items-center justify-center gap-3">
        <Spinner />
        <p className="text-xs font-medium text-[#525252]">Loading settings...</p>
      </div>
    );
  }

  const toggle = (key: keyof Settings) => {
    setSettings((s) => s && { ...s, [key]: !s[key] });
    setSaved("");
    setError("");
  };

  const saveSettings = async () => {
    if (!settings || saving) return;
    setSaving(true);
    setSaved("");
    setError("");

    try {
      await settingsService.updateNotifications(settings);
      setSaved("Notification preferences updated successfully.");
    } catch {
      setError("Unable to save preferences. Please check your connection and try again.");
    } finally {
      setSaving(false);
    }
  };

  const handleLogout = async () => {
    setLoggingOut(true);
    try {
      await authService.logout();
    } catch {
      // Clean storage regardless
      localStorage.removeItem("turfzy_token");
      sessionStorage.clear();
      router.push("/login");
    }
  };

  const notificationOptions: {
    key: keyof Settings;
    title: string;
    description: string;
    icon: typeof Bell;
  }[] = [
    {
      key: "bookingAlerts",
      title: "Booking & Slot Confirmations",
      description: "Receive immediate alerts when reservations are confirmed, rescheduled, or cancelled.",
      icon: Bell,
    },
    {
      key: "reminderAlerts",
      title: "Pre-Match Game Reminders",
      description: "Get notified 2 hours before your scheduled kick-off with slot and venue details.",
      icon: Calendar,
    },
    {
      key: "promotions",
      title: "Offers & Turf Deals",
      description: "Exclusive weekday slot discounts, arena partner perks, and flash match pricing.",
      icon: Sparkles,
    },
  ];

  return (
    <div className="mx-auto max-w-4xl px-4 py-6 sm:px-6 lg:px-8 space-y-6">
      {/* Page Header */}
      <div className="border-b border-[#E5E7E3] pb-5">
        <div className="flex items-center gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#EAF7E3] px-2.5 py-0.5 text-xs font-semibold text-[#174E36]">
            <SlidersHorizontal className="h-3.5 w-3.5" />
            <span>Preferences</span>
          </span>
        </div>
        <h1 className="mt-2 text-[26px] sm:text-[30px] lg:text-[34px] font-extrabold tracking-tight text-[#1C1C1C] leading-[1.2] font-heading">
          Account Settings
        </h1>
        <p className="mt-1 text-xs sm:text-sm text-[#525252] leading-relaxed">
          Manage notification channels, review legal policies, and configure your account preferences.
        </p>
      </div>

      {/* Status Messages */}
      {saved && (
        <div
          role="status"
          className="flex items-center gap-2.5 rounded-xl border border-[#43B512]/30 bg-[#EAF7E3] p-4 text-xs sm:text-sm font-semibold text-[#174E36] transition-all"
        >
          <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#43B512] text-white">
            <Check className="h-3.5 w-3.5 stroke-[2.5]" />
          </div>
          <span>{saved}</span>
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="flex items-center gap-2.5 rounded-xl border border-red-200 bg-red-50 p-4 text-xs sm:text-sm font-medium text-red-800"
        >
          <AlertCircle className="h-5 w-5 shrink-0 text-red-600" />
          <span>{error}</span>
        </div>
      )}

      {/* 1. Notifications Section */}
      <section className="rounded-2xl border border-[#E5E7E3] bg-white p-5 sm:p-7 shadow-xs">
        <div className="flex items-center gap-3 pb-5 border-b border-[#E5E7E3]">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#EAF7E3] text-[#174E36]">
            <Bell className="h-5 w-5 stroke-[1.8]" />
          </div>
          <div>
            <h2 className="text-lg sm:text-xl font-bold text-[#1C1C1C] font-heading">
              Notification Channels
            </h2>
            <p className="text-xs sm:text-sm text-[#525252]">
              Choose which notifications you wish to receive on this device.
            </p>
          </div>
        </div>

        <div className="divide-y divide-[#E5E7E3]/70 pt-1">
          {notificationOptions.map(({ key, title, description, icon: Icon }) => {
            const isChecked = Boolean(settings[key]);
            return (
              <div
                key={key}
                onClick={() => toggle(key)}
                onKeyDown={(e) => {
                  if (e.key === " " || e.key === "Enter") {
                    e.preventDefault();
                    toggle(key);
                  }
                }}
                role="button"
                tabIndex={0}
                aria-label={`Toggle ${title}`}
                className="group flex cursor-pointer items-start justify-between gap-4 py-4.5 rounded-xl px-2 transition-colors hover:bg-[#F7F8F6] -mx-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#174E36]"
              >
                <div className="flex items-start gap-3.5 min-w-0">
                  <div
                    className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl transition-colors ${
                      isChecked
                        ? "bg-[#EAF7E3] text-[#174E36]"
                        : "bg-zinc-100 text-[#525252] group-hover:bg-zinc-200"
                    }`}
                  >
                    <Icon className="h-4.5 w-4.5 stroke-[1.8]" />
                  </div>
                  <div className="space-y-0.5">
                    <p className="text-sm sm:text-[15px] font-bold text-[#1C1C1C] font-heading">
                      {title}
                    </p>
                    <p className="text-xs sm:text-sm text-[#525252] leading-relaxed">
                      {description}
                    </p>
                  </div>
                </div>

                {/* Accessible Toggle Switch */}
                <div
                  role="switch"
                  aria-checked={isChecked}
                  className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors duration-200 ease-in-out ${
                    isChecked ? "bg-[#174E36]" : "bg-zinc-300"
                  }`}
                >
                  <span
                    className={`inline-block h-4.5 w-4.5 transform rounded-full bg-white shadow-xs transition-transform duration-200 ease-in-out ${
                      isChecked ? "translate-x-5.5" : "translate-x-1"
                    }`}
                  />
                </div>
              </div>
            );
          })}
        </div>

        <div className="mt-6 flex flex-col-reverse sm:flex-row sm:items-center sm:justify-between gap-3 border-t border-[#E5E7E3] pt-5">
          <p className="text-xs text-[#525252]">
            Preferences apply to email, SMS, and in-app updates.
          </p>
          <Button
            onClick={saveSettings}
            disabled={saving}
            className="w-full sm:w-auto px-6 py-2.5 bg-[#174E36] text-white hover:bg-[#123e2b] transition font-semibold text-sm shadow-xs disabled:opacity-60"
          >
            {saving ? (
              <span className="flex items-center justify-center gap-2">
                <Loader2 className="h-4 w-4 animate-spin text-[#43B512]" />
                <span>Saving Preferences...</span>
              </span>
            ) : (
              "Save Preferences"
            )}
          </Button>
        </div>
      </section>

      {/* 2. Legal & Compliance Section */}
      <section className="rounded-2xl border border-[#E5E7E3] bg-white p-5 sm:p-7 shadow-xs">
        <div className="flex items-center gap-3 pb-5 border-b border-[#E5E7E3]">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-zinc-100 text-[#1C1C1C]">
            <Shield className="h-5 w-5 stroke-[1.8]" />
          </div>
          <div>
            <h2 className="text-lg sm:text-xl font-bold text-[#1C1C1C] font-heading">
              Legal &amp; Transparency
            </h2>
            <p className="text-xs sm:text-sm text-[#525252]">
              Review platform contracts, data protection guidelines, and terms.
            </p>
          </div>
        </div>

        <div className="divide-y divide-[#E5E7E3]/70 pt-1">
          <Link
            href="/terms"
            className="group flex items-center justify-between py-4 rounded-xl px-2 transition-colors hover:bg-[#F7F8F6] -mx-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#174E36]"
          >
            <div className="flex items-center gap-3.5">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-zinc-100 text-[#525252] group-hover:text-[#174E36] transition-colors">
                <FileText className="h-4 w-4 stroke-[1.8]" />
              </div>
              <div>
                <span className="text-sm sm:text-[15px] font-bold text-[#1C1C1C]">
                  Terms &amp; Conditions
                </span>
                <p className="text-xs text-[#525252]">
                  Booking cancellation, dispute, and slot rules
                </p>
              </div>
            </div>
            <ChevronRight className="h-4 w-4 text-[#525252] group-hover:text-[#174E36] group-hover:translate-x-0.5 transition" />
          </Link>

          <Link
            href="/privacy-policy"
            className="group flex items-center justify-between py-4 rounded-xl px-2 transition-colors hover:bg-[#F7F8F6] -mx-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#174E36]"
          >
            <div className="flex items-center gap-3.5">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-zinc-100 text-[#525252] group-hover:text-[#174E36] transition-colors">
                <Lock className="h-4 w-4 stroke-[1.8]" />
              </div>
              <div>
                <span className="text-sm sm:text-[15px] font-bold text-[#1C1C1C]">
                  Privacy Policy
                </span>
                <p className="text-xs text-[#525252]">
                  How your payment details and booking records are secured
                </p>
              </div>
            </div>
            <ChevronRight className="h-4 w-4 text-[#525252] group-hover:text-[#174E36] group-hover:translate-x-0.5 transition" />
          </Link>

          <div className="flex items-center justify-between py-4 rounded-xl px-2 -mx-2 text-[#525252]">
            <div className="flex items-center gap-3.5">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-zinc-100 text-[#525252]">
                <HelpCircle className="h-4 w-4 stroke-[1.8]" />
              </div>
              <div>
                <span className="text-sm sm:text-[15px] font-bold text-[#1C1C1C]">
                  App Version &amp; Platform
                </span>
                <p className="text-xs text-[#525252]">Turfzy Web App v3.2.0 (Production)</p>
              </div>
            </div>
            <span className="text-xs font-mono font-medium text-zinc-400">Build 2026.10</span>
          </div>
        </div>
      </section>

      {/* 3. Account Actions / Sign Out Section */}
      <section className="rounded-2xl border border-red-200/80 bg-white p-5 sm:p-7 shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="space-y-1">
            <h2 className="text-lg font-bold text-red-700 font-heading">
              Session Management
            </h2>
            <p className="text-xs sm:text-sm text-[#525252] leading-relaxed">
              Sign out of your Turfzy account on this browser. You can log back in with your mobile OTP anytime.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setLogoutModalOpen(true)}
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-red-300 bg-red-50/50 px-4 py-2.5 text-sm font-semibold text-red-700 hover:bg-red-100/70 transition shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-600 shadow-2xs"
          >
            <LogOut className="h-4 w-4 stroke-[1.8]" />
            <span>Sign Out Account</span>
          </button>
        </div>
      </section>

      {/* Confirmation Dialog for Sign Out */}
      {logoutModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="signout-modal-title"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs animate-in fade-in duration-150"
        >
          <div className="w-full max-w-sm rounded-2xl bg-white p-6 shadow-xl border border-[#E5E7E3] space-y-4">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-red-50 text-red-600">
              <LogOut className="h-6 w-6 stroke-[1.8]" />
            </div>

            <div className="space-y-1">
              <h3 id="signout-modal-title" className="text-lg font-bold text-[#1C1C1C] font-heading">
                Sign out of Turfzy?
              </h3>
              <p className="text-sm text-[#525252] leading-relaxed">
                You will be returned to the login screen. Any saved matches and active bookings remain safe.
              </p>
            </div>

            <div className="flex gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setLogoutModalOpen(false)}
                disabled={loggingOut}
                className="flex-1 rounded-xl border border-[#E5E7E3] bg-white py-2.5 text-sm font-semibold text-[#1C1C1C] hover:bg-zinc-50 transition"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleLogout}
                disabled={loggingOut}
                className="flex-1 rounded-xl bg-red-600 py-2.5 text-sm font-semibold text-white hover:bg-red-700 transition disabled:opacity-60 shadow-2xs"
              >
                {loggingOut ? "Signing out..." : "Yes, Sign Out"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

