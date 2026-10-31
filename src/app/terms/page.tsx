import Link from "next/link";
import { ArrowLeft, FileText } from "lucide-react";

export default function TermsPage() {
  return (
    <main className="mx-auto min-h-screen max-w-4xl px-4 py-8 sm:px-6 lg:px-8 bg-[#F7F8F6]">
      <Link
        href="/home"
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#525252] hover:text-[#174E36] transition"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        <span>Back to Turfzy</span>
      </Link>

      <div className="mt-6 border-b border-[#E5E7E3] pb-6">
        <div className="inline-flex items-center gap-1.5 rounded-full bg-[#EAF7E3] px-2.5 py-0.5 text-xs font-semibold text-[#174E36]">
          <FileText className="h-3.5 w-3.5" />
          <span>LEGAL TERMS</span>
        </div>
        <h1 className="mt-2 text-3xl sm:text-4xl font-bold tracking-tight text-[#1C1C1C] font-heading">
          Terms & Conditions of Service
        </h1>
        <p className="mt-2 text-xs sm:text-sm text-[#525252]">
          Last updated: October 2026 · Official booking agreement between players and venues
        </p>
      </div>

      <div className="mt-8 space-y-6 text-sm text-[#525252] leading-relaxed">
        <div className="rounded-2xl border border-[#E5E7E3] bg-white p-6 shadow-xs">
          <h2 className="text-base font-bold text-[#1C1C1C] mb-2 font-heading">1. The Turfzy Platform</h2>
          <p>
            Turfzy connects sports enthusiasts, teams, and tournament organizers with premier sports turfs, box cricket arenas, and football grounds. All bookings, time slots, pricing structures, and cancellations are subject to the specific arena&apos;s posted rules and schedules.
          </p>
        </div>

        <div className="rounded-2xl border border-[#E5E7E3] bg-white p-6 shadow-xs">
          <h2 className="text-base font-bold text-[#1C1C1C] mb-2 font-heading">2. Booking, Payment & Deposits</h2>
          <p>
            When completing a reservation, you agree to pay the specified slot amount or required deposit. If you choose the &quot;Pay at Turf / Cash&quot; payment option, you commit to paying the full remaining balance prior to game commencement on the turf premises.
          </p>
        </div>

        <div className="rounded-2xl border border-[#E5E7E3] bg-white p-6 shadow-xs">
          <h2 className="text-base font-bold text-[#1C1C1C] mb-2 font-heading">3. Cancellation & Refund Policy</h2>
          <p>
            Cancellations are calculated based on the arena operator&apos;s tiered notice requirements. Late cancellations or no-shows within restricted windows may forfeit the booking deposit or incur a penalty on your player gamification streak and points.
          </p>
        </div>

        <div className="rounded-2xl border border-[#E5E7E3] bg-white p-6 shadow-xs">
          <h2 className="text-base font-bold text-[#1C1C1C] mb-2 font-heading">4. Turf Ground Rules & Conduct</h2>
          <p>
            Players must adhere to the venue&apos;s footwear guidelines (e.g., turf studs/flat soles as required by the ground surface). Venues reserve the right to deny admission or forfeit games for reckless conduct or intentional damage to turf amenities.
          </p>
        </div>
      </div>
    </main>
  );
}
