"use client";

import type { ButtonHTMLAttributes, InputHTMLAttributes, ReactNode } from "react";
import { LucideIcon, Sparkles } from "lucide-react";

export function Brand({ className = "" }: { className?: string }) {
  return (
    <div className={`inline-flex items-center gap-2 ${className}`}>
      <img
        src="/logo.png"
        alt="Turfzy"
        className="h-8 sm:h-9 w-auto max-w-[150px] object-contain"
        onError={(e) => {
          // Fallback if logo fails
          const target = e.currentTarget;
          target.style.display = "none";
          if (target.nextElementSibling) {
            (target.nextElementSibling as HTMLElement).style.display = "flex";
          }
        }}
      />
      <span className="hidden items-center font-heading text-xl font-bold tracking-tight text-[#174E36]">
        TURF<span className="text-[#43B512]">ZY</span>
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
    "inline-flex items-center justify-center gap-2 rounded-xl font-medium transition-all duration-150 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50 disabled:active:scale-100";

  const sizeStyles = {
    sm: "px-3 py-1.5 text-xs font-semibold rounded-lg",
    md: "px-4 py-2.5 text-sm font-semibold rounded-xl",
    lg: "px-6 py-3.5 text-base font-semibold rounded-xl",
  };

  const variantStyles = {
    primary:
      "bg-[#174E36] text-white hover:bg-[#123e2b] shadow-xs hover:shadow focus-visible:outline-2 focus-visible:outline-[#174E36]",
    accent:
      "bg-[#43B512] text-white hover:bg-[#31900D] shadow-xs hover:shadow focus-visible:outline-2 focus-visible:outline-[#43B512]",
    secondary:
      "border border-[#E5E7E3] bg-white text-[#1C1C1C] hover:bg-[#F7F8F6] hover:border-[#d0d3cd] shadow-2xs",
    ghost:
      "text-[#525252] hover:text-[#1C1C1C] hover:bg-[#EAF7E3]/50",
    danger:
      "bg-red-50 text-[#DC2626] border border-red-200 hover:bg-red-100/70",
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
      className={`w-full rounded-xl border border-[#E5E7E3] bg-white px-3.5 py-2.5 text-sm font-normal text-[#1C1C1C] placeholder:text-[#525252]/60 transition-all duration-150 focus:border-[#174E36] focus:bg-white focus:outline-none focus:ring-3 focus:ring-[#EAF7E3] disabled:bg-[#F7F8F6] disabled:text-[#525252]/50 ${className}`}
      {...props}
    />
  );
}

export function Spinner({ className = "h-5 w-5" }: { className?: string }) {
  return (
    <div
      className={`animate-spin rounded-full border-2 border-[#E5E7E3] border-t-[#174E36] ${className}`}
      role="status"
      aria-label="Loading"
    />
  );
}

export function Empty({
  title,
  children,
  action,
  icon: Icon = Sparkles,
}: {
  title: string;
  children?: ReactNode;
  action?: ReactNode;
  icon?: LucideIcon;
}) {
  return (
    <div className="rounded-2xl border border-dashed border-[#E5E7E3] bg-white/80 p-8 sm:p-12 text-center">
      <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#EAF7E3] text-[#174E36]">
        <Icon className="h-6 w-6 stroke-[1.8]" />
      </div>
      <h3 className="mt-3.5 font-heading text-base font-semibold text-[#1C1C1C]">
        {title}
      </h3>
      {children && (
        <p className="mx-auto mt-1.5 max-w-sm text-xs sm:text-sm leading-relaxed text-[#525252]">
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

  let styles = "bg-[#F7F8F6] text-[#525252] border-[#E5E7E3]";
  if (norm === "CONFIRMED" || norm === "ACTIVE" || norm === "SUCCESS") {
    styles = "bg-[#EAF7E3] text-[#16803C] border-[#16803C]/20";
  } else if (norm === "PENDING" || norm === "UPCOMING") {
    styles = "bg-amber-50 text-[#D97706] border-[#D97706]/20";
  } else if (norm === "CANCELLED" || norm === "FAILED") {
    styles = "bg-red-50 text-[#DC2626] border-[#DC2626]/20";
  } else if (norm === "COMPLETED") {
    styles = "bg-zinc-100 text-[#525252] border-[#E5E7E3]";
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

