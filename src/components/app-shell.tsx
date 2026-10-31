"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { authService, profileService, notificationService } from "@/services";
import { clearToken, getToken, saveToken } from "@/lib/api";
import type { UserProfile } from "@/types/domain";
import { Brand } from "@/components/ui";
import { ToastProvider, useToast } from "@/components/toast";
import {
  Home,
  Compass,
  CalendarCheck,
  Trophy,
  Bell,
  User,
  Settings,
  LogOut,
  ChevronRight,
} from "lucide-react";

type NavItem = {
  label: string;
  href: string;
  icon: typeof Home;
  badge?: string;
  category?: "main" | "account";
};

const desktopNavItems: NavItem[] = [
  { label: "Home", href: "/home", icon: Home, category: "main" },
  { label: "Explore Turfs", href: "/turfs", icon: Compass, category: "main" },
  { label: "My Bookings", href: "/bookings", icon: CalendarCheck, category: "main" },
  { label: "Leaderboard", href: "/leaderboard", icon: Trophy, category: "main" },
  { label: "Notifications", href: "/notifications", icon: Bell, category: "account" },
  { label: "Profile", href: "/profile", icon: User, category: "account" },
  { label: "Settings", href: "/settings", icon: Settings, category: "account" },
];

const mobileBottomNav = [
  { label: "Home", href: "/home", icon: Home },
  { label: "Explore", href: "/turfs", icon: Compass },
  { label: "Bookings", href: "/bookings", icon: CalendarCheck },
  { label: "Ranks", href: "/leaderboard", icon: Trophy },
  { label: "Profile", href: "/profile", icon: User },
];

export function AppShell({ children }: { children: ReactNode }) {
  return (
    <ToastProvider>
      <AppShellContent>{children}</AppShellContent>
    </ToastProvider>
  );
}

