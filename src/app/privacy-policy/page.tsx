import Link from "next/link";
import { ArrowLeft, Lock } from "lucide-react";

export default function PrivacyPage() {
  return (
    <main className="mx-auto min-h-screen max-w-4xl px-4 py-8 sm:px-6 lg:px-8 bg-canvas">
      <Link
        href="/home"
        className="inline-flex min-h-[40px] items-center gap-1.5 text-xs font-semibold text-ink-muted hover:text-brand-deep transition"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        <span>Back to Turfzy</span>
      </Link>

      <div className="mt-6 border-b border-line pb-6">
        <div className="inline-flex items-center gap-1.5 rounded-full bg-brand-soft px-2.5 py-0.5 text-xs font-semibold text-brand-deep">
          <Lock className="h-3.5 w-3.5" />
          <span>DATA PRIVACY</span>
        </div>
        <h1 className="mt-2 text-3xl sm:text-4xl font-bold tracking-tight text-ink font-heading">
          Privacy Policy
        </h1>
        <p className="mt-2 text-xs sm:text-sm text-ink-muted">
          Last updated: October 2026 · How Turfzy secures your personal and booking data
        </p>
      </div>

      <div className="mt-8 space-y-6 text-sm text-ink-muted leading-relaxed">
        <div className="rounded-2xl border border-line bg-surface p-6 shadow-xs">
          <h2 className="text-base font-bold text-ink mb-2 font-heading">1. Information We Collect</h2>
          <p>
            Turfzy collects your mobile number for SMS OTP verification, your profile name, email, and location preferences (such as city or district) to display relevant nearby turfs and provide accurate slot availability.
          </p>
        </div>

        <div className="rounded-2xl border border-line bg-surface p-6 shadow-xs">
          <h2 className="text-base font-bold text-ink mb-2 font-heading">2. Booking & Payment Information</h2>
          <p>
            When you initiate online payments via Razorpay or UPI gateways, payment credentials are processed directly through end-to-end encrypted PCI-DSS compliant banking channels. Turfzy never stores raw credit/debit card numbers or UPI PINs.
          </p>
        </div>

        <div className="rounded-2xl border border-line bg-surface p-6 shadow-xs">
          <h2 className="text-base font-bold text-ink mb-2 font-heading">3. Notifications & Communication</h2>
          <p>
            We send transactional booking updates, QR pass links, and game reminders via SMS and push notifications. You can customize your notification preferences at any time from your Account Settings.
          </p>
        </div>

        <div className="rounded-2xl border border-line bg-surface p-6 shadow-xs">
          <h2 className="text-base font-bold text-ink mb-2 font-heading">4. Your Data Rights</h2>
          <p>
            You have the right to inspect, edit, or request complete deletion of your Turfzy player profile and historical game records. Reach out to our support team at <strong className="text-ink">support@turfsy.app</strong> for data assistance.
          </p>
        </div>
      </div>
    </main>
  );
}
