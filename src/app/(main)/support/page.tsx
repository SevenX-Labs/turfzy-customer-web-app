"use client";

import Link from "next/link";
import { useState } from "react";
import {
  HelpCircle,
  Mail,
  Calendar,
  ChevronDown,
  Copy,
  Check,
} from "lucide-react";

export default function SupportPage() {
  const [copied, setCopied] = useState(false);
  const [openFaq, setOpenFaq] = useState<number | null>(null);

  const copyEmail = () => {
    navigator.clipboard.writeText("support@turfsy.app");
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const faqs = [
    {
      q: "How do I cancel or reschedule a booking?",
      a: "Go to your Bookings page, select the match pass you wish to modify, and click 'Cancel Booking'. If you are within the venue's eligible cancellation window, your refund will be processed immediately according to their tier policy.",
    },
    {
      q: "How does the Team Bill Split feature work?",
      a: "On your booking pass, enter your teammate's Turfzy username in the 'Team Bill Split' section. The system automatically calculates equal shares and lets your squad pay their share directly.",
    },
    {
      q: "What payment methods are supported?",
      a: "Turfzy supports UPI (Google Pay, PhonePe, Paytm), Credit & Debit cards, Net Banking, and at eligible venues, Pay at Turf / Cash upon arrival.",
    },
    {
      q: "What if the venue is closed or unplayable due to weather?",
      a: "In case of sudden turf unavailabilities or severe weather, please contact the turf operator or email support@turfsy.app with your booking ID. A 100% refund or slot rescheduling will be issued.",
    },
  ];

  return (
    <div className="mx-auto max-w-4xl px-4 py-6 sm:px-6 lg:px-8">
      {/* Header */}
      <div className="pb-2">
        <h1 className="font-heading text-2xl sm:text-3xl font-extrabold tracking-tight text-ink">
          Support
        </h1>
        <p className="mt-1 text-xs sm:text-sm text-ink-muted">
          Quick help for bookings, payments, and venues.
        </p>
      </div>

      {/* Quick Action Support Cards */}
      <div className="mt-5 grid gap-4 sm:grid-cols-2">
        {/* Email Support Card */}
        <div className="rounded-2xl border border-line bg-surface p-5">
          <div className="flex items-center gap-2.5">
            <Mail className="h-5 w-5 text-brand" strokeWidth={1.75} />
            <h2 className="font-heading text-base font-bold text-ink">Email Support</h2>
          </div>
          <p className="mt-1.5 text-xs text-ink-muted leading-relaxed">
            Typical response under 2 hours during match hours.
          </p>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-xl bg-surface-2 px-3.5 py-2.5">
            <span className="text-xs font-data font-bold text-ink">support@turfsy.app</span>
            <div className="flex items-center gap-2">
              <button
                onClick={copyEmail}
                className="flex min-h-[38px] items-center gap-1 rounded-lg px-2.5 text-xs font-semibold text-ink-muted hover:bg-surface hover:text-ink transition"
              >
                {copied ? <Check className="h-3.5 w-3.5 text-brand" /> : <Copy className="h-3.5 w-3.5" />}
                <span>{copied ? "Copied" : "Copy"}</span>
              </button>
              <a
                href="mailto:support@turfsy.app"
                className="inline-flex min-h-[38px] items-center rounded-xl bg-brand px-3 py-1.5 text-xs font-semibold text-[#000000] hover:bg-brand-hover transition"
              >
                Open Mail
              </a>
            </div>
          </div>
        </div>

        {/* Booking Reference Card */}
        <div className="rounded-2xl border border-line bg-surface p-5 flex flex-col justify-between">
          <div>
            <div className="flex items-center gap-2.5">
              <Calendar className="h-5 w-5 text-brand" strokeWidth={1.75} />
              <h2 className="font-heading text-base font-bold text-ink">Booking Help</h2>
            </div>
            <p className="mt-1.5 text-xs text-ink-muted leading-relaxed">
              Open your booking pass for cancellations, invoices, or payment help.
            </p>
          </div>

          <Link
            href="/bookings"
            className="mt-4 inline-flex min-h-[44px] items-center justify-center rounded-xl border border-line bg-surface-2 px-4 py-2 text-xs sm:text-sm font-semibold text-ink hover:bg-line/40 transition"
          >
            Go to Bookings
          </Link>
        </div>
      </div>

      {/* Frequently Asked Questions */}
      <section className="mt-6 rounded-2xl border border-line bg-surface p-5 sm:p-6">
        <div className="flex items-center gap-2.5 mb-3">
          <HelpCircle className="h-5 w-5 text-brand" strokeWidth={1.75} />
          <h2 className="font-heading text-base font-bold text-ink">FAQs</h2>
        </div>

        <div className="divide-y divide-line/70">
          {faqs.map((faq, idx) => {
            const isOpen = openFaq === idx;
            return (
              <div key={idx} className="py-3">
                <button
                  onClick={() => setOpenFaq(isOpen ? null : idx)}
                  className="flex min-h-[44px] w-full items-center justify-between gap-4 py-1 text-left transition"
                >
                  <span className="text-xs sm:text-sm font-bold text-ink">
                    {faq.q}
                  </span>
                  <ChevronDown
                    className={`h-4 w-4 shrink-0 text-ink-muted transition-transform ${
                      isOpen ? "rotate-180 text-ink" : ""
                    }`}
                  />
                </button>
                {isOpen && (
                  <p className="mt-1.5 pb-2 text-xs sm:text-sm leading-relaxed text-ink-muted pr-6 animate-rise">
                    {faq.a}
                  </p>
                )}
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