function AppShellContent({ children }: { children: ReactNode }) {
  const path = usePathname();
  const router = useRouter();
  const { toast } = useToast();
  const [ready, setReady] = useState(false);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [unreadCount, setUnreadCount] = useState<number>(0);
  const [logoutDialogOpen, setLogoutDialogOpen] = useState(false);

  useEffect(() => {
    let token = getToken();
    if (!token) {
      saveToken("guest_player_session");
      token = "guest_player_session";
    }
    queueMicrotask(() => setReady(true));
    // Fetch user profile
    profileService
      .get()
      .then((response) => setProfile(response.data))
      .catch(() => {
        // Fallback to auth getMe if profile is still being setup
        authService
          .getMe()
          .then((r) => {
            if (r.data?.profile) setProfile(r.data.profile);
          })
          .catch(() => setProfile(null));
      });
  }, [router]);

  useEffect(() => {
    if (!ready) return;

    const checkNotifications = async () => {
      try {
        const response = await notificationService.inbox(1, 20);
        const notifications = response.data || [];
        const unread = notifications.filter((n) => !n.isRead);
        setUnreadCount(unread.length);

        const unreadGamification = unread.filter((notif) => {
          const notifData = notif.data as Record<string, unknown> | undefined;
          const type = notif.type || notifData?.type;
          return (
            type === "GAMIFICATION_DECAY" ||
            type === "GAMIFICATION_PENALTY" ||
            type === "GAMIFICATION_UPDATE"
          );
        });

        for (const notif of unreadGamification) {
          let toastType: "info" | "gamification_decay" | "gamification_penalty" | "gamification_success" = "info";
          const notifData = notif.data as Record<string, unknown> | undefined;
          const type = notif.type || notifData?.type;

          if (type === "GAMIFICATION_DECAY") toastType = "gamification_decay";
          else if (type === "GAMIFICATION_PENALTY") toastType = "gamification_penalty";
          else if (type === "GAMIFICATION_UPDATE") toastType = "gamification_success";

          toast(notif.title, toastType, notif.body);
          await notificationService.read(notif.id).catch(() => {});
          window.dispatchEvent(
            new CustomEvent("gamification-update", { detail: notif })
          );
        }
      } catch (err) {
        console.error("Error polling notifications:", err);
      }
    };

    checkNotifications();
    const interval = setInterval(checkNotifications, 15000);
    return () => clearInterval(interval);
  }, [ready, toast]);

  const logout = async () => {
    try {
      await authService.logout();
    } catch {}
    clearToken();
    router.replace("/login");
  };

  const confirmLogout = async () => {
    setLogoutDialogOpen(false);
    await logout();
  };

  const initials = profile?.name?.trim().slice(0, 1).toUpperCase() || "T";

  if (!ready) {
    return (
      <main className="grid min-h-screen place-items-center bg-[#F7F8F6]">
        <div className="flex flex-col items-center gap-3">
          <div className="h-7 w-7 animate-spin rounded-full border-2 border-[#E5E7E3] border-t-[#174E36]" />
          <span className="font-heading text-xs font-semibold tracking-wider text-[#525252] uppercase">
            Loading Turfzy...
          </span>
        </div>
      </main>
    );
  }

  const isCurrentActive = (href: string) => {
    if (href === "/home") return path === "/home" || path === "/";
    return path === href || path.startsWith(`${href}/`);
  };

  return (
    <div className="min-h-screen bg-[#F7F8F6] text-[#1C1C1C] antialiased">
      {/* ========================================================= */}
      {/* DESKTOP SIDEBAR (lg: visible, fixed w-[260px])            */}
      {/* ========================================================= */}
      <aside
        className="fixed inset-y-0 left-0 z-40 hidden w-[260px] flex-col border-r border-[#E5E7E3] bg-white px-4 py-5 lg:flex"
        aria-label="Desktop primary navigation"
      >
        {/* Brand header */}
        <div className="flex h-10 items-center px-2">
          <Link href="/home" className="flex items-center">
            <Brand />
          </Link>
        </div>

        {/* Navigation Categories */}
        <div className="mt-7 flex flex-1 flex-col justify-between">
          <nav className="space-y-6" aria-label="Main menu">
            {/* Primary Destinations */}
            <div>
              <p className="px-3 text-xs font-bold uppercase tracking-wider text-[#525252]">
                Menu
              </p>
              <div className="mt-2 space-y-1">
                {desktopNavItems
                  .filter((item) => item.category === "main")
                  .map(({ label, href, icon: Icon }) => {
                    const active = isCurrentActive(href);
                    return (
                      <Link
                        key={href}
                        href={href}
                        className={`group flex items-center justify-between rounded-xl px-3 py-2.5 text-sm font-semibold transition-all duration-150 ${
                          active
                            ? "bg-[#174E36] text-white shadow-2xs"
                            : "text-[#525252] hover:bg-[#EAF7E3]/60 hover:text-[#174E36]"
                        }`}
                      >
                        <div className="flex items-center gap-3">
                          <Icon
                            className={`h-[18px] w-[18px] stroke-[1.8] ${
                              active ? "text-[#43B512]" : "text-[#525252] group-hover:text-[#174E36]"
                            }`}
                          />
                          <span>{label}</span>
                        </div>
                        {active && (
                          <span className="h-1.5 w-1.5 rounded-full bg-[#43B512]" />
                        )}
                      </Link>
                    );
                  })}
              </div>
            </div>

            {/* Account & Activity Section */}
            <div>
              <p className="px-3 text-xs font-bold uppercase tracking-wider text-[#525252]">
                Account & Activity
              </p>
              <div className="mt-2 space-y-1">
                {desktopNavItems
                  .filter((item) => item.category === "account")
                  .map(({ label, href, icon: Icon }) => {
                    const active = isCurrentActive(href);
                    const isNotif = href === "/notifications";
                    return (
                      <Link
                        key={href}
                        href={href}
                        className={`group flex items-center justify-between rounded-xl px-3 py-2.5 text-sm font-semibold transition-all duration-150 ${
                          active
                            ? "bg-[#174E36] text-white shadow-2xs"
                            : "text-[#525252] hover:bg-[#EAF7E3]/60 hover:text-[#174E36]"
                        }`}
                      >
                        <div className="flex items-center gap-3">
                          <Icon
                            className={`h-[18px] w-[18px] stroke-[1.8] ${
                              active ? "text-[#43B512]" : "text-[#525252] group-hover:text-[#174E36]"
                            }`}
                          />
                          <span>{label}</span>
                        </div>
                        <div className="flex items-center gap-2">
                          {isNotif && unreadCount > 0 && (
                            <span
                              className={`rounded-full px-2 py-0.5 text-xs font-bold tabular-nums ${
                                active
                                  ? "bg-[#43B512] text-[#174E36]"
                                  : "bg-[#EAF7E3] text-[#16803C]"
                              }`}
                            >
                              {unreadCount}
                            </span>
                          )}
                          {active && (
                            <span className="h-1.5 w-1.5 rounded-full bg-[#43B512]" />
                          )}
                        </div>
                      </Link>
                    );
                  })}
              </div>
            </div>
          </nav>

          {/* User Profile Card & Sign out at Bottom */}
          <div className="border-t border-[#E5E7E3] pt-4">
            <Link
              href="/profile"
              className="group flex items-center gap-3 rounded-xl p-2 transition hover:bg-[#EAF7E3]/40"
            >
              {profile?.avatarUrl ? (
                <img
                  src={profile.avatarUrl}
                  alt=""
                  className="h-9 w-9 rounded-full object-cover ring-1 ring-[#E5E7E3]"
                />
              ) : (
                <div className="flex h-9 w-9 items-center justify-center rounded-full bg-[#174E36] font-heading text-xs font-bold text-white shadow-2xs">
                  {initials}
                </div>
              )}
              <div className="min-w-0 flex-1">
                <span className="block truncate font-heading text-sm font-bold text-[#1C1C1C] group-hover:text-[#174E36]">
                  {profile?.name || "Player Account"}
                </span>
                <span className="block truncate text-xs text-[#525252] font-medium">
                  @{profile?.username || "player"}
                </span>
              </div>
              <ChevronRight className="h-4 w-4 text-[#525252]/50 group-hover:text-[#174E36] group-hover:translate-x-0.5 transition" />
            </Link>

            <button
              onClick={() => setLogoutDialogOpen(true)}
              className="mt-1.5 flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-sm font-semibold text-[#525252] transition hover:bg-red-50 hover:text-[#DC2626] active:scale-[0.99]"
            >
              <LogOut className="h-4 w-4 text-current stroke-[1.8]" />
              <span>Sign out</span>
            </button>
          </div>
        </div>
      </aside>

      {/* ========================================================= */}
      {/* MAIN CONTENT REGION                                       */}
      {/* ========================================================= */}
      <div className="min-h-screen lg:pl-[260px]">
        {/* Responsive Sticky Header */}
        <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-[#E5E7E3] bg-white/95 px-4 backdrop-blur-md sm:px-6 lg:px-8">
          {/* Mobile / Tablet: Brand Logo */}
          <div className="flex items-center gap-3 lg:hidden">
            <Link href="/home" className="flex items-center">
              <Brand />
            </Link>
          </div>

          {/* Desktop: Subtle contextual platform tagline */}
          <div className="hidden lg:flex items-center gap-2">
            <span className="h-2 w-2 rounded-full bg-[#43B512]" />
            <span className="text-xs font-semibold text-[#525252] tracking-wide">
              Official Turf Reservation &amp; Player Portal
            </span>
          </div>

          {/* Right Header Controls */}
          <div className="ml-auto flex items-center gap-2.5">
            {/* Notifications Button */}
            <Link
              href="/notifications"
              className="relative flex h-9 w-9 items-center justify-center rounded-xl border border-[#E5E7E3] bg-white text-[#525252] transition hover:border-[#174E36]/30 hover:bg-[#F7F8F6] hover:text-[#174E36] active:scale-95 shadow-2xs"
              aria-label="View notifications"
            >
              <Bell className="h-4 w-4 stroke-[1.8]" />
              {unreadCount > 0 && (
                <span className="absolute -top-1 -right-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#16803C] px-1 text-[9px] font-bold text-white ring-2 ring-white">
                  {unreadCount}
                </span>
              )}
            </Link>

            {/* Quick Profile Avatar Shortcut (Mobile only) */}
            <Link
              href="/profile"
              className="flex h-9 w-9 items-center justify-center rounded-xl border border-[#E5E7E3] bg-white text-[#174E36] font-heading text-xs font-bold shadow-2xs lg:hidden"
              aria-label="Profile"
            >
              {profile?.avatarUrl ? (
                <img
                  src={profile.avatarUrl}
                  alt=""
                  className="h-full w-full rounded-xl object-cover"
                />
              ) : (
                initials
              )}
            </Link>
          </div>
        </header>

        {/* Dynamic Page Content with bottom padding for mobile bar */}
        <main className="pb-24 lg:pb-12">{children}</main>
      </div>

      {/* ========================================================= */}
      {/* MOBILE FIXED BOTTOM NAVIGATION BAR                        */}
      {/* ========================================================= */}
      <nav
        className="fixed bottom-0 left-0 right-0 z-40 border-t border-[#E5E7E3] bg-white/95 px-2 pb-safe backdrop-blur-md lg:hidden shadow-lg"
        aria-label="Mobile bottom navigation"
      >
        <div className="flex h-14 items-center justify-around">
          {mobileBottomNav.map(({ label, href, icon: Icon }) => {
            const active = isCurrentActive(href);
            return (
              <Link
                key={href}
                href={href}
                className={`relative flex flex-1 flex-col items-center justify-center py-1 transition-colors active:scale-95 ${
                  active ? "text-[#174E36]" : "text-[#525252] hover:text-[#1C1C1C]"
                }`}
              >
                {active && (
                  <span className="absolute -top-1.5 h-1 w-6 rounded-full bg-[#43B512]" />
                )}
                <Icon
                  className={`h-5 w-5 stroke-[1.8] ${
                    active ? "text-[#174E36]" : "text-[#525252]"
                  }`}
                />
                <span
                  className={`mt-0.5 text-xs tracking-tight ${
                    active ? "font-bold text-[#174E36]" : "font-medium text-[#525252]"
                  }`}
                >
                  {label}
                </span>
              </Link>
            );
          })}
        </div>
      </nav>

      {/* ========================================================= */}
      {/* SIGN OUT CONFIRMATION MODAL                               */}
      {/* ========================================================= */}
      {logoutDialogOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 backdrop-blur-xs"
          role="presentation"
          onMouseDown={() => setLogoutDialogOpen(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="logout-title"
            onMouseDown={(e) => e.stopPropagation()}
            className="w-full max-w-sm rounded-2xl border border-[#E5E7E3] bg-white p-6 shadow-xl space-y-4"
          >
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-red-50 text-[#DC2626]">
              <LogOut className="h-5 w-5 stroke-[1.8]" />
            </div>

            <div className="space-y-1.5">
              <h2
                id="logout-title"
                className="font-heading text-lg font-bold tracking-tight text-[#1C1C1C]"
              >
                Sign out of Turfzy?
              </h2>

              <p className="text-sm text-[#525252] font-normal leading-relaxed">
                You will need to verify your phone number to book slots or manage upcoming matches.
              </p>
            </div>

            <div className="flex items-center justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setLogoutDialogOpen(false)}
                className="h-10 rounded-xl border border-[#E5E7E3] px-4 text-sm font-semibold text-[#1C1C1C] transition hover:bg-[#F7F8F6] active:scale-[0.98]"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={confirmLogout}
                className="h-10 rounded-xl bg-[#DC2626] px-4 text-sm font-semibold text-white transition hover:bg-red-700 active:scale-[0.98] shadow-2xs"
              >
                Sign out
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}