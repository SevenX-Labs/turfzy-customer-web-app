"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { authService, profileService, notificationService } from "@/services";
import { PROFILE_UPDATED_EVENT, emitProfileUpdated } from "@/services/profile.service";
import { clearToken, getToken, UNAUTHORIZED_EVENT } from "@/lib/api";
import type { UserProfile } from "@/types/domain";
import { Brand, PlayerAvatar, resolveAvatarUrl } from "@/components/ui";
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
  { label: "Settings", href: "/settings", icon: Settings },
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
  const authLostRef = useRef(false);

  useEffect(() => {
    let cancelled = false;
    authLostRef.current = false;

    const redirectToLogin = () => {
      const target = `${window.location.pathname}${window.location.search}`;
      const loginTarget =
        target && target !== "/" && !target.startsWith("/login")
          ? `/login?redirect=${encodeURIComponent(target)}`
          : "/login";
      router.replace(loginTarget);
    };

    const handleUnauthorized = () => {
      if (cancelled || authLostRef.current) return;
      authLostRef.current = true;
      redirectToLogin();
    };

    const handleProfileUpdated = (event: Event) => {
      const detail = (event as CustomEvent<Partial<UserProfile>>).detail;
      if (!detail || cancelled) return;
      setProfile((prev) => (prev ? { ...prev, ...detail } : (detail as UserProfile)));
    };

    window.addEventListener(UNAUTHORIZED_EVENT, handleUnauthorized);
    window.addEventListener(PROFILE_UPDATED_EVENT, handleProfileUpdated);

    // Wait for client hydration before inspecting persisted token
    const token = getToken();
    if (!token) {
      authLostRef.current = true;
      redirectToLogin();
      return () => {
        cancelled = true;
        window.removeEventListener(UNAUTHORIZED_EVENT, handleUnauthorized);
        window.removeEventListener(PROFILE_UPDATED_EVENT, handleProfileUpdated);
      };
    }

    setReady(true);

    let lastFetchAt = 0;
    const fetchFreshProfile = (force = false) => {
      if (cancelled || authLostRef.current || !getToken()) return;
      const now = Date.now();
      if (!force && now - lastFetchAt < 3000) return;
      lastFetchAt = now;
      const bustSeed = now;

      profileService
        .get(bustSeed)
        .then((response) => {
          if (!cancelled && response?.data) {
            setProfile(response.data);
            if (!force) emitProfileUpdated(response.data);
          }
        })
        .catch((err: unknown) => {
          const status = (err as { status?: number })?.status;
          if (status === 401 || cancelled || authLostRef.current) return;
          authService
            .getMe(bustSeed)
            .then((r) => {
              if (!cancelled && r.data?.profile) {
                setProfile(r.data.profile);
                if (!force) emitProfileUpdated(r.data.profile);
              }
            })
            .catch(() => {
              // Keep session on transient network/5xx errors; 401 triggers UNAUTHORIZED_EVENT once
            });
        });
    };

    fetchFreshProfile(true);

    const onWindowFocus = () => fetchFreshProfile(false);
    const onVisibilityChange = () => {
      if (document.visibilityState === "visible") {
        fetchFreshProfile(false);
      }
    };

    window.addEventListener("focus", onWindowFocus);
    document.addEventListener("visibilitychange", onVisibilityChange);

    return () => {
      cancelled = true;
      window.removeEventListener(UNAUTHORIZED_EVENT, handleUnauthorized);
      window.removeEventListener(PROFILE_UPDATED_EVENT, handleProfileUpdated);
      window.removeEventListener("focus", onWindowFocus);
      document.removeEventListener("visibilitychange", onVisibilityChange);
    };
  }, [router]);

  useEffect(() => {
    if (!ready) return;

    const checkNotifications = async () => {
      if (authLostRef.current) return;
      const token = getToken();
      if (!token) return;

      try {
        const response = await notificationService.inbox(1, 20);
        const notifications = response?.data || [];
        if (!Array.isArray(notifications)) return;

        const unread = notifications.filter((n) => !n?.isRead);
        setUnreadCount(unread.length);

        const unreadGamification = unread.filter((notif) => {
          const notifData = notif?.data as Record<string, unknown> | undefined;
          const type = notif?.type || notifData?.type;
          return (
            type === "GAMIFICATION_DECAY" ||
            type === "GAMIFICATION_PENALTY" ||
            type === "GAMIFICATION_UPDATE"
          );
        });

        for (const notif of unreadGamification) {
          let toastType: "info" | "gamification_decay" | "gamification_penalty" | "gamification_success" = "info";
          const notifData = notif?.data as Record<string, unknown> | undefined;
          const type = notif?.type || notifData?.type;

          if (type === "GAMIFICATION_DECAY") toastType = "gamification_decay";
          else if (type === "GAMIFICATION_PENALTY") toastType = "gamification_penalty";
          else if (type === "GAMIFICATION_UPDATE") toastType = "gamification_success";

          toast(notif.title, toastType, notif.body);
          await notificationService.read(notif.id).catch(() => {});
          window.dispatchEvent(
            new CustomEvent("gamification-update", { detail: notif })
          );
        }
      } catch {
        // 401 is handled once by UNAUTHORIZED_EVENT; silently ignore transient polling errors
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

  if (!ready) {
    return (
      <main className="grid min-h-screen place-items-center bg-canvas">
        <div className="flex flex-col items-center gap-3">
          <div className="h-7 w-7 animate-spin rounded-full border-2 border-line border-t-brand" />
          <span className="font-heading text-xs font-semibold tracking-wider text-ink-muted uppercase">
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
    <div className="min-h-screen bg-canvas text-ink antialiased">
      {/* ========================================================= */}
      {/* DESKTOP SIDEBAR (lg: visible, fixed w-[260px])            */}
      {/* ========================================================= */}
      <aside
        className="fixed inset-y-0 left-0 z-40 hidden w-[260px] flex-col border-r border-line bg-surface px-4 py-5 lg:flex"
        aria-label="Desktop primary navigation"
      >
        {/* Brand header */}
        <div className="flex h-10 shrink-0 items-center px-2">
          <Link href="/home" className="flex items-center">
            <Brand />
          </Link>
        </div>

        {/* Navigation Categories (scrollable on short viewports so footer never clips) */}
        <div className="mt-7 flex min-h-0 flex-1 flex-col justify-between">
          <nav className="flex-1 space-y-6 overflow-y-auto pr-1 pb-4 scrollbar-none" aria-label="Main menu">
            {/* Primary Destinations */}
            <div>
              <p className="px-3 text-xs font-bold uppercase tracking-wider text-ink-muted">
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
                        className={`group flex min-h-[42px] items-center justify-between rounded-xl px-3 py-2 text-sm font-semibold transition-colors duration-150 ${
                          active
                            ? "bg-brand-soft text-brand-deep"
                            : "text-ink-muted hover:bg-brand-soft/50 hover:text-ink"
                        }`}
                      >
                        <div className="flex items-center gap-3">
                          <Icon
                            className={`h-[18px] w-[18px] stroke-[1.8] ${
                              active ? "text-brand" : "text-ink-muted group-hover:text-brand-deep"
                            }`}
                          />
                          <span>{label}</span>
                        </div>
                        {active && (
                          <span className="h-1.5 w-1.5 rounded-full bg-brand" />
                        )}
                      </Link>
                    );
                  })}
              </div>
            </div>

            {/* Account & Activity Section */}
            <div>
              <p className="px-3 text-xs font-bold uppercase tracking-wider text-ink-muted">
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
                        className={`group flex min-h-[42px] items-center justify-between rounded-xl px-3 py-2 text-sm font-semibold transition-colors duration-150 ${
                          active
                            ? "bg-brand-soft text-brand-deep"
                            : "text-ink-muted hover:bg-brand-soft/50 hover:text-ink"
                        }`}
                      >
                        <div className="flex items-center gap-3">
                          <Icon
                            className={`h-[18px] w-[18px] stroke-[1.8] ${
                              active ? "text-brand" : "text-ink-muted group-hover:text-brand-deep"
                            }`}
                          />
                          <span>{label}</span>
                        </div>
                        <div className="flex items-center gap-2">
                          {isNotif && unreadCount > 0 && (
                            <span className="rounded-full bg-brand px-2 py-0.5 text-xs font-bold text-[#000000] tabular-nums">
                              {unreadCount}
                            </span>
                          )}
                          {active && (
                            <span className="h-1.5 w-1.5 rounded-full bg-brand" />
                          )}
                        </div>
                      </Link>
                    );
                  })}
              </div>
            </div>
          </nav>

          {/* User Profile Card & Sign out at Bottom */}
          <div className="shrink-0 border-t border-line pt-4">
            <Link
              href="/profile"
              className="group flex items-center gap-3 rounded-xl p-2 transition-colors hover:bg-brand-soft/50"
            >
              <PlayerAvatar
                src={resolveAvatarUrl(profile)}
                name={profile?.name || "Turfzy"}
                size="md"
                highlight={!resolveAvatarUrl(profile)}
              />
              <div className="min-w-0 flex-1">
                <span className="block truncate font-heading text-sm font-bold text-ink group-hover:text-brand-deep">
                  {profile?.name || "Player Account"}
                </span>
                <span className="block truncate text-xs text-ink-muted font-medium">
                  @{profile?.username || "player"}
                </span>
              </div>
              <ChevronRight className="h-4 w-4 text-ink-muted/60 group-hover:text-brand-deep group-hover:translate-x-0.5 transition-transform" />
            </Link>

            <button
              onClick={() => setLogoutDialogOpen(true)}
              className="mt-1.5 flex min-h-[42px] w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-sm font-semibold text-ink-muted transition-colors hover:bg-error/10 hover:text-error active:scale-[0.98]"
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
        {/* Responsive Sticky Header (solid AMOLED-clean surface) */}
        <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-line bg-surface dark:bg-[#0A0A0C] px-4 pt-safe sm:px-6 lg:px-8">
          {/* Mobile / Tablet: Brand Logo */}
          <div className="flex items-center lg:hidden">
            <Link href="/home" className="flex min-h-[44px] items-center active:scale-[0.98] transition-transform duration-100">
              <Brand />
            </Link>
          </div>

          {/* Desktop: Clean minimal topbar context */}
          <div className="hidden lg:flex items-center gap-2 text-xs font-medium text-ink-muted">
            <span className="h-1.5 w-1.5 rounded-full bg-brand" />
            <span>Discover &amp; Book</span>
          </div>

          {/* Right Header Controls (clean icon buttons, no square borders) */}
          <div className="ml-auto flex items-center gap-1">
            <Link
              href="/notifications"
              className={`relative flex h-10 w-10 items-center justify-center rounded-full transition-colors duration-100 active:scale-[0.95] ${
                isCurrentActive("/notifications")
                  ? "bg-brand-soft text-brand"
                  : "text-ink-muted hover:bg-surface-2 hover:text-ink"
              }`}
              aria-label="View notifications"
            >
              <Bell className="h-5 w-5 stroke-[1.8]" />
              {unreadCount > 0 && (
                <span className="absolute top-1.5 right-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-brand px-1 text-[10px] font-bold text-[#000000] ring-2 ring-surface dark:ring-[#0A0A0C] tabular-nums">
                  {unreadCount}
                </span>
              )}
            </Link>

            <Link
              href="/profile"
              className="flex h-11 w-11 items-center justify-center rounded-full transition-transform duration-100 active:scale-[0.95] lg:hidden"
              aria-label="Profile"
            >
              <PlayerAvatar
                src={resolveAvatarUrl(profile)}
                name={profile?.name || "Turfzy"}
                size="md"
                highlight={isCurrentActive("/profile") || !resolveAvatarUrl(profile)}
              />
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
        className="fixed bottom-0 left-0 right-0 z-40 border-t border-line bg-surface dark:bg-[#0A0A0C] px-2 pb-safe lg:hidden"
        aria-label="Mobile bottom navigation"
      >
        <div className="flex h-14 items-center justify-around">
          {mobileBottomNav.map(({ label, href, icon: Icon }) => {
            const active = isCurrentActive(href);
            return (
              <Link
                key={href}
                href={href}
                className={`relative flex min-h-[44px] flex-1 flex-col items-center justify-center py-1 transition-transform duration-100 active:scale-[0.96] ${
                  active ? "text-brand" : "text-ink-muted hover:text-ink"
                }`}
              >
                {active && (
                  <span className="absolute -top-0.5 h-1 w-6 rounded-full bg-brand" />
                )}
                <Icon
                  className={`h-5 w-5 stroke-[1.9] ${
                    active ? "text-brand" : "text-ink-muted"
                  }`}
                />
                <span
                  className={`mt-0.5 text-[11px] leading-none tracking-tight ${
                    active ? "font-bold text-brand" : "font-medium text-ink-muted"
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
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          role="presentation"
          onMouseDown={() => setLogoutDialogOpen(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="logout-title"
            onMouseDown={(e) => e.stopPropagation()}
            className="w-full max-w-sm rounded-2xl border border-line bg-surface p-6 shadow-md space-y-4 animate-rise"
          >
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-error/10 text-error">
              <LogOut className="h-5 w-5 stroke-[1.8]" />
            </div>

            <div className="space-y-1.5">
              <h2
                id="logout-title"
                className="font-heading text-lg font-bold tracking-tight text-ink"
              >
                Sign out of Turfzy?
              </h2>

              <p className="text-sm text-ink-muted font-normal leading-relaxed">
                You will need to verify your phone number to book slots or manage upcoming matches.
              </p>
            </div>

            <div className="flex items-center justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setLogoutDialogOpen(false)}
                className="min-h-[44px] rounded-xl border border-line px-4 text-sm font-semibold text-ink transition-transform duration-100 hover:bg-canvas active:scale-[0.98]"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={confirmLogout}
                className="min-h-[44px] rounded-xl bg-error px-4 text-sm font-semibold text-white transition-transform duration-100 hover:bg-error/90 active:scale-[0.98]"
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
