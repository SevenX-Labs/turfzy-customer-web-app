"use client";

import Link from "next/link";
import { useState } from "react";
import {
  HelpCircle,
  Mail,
  Calendar,
  MessageSquare,
  ShieldAlert,
  ChevronDown,
  ArrowRight,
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
      <div className="border-b border-zinc-200/80 pb-6">
        <p className="text-[11px] font-black uppercase tracking-widest text-[#10271D]">
          HELP & ASSISTANCE
        </p>
        <h1 className="mt-1 text-2xl sm:text-3xl font-black tracking-tight text-zinc-900">
          How can we help you?
        </h1>
        <p className="mt-1 text-xs text-zinc-500 font-medium">
          Get fast resolution for bookings, payments, and ground rules.
        </p>
      </div>

      {/* Quick Action Support Cards */}
      <div className="mt-6 grid gap-4 sm:grid-cols-2">
        {/* Email Support Card */}
        <div className="rounded-3xl border border-zinc-200/90 bg-white p-6 shadow-xs">
          <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-zinc-100 text-[#10271D]">
            <Mail className="h-5 w-5" />
          </div>
          <h2 className="mt-4 text-base font-black text-zinc-900">Direct Email Support</h2>
          <p className="mt-1 text-xs text-zinc-500 font-medium leading-relaxed">
            Our customer experience team typically responds within 2 hours during match hours.
          </p>

          <div className="mt-4 flex items-center justify-between rounded-xl bg-zinc-50 border border-zinc-200/70 px-3.5 py-2.5">
            <span className="text-xs font-mono font-bold text-zinc-800">support@turfsy.app</span>
            <div className="flex items-center gap-2">
              <button
                onClick={copyEmail}
                className="flex items-center gap-1 text-[11px] font-bold text-zinc-500 hover:text-zinc-900 transition"
              >
                {copied ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
                <span>{copied ? "Copied" : "Copy"}</span>
              </button>
              <a
                href="mailto:support@turfsy.app"
                className="rounded-lg bg-[#10271D] px-2.5 py-1 text-[11px] font-black text-[#C7F36B] hover:bg-[#193B2A] transition"
              >
                Open Mail
              </a>
            </div>
          </div>
        </div>

        {/* Booking Reference Card */}
        <div className="rounded-3xl border border-zinc-200/90 bg-white p-6 shadow-xs flex flex-col justify-between">
          <div>
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-zinc-100 text-[#10271D]">
              <Calendar className="h-5 w-5" />
            </div>
            <h2 className="mt-4 text-base font-black text-zinc-900">Booking Specific Inquiries</h2>
            <p className="mt-1 text-xs text-zinc-500 font-medium leading-relaxed">
              For changes, cancellations, invoices, or payment disputes, open the relevant booking pass first to quote the reference ID.
            </p>
          </div>

          <Link
            href="/bookings"
            className="mt-4 inline-flex items-center justify-between rounded-xl border border-zinc-200 bg-zinc-50 px-4 py-2.5 text-xs font-bold text-zinc-800 hover:bg-zinc-100 transition"
          >
            <span>Go to My Bookings</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </div>

      {/* Frequently Asked Questions */}
      <section className="mt-8 rounded-3xl border border-zinc-200/90 bg-white p-6 sm:p-7 shadow-xs">
        <div className="flex items-center gap-2.5 mb-5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-zinc-100 text-[#10271D]">
            <HelpCircle className="h-4 w-4" />
          </div>
          <div>
            <h2 className="text-base font-black text-zinc-900">Frequently Asked Questions</h2>
            <p className="text-xs text-zinc-500 font-medium">Quick answers to common questions</p>
          </div>
        </div>

        <div className="divide-y divide-zinc-100">
          {faqs.map((faq, idx) => {
            const isOpen = openFaq === idx;
            return (
              <div key={idx} className="py-4">
                <button
                  onClick={() => setOpenFaq(isOpen ? null : idx)}
                  className="flex w-full items-center justify-between gap-4 text-left transition"
                >
                  <span className="text-xs sm:text-sm font-black text-zinc-900">
                    {faq.q}
                  </span>
                  <ChevronDown
                    className={`h-4 w-4 shrink-0 text-zinc-400 transition-transform ${
                      isOpen ? "rotate-180 text-zinc-900" : ""
                    }`}
                  />
                </button>
                {isOpen && (
                  <p className="mt-2 text-xs leading-relaxed text-zinc-600 font-medium pr-6 animate-in fade-in">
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
