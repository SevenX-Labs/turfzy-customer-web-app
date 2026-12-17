"use client";

import { useState, type ButtonHTMLAttributes, type InputHTMLAttributes, type ReactNode } from "react";
import { LucideIcon, Calendar } from "lucide-react";

export function Brand({ className = "" }: { className?: string }) {
  return (
    <div className={`inline-flex items-center gap-2.5 ${className}`}>
      <svg
        viewBox="0 0 40 28"
        fill="none"
        aria-hidden="true"
        className="h-7 w-auto shrink-0 sm:h-8"
      >
        <rect width="40" height="28" rx="6" className="fill-brand" />
        <line x1="20" y1="0" x2="20" y2="28" stroke="#FFFFFF" strokeWidth="2.2" />
        <circle cx="20" cy="14" r="5" stroke="#FFFFFF" strokeWidth="2.2" />
        <path d="M0 7H7.5V21H0" stroke="#FFFFFF" strokeWidth="2.2" />
        <path d="M40 7H32.5V21H40" stroke="#FFFFFF" strokeWidth="2.2" />
      </svg>
      <span className="font-heading text-lg sm:text-xl font-extrabold tracking-[0.06em] text-ink">
        TURFZY
      </span>
    </div>
  );
}

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "primary" | "accent" | "secondary" | "ghost" | "danger";
  size?: "sm" | "md" | "lg";
}

export function Button({
  className = "",
  variant = "primary",
  size = "md",
  children,
  ...props
}: ButtonProps) {
  const base =
    "inline-flex items-center justify-center gap-2 rounded-xl font-semibold transition-transform duration-100 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50 disabled:active:scale-100";

  const sizeStyles = {
    sm: "min-h-[36px] px-3 py-1.5 text-xs rounded-xl",
    md: "min-h-[44px] px-4 py-2 text-[15px] sm:text-sm rounded-xl",
    lg: "min-h-[48px] px-5 py-3 text-[15px] rounded-xl",
  };

  const variantStyles = {
    primary:
      "bg-brand text-[#000000] hover:bg-brand-hover focus-visible:outline-2 focus-visible:outline-brand",
    accent:
      "bg-surface-2 text-ink border border-line hover:bg-line/50 focus-visible:outline-2 focus-visible:outline-brand",
    secondary:
      "border border-line bg-surface-2 text-ink hover:bg-line/40",
    ghost:
      "text-ink-muted hover:text-ink hover:bg-surface-2",
    danger:
      "bg-error/10 text-error border border-error/25 hover:bg-error/15",
  };

  return (
    <button
      className={`${base} ${sizeStyles[size]} ${variantStyles[variant]} ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}

export function Field({
  className = "",
  ...props
}: InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      className={`min-h-[44px] w-full rounded-xl border border-line bg-surface px-3.5 py-2.5 text-base sm:text-sm font-normal text-ink placeholder:text-ink-muted/60 transition-all duration-150 focus:border-brand focus:bg-surface focus:outline-none focus:ring-3 focus:ring-brand-soft disabled:bg-canvas disabled:text-ink-muted/50 ${className}`}
      {...props}
    />
  );
}

export function Spinner({ className = "h-5 w-5" }: { className?: string }) {
  return (
    <div
      className={`animate-spin rounded-full border-2 border-line border-t-brand ${className}`}
      role="status"
      aria-label="Loading"
    />
  );
}

export function Empty({
  title,
  children,
  action,
  icon: Icon = Calendar,
}: {
  title: string;
  children?: ReactNode;
  action?: ReactNode;
  icon?: LucideIcon;
}) {
  return (
    <div className="rounded-2xl border border-line bg-surface p-8 sm:p-10 text-center">
      <Icon className="mx-auto h-7 w-7 text-ink-muted" strokeWidth={1.75} />
      <h3 className="mt-3 font-heading text-base font-bold text-ink">
        {title}
      </h3>
      {children && (
        <p className="mx-auto mt-1 max-w-sm text-xs sm:text-sm leading-relaxed text-ink-muted">
          {children}
        </p>
      )}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function StatusBadge({
  status,
  className = "",
}: {
  status: string;
  className?: string;
}) {
  const norm = status.toUpperCase();

  let styles = "bg-canvas text-ink-muted border-line";
  if (norm === "CONFIRMED" || norm === "ACTIVE" || norm === "SUCCESS") {
    styles = "bg-brand-soft text-brand-deep border-brand/25";
  } else if (norm === "PENDING" || norm === "UPCOMING") {
    styles = "bg-warning/15 text-amber-800 dark:text-amber-300 border-warning/30";
  } else if (norm === "CANCELLED" || norm === "FAILED") {
    styles = "bg-error/10 text-error border-error/25";
  } else if (norm === "COMPLETED") {
    styles = "bg-canvas text-ink-muted border-line";
  }

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold tracking-wide ${styles} ${className}`}
    >
      <span className="h-1.5 w-1.5 rounded-full bg-current opacity-80" />
      <span>{status}</span>
    </span>
  );
}

export type AvatarCandidate = {
  avatarUrl?: string | null;
  avatar?: string | null;
  profilePicture?: string | null;
  profileImage?: string | null;
  user?: {
    avatarUrl?: string | null;
    avatar?: string | null;
    profilePicture?: string | null;
    profileImage?: string | null;
  } | null;
};

export function resolveAvatarUrl(entity?: AvatarCandidate | null): string | null {
  if (!entity) return null;
  const raw =
    entity.avatarUrl ||
    entity.avatar ||
    entity.profilePicture ||
    entity.profileImage ||
    entity.user?.avatarUrl ||
    entity.user?.avatar ||
    entity.user?.profilePicture ||
    entity.user?.profileImage;
  return typeof raw === "string" && raw.trim() ? raw.trim() : null;
}

export function PlayerAvatar({
  src,
  name,
  size = "md",
  highlight = false,
  className = "",
}: {
  src?: string | null;
  name?: string | null;
  size?: "sm" | "md" | "lg" | "xl";
  highlight?: boolean;
  className?: string;
}) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const showImage = Boolean(src && failedSrc !== src);
  const initial = (name || "P").trim().slice(0, 1).toUpperCase();

  const sizeMap = {
    sm: "h-8 w-8 text-xs",
    md: "h-9 w-9 text-xs",
    lg: "h-11 w-11 text-sm",
    xl: "h-13 w-13 text-lg",
  };

  if (showImage && src) {
    return (
      <img
        src={src}
        alt={name || "Player"}
        loading="lazy"
        decoding="async"
        onError={() => setFailedSrc(src)}
        className={`shrink-0 rounded-full object-cover ${sizeMap[size]} ${
          highlight ? "ring-2 ring-brand" : "ring-1 ring-line"
        } ${className}`}
      />
    );
  }

  return (
    <span
      className={`flex shrink-0 items-center justify-center rounded-full font-heading font-extrabold ${sizeMap[size]} ${
        highlight ? "bg-brand text-[#000000]" : "bg-surface-2 text-ink"
      } ${className}`}
    >
      {initial}
    </span>
  );
}
