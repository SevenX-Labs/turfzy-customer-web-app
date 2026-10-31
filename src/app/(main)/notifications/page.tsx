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
      .then((r) => setItems(r.data))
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
      {/* 1. PAGE HEADER                                            */}
      {/* ========================================================= */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between border-b border-[#E5E7E3] pb-5">
        <div>
          <div className="inline-flex items-center gap-2 text-xs font-semibold text-[#174E36]">
            <Bell className="h-3.5 w-3.5 text-[#16803C]" />
            <span>Activity &amp; Updates</span>
          </div>
          <div className="mt-1 flex items-center gap-3">
            <h1 className="font-heading text-[26px] sm:text-[30px] lg:text-[34px] font-extrabold tracking-tight text-[#1C1C1C] leading-[1.2]">
              Notifications
            </h1>
            {unreadCount > 0 && (
              <span className="rounded-full bg-[#EAF7E3] border border-[#16803C]/20 px-2.5 py-0.5 text-xs font-bold text-[#16803C] tabular-nums font-data">
                {unreadCount} unread
              </span>
            )}
          </div>
          <p className="mt-1 text-xs sm:text-sm text-[#525252] leading-relaxed">
            Stay up to date with booking confirmations, match reminders, and ranking updates.
          </p>
        </div>

        {unreadCount > 0 && (
          <button
            onClick={markAll}
            className="self-start sm:self-auto inline-flex items-center gap-1.5 rounded-xl border border-[#E5E7E3] bg-white px-4 py-2.5 text-sm font-semibold text-[#1C1C1C] shadow-2xs transition hover:bg-[#F7F8F6] active:scale-95"
          >
            <CheckCheck className="h-4 w-4 text-[#16803C]" />
            <span>Mark all as read</span>
          </button>
        )}
      </div>

      {/* ========================================================= */}
      {/* 2. FILTER TABS                                            */}
      {/* ========================================================= */}
      <div className="mt-5 flex items-center gap-2">
        <button
          onClick={() => setFilter("all")}
          className={`rounded-xl px-4 py-2 text-xs sm:text-sm font-semibold transition-all ${
            filter === "all"
              ? "bg-[#174E36] text-white shadow-2xs"
              : "border border-[#E5E7E3] bg-white text-[#525252] hover:bg-[#F7F8F6] hover:text-[#1C1C1C]"
          }`}
        >
          <span>All</span> <span className="tabular-nums font-data">({items.length})</span>
        </button>
        <button
          onClick={() => setFilter("unread")}
          className={`rounded-xl px-4 py-2 text-xs sm:text-sm font-semibold transition-all ${
            filter === "unread"
              ? "bg-[#174E36] text-white shadow-2xs"
              : "border border-[#E5E7E3] bg-white text-[#525252] hover:bg-[#F7F8F6] hover:text-[#1C1C1C]"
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
              className="rounded-2xl border border-[#E5E7E3] bg-white p-4 shadow-2xs animate-pulse flex items-start gap-3"
            >
              <div className="h-9 w-9 rounded-xl bg-[#E5E7E3]/60 shrink-0" />
              <div className="flex-1 space-y-2">
                <div className="h-4 w-1/3 rounded bg-[#E5E7E3]/70" />
                <div className="h-3 w-3/4 rounded bg-[#E5E7E3]/50" />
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
                    ? "border-[#E5E7E3] bg-white hover:border-[#d0d3cd] hover:bg-[#F7F8F6]"
                    : "border-[#43B512]/40 bg-[#EAF7E3]/35 shadow-2xs hover:bg-[#EAF7E3]/50"
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-3.5 min-w-0">
                    <div
                      className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border ${
                        item.isRead
                          ? "border-[#E5E7E3] bg-[#F7F8F6] text-[#525252]"
                          : "border-[#16803C]/20 bg-[#EAF7E3] text-[#174E36]"
                      }`}
                    >
                      <Icon className="h-4 w-4 stroke-[1.8]" />
                    </div>

                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <p
                          className={`text-sm sm:text-[15px] tracking-tight ${
                            item.isRead
                              ? "font-semibold text-[#1C1C1C]"
                              : "font-bold text-[#174E36]"
                          }`}
                        >
                          {item.title}
                        </p>
                        {!item.isRead && (
                          <span className="h-2 w-2 rounded-full bg-[#43B512] shrink-0" />
                        )}
                      </div>
                      <p className="mt-1 text-xs sm:text-sm leading-relaxed text-[#525252] font-normal">
                        {item.body}
                      </p>
                    </div>
                  </div>

                  <time className="shrink-0 whitespace-nowrap text-xs font-medium text-[#525252] tabular-nums font-data">
                    {formatNoticeDate(item.createdAt)}
                  </time>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="mt-8 rounded-2xl border border-dashed border-[#E5E7E3] bg-white p-10 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#EAF7E3] text-[#174E36] mb-3">
            <Inbox className="h-6 w-6 stroke-[1.8]" />
          </div>
          <h3 className="font-heading text-lg font-bold text-[#1C1C1C]">
            {filter === "unread" ? "No unread notifications" : "You're all caught up"}
          </h3>
          <p className="mt-1 text-xs sm:text-sm text-[#525252] max-w-sm mx-auto leading-relaxed">
            {filter === "unread"
              ? "All your notifications have been marked as read."
              : "Booking confirmations, slot reminders, and arena announcements will appear here."}
          </p>
        </div>
      )}
    </div>
  );
}
