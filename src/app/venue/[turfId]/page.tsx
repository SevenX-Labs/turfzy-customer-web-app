import Link from "next/link";
import type { Metadata } from "next";
import { Brand } from "@/components/ui";

const API_BASE =
  process.env.NEXT_PUBLIC_API_URL || "https://turfsy.onrender.com";

interface VenuePageProps {
  params: Promise<{ turfId: string }>;
  searchParams: Promise<{ src?: string; date?: string }>;
}

async function fetchVenuePreview(turfId: string, date: string) {
  try {
    const [turfRes, availRes] = await Promise.all([
      fetch(`${API_BASE}/api/v3/turfs/${encodeURIComponent(turfId)}`, {
        next: { revalidate: 30 },
      }),
      fetch(
        `${API_BASE}/api/v3/booking/public/availability/${encodeURIComponent(
          turfId
        )}?date=${encodeURIComponent(date)}`,
        { cache: "no-store" }
      ),
    ]);

    const turfJson = turfRes.ok ? await turfRes.json() : null;
    const availJson = availRes.ok ? await availRes.json() : null;

    const turf = turfJson?.data || (turfJson?.id ? turfJson : null);
    const availability = availJson?.data || null;
    return { turf, availability };
  } catch {
    return { turf: null, availability: null };
  }
}

export async function generateMetadata({
  params,
}: VenuePageProps): Promise<Metadata> {
  const { turfId } = await params;
  const today = new Date().toISOString().split("T")[0];
  const { turf } = await fetchVenuePreview(turfId, today);
  const name = turf?.name ? `${turf.name} — Book on Turfzy` : "Book Turf on Turfzy";
  return {
    title: name,
    description: "Check live slot availability and book instantly on Turfzy Web or App.",
  };
}

export default async function VenueQrLandingPage({
  params,
  searchParams,
}: VenuePageProps) {
  const { turfId } = await params;
  const query = await searchParams;
  const today = query.date || new Date().toISOString().split("T")[0];
  const { turf, availability } = await fetchVenuePreview(turfId, today);

  const turfName = turf?.name || "Turfzy Venue";
  const location = [turf?.address, turf?.city].filter(Boolean).join(", ");
  const dayPrice = turf?.weekdayDayPrice ?? 0;

  const bookedSlots = new Set<string>(
    (availability?.bookedSlots || []).map((b: { startTime: string }) => b.startTime)
  );
  const openSlots = (availability?.slotPricing || [])
    .filter(
      (s: { startTime: string; isWaitlistAvailable?: boolean }) =>
        !bookedSlots.has(s.startTime) && !s.isWaitlistAvailable
    )
    .slice(0, 6);

  const quickWebPath = `/book-slot?turfId=${encodeURIComponent(turfId)}`;
  const deepLinkUrl = `turfzy://venue/${encodeURIComponent(turfId)}?src=${encodeURIComponent(
    query.src || "gate_qr"
  )}`;
  const playStoreUrl = `https://play.google.com/store/apps/details?id=com.turfzy.app&referrer=${encodeURIComponent(
    `turfId=${turfId}&src=${query.src || "gate_qr"}`
  )}`;

  return (
    <main className="min-h-screen bg-zinc-50 px-4 py-8 text-black">
      <div className="mx-auto flex w-full max-w-lg flex-col gap-5">
        <div className="flex items-center justify-between">
          <Brand />
          <span className="rounded-full bg-[#89e900] px-3 py-1 text-[11px] font-black uppercase tracking-wider text-black">
            Instant Booking
          </span>
        </div>

        <section className="rounded-3xl border border-zinc-200 bg-white p-6 shadow-sm">
          <h1 className="text-2xl font-black tracking-tight text-black sm:text-3xl">
            {turfName}
          </h1>
          {location && (
            <p className="mt-1 text-sm text-zinc-600">{location}</p>
          )}

          <div className="mt-4 flex flex-wrap gap-2 text-xs font-bold text-zinc-800">
            {dayPrice > 0 && (
              <span className="rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-1.5">
                Starting ₹{dayPrice}/hr
              </span>
            )}
            {turf?.openTime && turf?.closeTime && (
              <span className="rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-1.5">
                Hours: {turf.openTime} – {turf.closeTime}
              </span>
            )}
          </div>

          <div className="mt-6">
            <p className="mb-2.5 text-xs font-extrabold uppercase tracking-wider text-zinc-500">
              Today&apos;s Open Slots ({today})
            </p>
            {openSlots.length > 0 ? (
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                {openSlots.map(
                  (slot: { startTime: string; endTime: string; finalPrice: number }) => (
                    <Link
                      key={slot.startTime}
                      href={`${quickWebPath}&date=${encodeURIComponent(
                        today
                      )}&startTime=${encodeURIComponent(slot.startTime)}`}
                      className="flex flex-col rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2.5 transition hover:border-black hover:bg-[#89e900]/20"
                    >
                      <span className="text-xs font-extrabold text-black">
                        {slot.startTime} – {slot.endTime}
                      </span>
                      <span className="text-xs font-bold text-zinc-700">
                        ₹{slot.finalPrice}
                      </span>
                    </Link>
                  )
                )}
              </div>
            ) : (
              <p className="rounded-xl border border-zinc-200 bg-zinc-50 px-3.5 py-3 text-xs text-zinc-600">
                Tap Quick Book on Web to see the full calendar and waitlist slots.
              </p>
            )}
          </div>

          <div className="mt-7 flex flex-col gap-3">
            <Link
              href={quickWebPath}
              className="flex w-full items-center justify-center rounded-2xl bg-[#89e900] px-5 py-3.5 text-sm font-black text-black transition hover:brightness-95"
            >
              Quick Book on Web (No Download)
            </Link>

            <a
              href={deepLinkUrl}
              className="flex w-full items-center justify-center rounded-2xl border border-zinc-300 bg-white px-5 py-3 text-sm font-bold text-black transition hover:bg-zinc-100"
            >
              Open in Turfzy App
            </a>

            <a
              href={playStoreUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="pt-1 text-center text-xs font-semibold text-zinc-600 underline underline-offset-4 hover:text-black"
            >
              Don&apos;t have the app? Download Turfzy on Google Play
            </a>
          </div>
        </section>
      </div>
    </main>
  );
}
