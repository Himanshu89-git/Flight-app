import { createClient } from "@/lib/supabase/server";
import Navbar from "@/components/layout/Navbar";
import SeatMap from "@/components/seat-map/SeatMap";
import type { Seat, Flight } from "@/lib/types";
import { notFound } from "next/navigation";
import BookingSteps from "@/components/booking/BookingSteps";

interface Props {
  searchParams: { flightId?: string; class?: string };
}

export default async function SeatSelectionPage({ searchParams }: Props) {
  const { flightId, class: cls = "economy" } = searchParams;
  if (!flightId) notFound();

  const supabase = createClient();

  const [{ data: flight }, { data: seats }] = await Promise.all([
    supabase.from("flights").select("*").eq("id", flightId).single(),
    supabase.from("seats").select("*").eq("flight_id", flightId).order("seat_number"),
  ]);

  if (!flight) notFound();

  return (
    <div className="min-h-screen bg-surface-950">
      <Navbar />
      <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8">
        <BookingSteps currentStep="seat" />
        <div className="mb-6">
          <h1 className="font-display text-2xl font-bold">Select Your Seat</h1>
          <p className="text-white/50 text-sm mt-1">
            {(flight as Flight).flight_no} · {(flight as Flight).origin} → {(flight as Flight).destination}
          </p>
        </div>
        <SeatMap
          flight={flight as Flight}
          seats={(seats ?? []) as Seat[]}
          preferredClass={cls as "economy" | "business" | "first"}
        />
      </div>
    </div>
  );
}
