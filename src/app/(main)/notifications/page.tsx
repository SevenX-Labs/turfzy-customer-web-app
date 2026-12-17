"use client";

import { useEffect, useState, useMemo } from "react";
import { notificationService } from "@/services";
import { Bell, CheckCheck, Inbox, Calendar, Trophy, AlertTriangle } from "lucide-react";

type Notice = {
  id: string;
  title: string;
  body: string;
  type?: string;
  isRead: boolean;
  createdAt: string;
};

export default function NotificationsPage() {
  const [items, setItems] = useState<Notice[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<"all" | "unread">("all");

  const load = () => {
    notificationService
      .inbox()
      .then((r) => setItems(Array.isArray(r) ? r : r?.data ?? []))
      .catch(() => setItems([]))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    void load();
  }, []);

  const markAll = async () => {
    try {
      await notificationService.readAll();
      setItems((prev) => prev.map((i) => ({ ...i, isRead: true })));
    } catch {
      // silently handle
    }
  };

  const handleMarkItemRead = (id: string) => {
    notificationService
      .read(id)
      .then(() => {
        setItems((list) =>
          list.map((x) => (x.id === id ? { ...x, isRead: true } : x))
        );
      })
      .catch(() => {});
  };

  const unreadCount = useMemo(
    () => items.filter((item) => !item.isRead).length,
    [items]
  );

  const displayedItems = useMemo(() => {
    if (filter === "unread") return items.filter((i) => !i.isRead);
    return items;
  }, [items, filter]);

  const formatNoticeDate = (iso: string) => {
    try {
      const d = new Date(iso);
      return d.toLocaleDateString("en-IN", {
        day: "numeric",
        month: "short",
        hour: "2-digit",
        minute: "2-digit",
      });
    } catch {
      return iso;
    }
  };

  const getNoticeIcon = (type?: string) => {
    if (type?.includes("BOOKING")) return Calendar;
    if (type?.includes("GAMIFICATION")) return Trophy;
    if (type?.includes("PENALTY") || type?.includes("DECAY")) return AlertTriangle;
    return Bell;
  };

  return (
    <div className="mx-auto max-w-4xl px-4 py-5 sm:px-6 sm:py-8 lg:px-8">
      {/* ========================================================= */}
      {/* 1. CLEAN PAGE HEADER                                      */}
      {/* ========================================================= */}
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <h1 className="font-heading text-2xl sm:text-3xl font-extrabold tracking-tight text-ink">
            Notifications
          </h1>
          {unreadCount > 0 && (
            <span className="rounded-full bg-brand px-2 py-0.5 text-xs font-bold text-[#000000] tabular-nums font-data">
              {unreadCount}
            </span>
          )}
        </div>

        {unreadCount > 0 && (
          <button
            type="button"
            onClick={markAll}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full border border-line bg-surface px-3.5 text-xs font-semibold text-ink transition hover:bg-surface-2 active:scale-95"
          >
            <CheckCheck className="h-3.5 w-3.5 text-brand" strokeWidth={1.75} />
            <span>Mark all read</span>
          </button>
        )}
      </div>

      {/* ========================================================= */}
      {/* 2. FILTER TABS                                            */}
      {/* ========================================================= */}
      <div className="mt-5 inline-flex items-center gap-1 rounded-xl border border-line bg-surface-2 p-1">
        <button
          onClick={() => setFilter("all")}
          className={`min-h-[38px] rounded-lg px-4 py-1.5 text-xs sm:text-sm font-semibold transition-all ${
            filter === "all"
              ? "bg-brand text-[#000000]"
              : "text-ink-muted hover:text-ink"
          }`}
        >
          <span>All</span> <span className="tabular-nums font-data">({items.length})</span>
        </button>
        <button
          onClick={() => setFilter("unread")}
          className={`min-h-[38px] rounded-lg px-4 py-1.5 text-xs sm:text-sm font-semibold transition-all ${
            filter === "unread"
              ? "bg-brand text-[#000000]"
              : "text-ink-muted hover:text-ink"
          }`}
        >
          <span>Unread</span> <span className="tabular-nums font-data">({unreadCount})</span>
        </button>
      </div>

      {/* ========================================================= */}
      {/* 3. NOTIFICATIONS LIST                                     */}
      {/* ========================================================= */}
      {loading ? (
        <div className="space-y-3 mt-5">
          {[1, 2, 3].map((n) => (
            <div
              key={n}
              className="rounded-2xl border border-line bg-surface p-4 shadow-2xs animate-pulse flex items-start gap-3"
            >
              <div className="h-9 w-9 rounded-xl bg-line/60 shrink-0" />
              <div className="flex-1 space-y-2">
                <div className="h-4 w-1/3 rounded bg-line/70" />
                <div className="h-3 w-3/4 rounded bg-line/50" />
              </div>
            </div>
          ))}
        </div>
      ) : displayedItems.length > 0 ? (
        <div className="mt-5 space-y-2.5">
          {displayedItems.map((item) => {
            const Icon = getNoticeIcon(item.type);
            return (
              <div
                key={item.id}
                onClick={() => !item.isRead && handleMarkItemRead(item.id)}
                className={`group relative rounded-2xl border p-4 sm:p-5 transition-all cursor-pointer ${
                  item.isRead
                    ? "border-line bg-surface hover:border-ink-muted/30 hover:bg-canvas"
                    : "border-brand/40 bg-brand-soft/45 shadow-2xs hover:bg-brand-soft/70"
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-3 min-w-0">
                    <Icon
                      className={`mt-0.5 h-5 w-5 shrink-0 ${
                        item.isRead ? "text-ink-muted" : "text-brand"
                      }`}
                      strokeWidth={1.75}
                    />

                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <p
                          className={`text-sm sm:text-[15px] tracking-tight ${
                            item.isRead
                              ? "font-semibold text-ink"
                              : "font-bold text-brand-deep"
                          }`}
                        >
                          {item.title}
                        </p>
                        {!item.isRead && (
                          <span className="h-2 w-2 rounded-full bg-brand shrink-0" />
                        )}
                      </div>
                      <p className="mt-1 text-xs sm:text-sm leading-relaxed text-ink-muted font-normal">
                        {item.body}
                      </p>
                    </div>
                  </div>

                  <time className="shrink-0 whitespace-nowrap text-xs font-medium text-ink-muted tabular-nums font-data">
                    {formatNoticeDate(item.createdAt)}
                  </time>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="mt-6 rounded-2xl border border-line bg-surface p-10 text-center">
          <Inbox className="mx-auto h-7 w-7 text-ink-muted mb-2.5" strokeWidth={1.75} />
          <h3 className="font-heading text-base font-bold text-ink">
            {filter === "unread" ? "No unread alerts" : "All caught up"}
          </h3>
          <p className="mt-1 text-xs sm:text-sm text-ink-muted">
            {filter === "unread"
              ? "Everything has been read."
              : "Booking updates and reminders will appear here."}
          </p>
        </div>
      )}
    </div>
  );
}
