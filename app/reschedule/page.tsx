import { createClient } from "@/lib/supabase/server";
import Navbar from "@/components/layout/Navbar";
import RescheduleClient from "@/components/booking/RescheduleClient";
import { notFound } from "next/navigation";

interface Props {
  searchParams: { bookingId?: string };
}

export default async function ReschedulePage({ searchParams }: Props) {
  const { bookingId } = searchParams;
  if (!bookingId) notFound();

  const supabase = createClient();

  // Get current booking
  const { data: booking } = await supabase
    .from("bookings")
    .select("*, flight:flights(*), seat:seats(*)")
    .eq("id", bookingId)
    .single();

  if (!booking || booking.status !== "confirmed") notFound();

  // Get alternative flights on same route
  const { data: altFlights } = await supabase
    .from("flights")
    .select("*")
    .eq("origin", booking.flight.origin)
    .eq("destination", booking.flight.destination)
    .neq("id", booking.flight_id)
    .gt("departs_at", new Date().toISOString())
    .neq("status", "cancelled")
    .order("departs_at");

  return (
    <div className="min-h-screen bg-surface-950">
      <Navbar />
      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-8">
        <h1 className="font-display text-2xl font-bold mb-2">Reschedule Flight</h1>
        <p className="text-white/50 text-sm mb-8">
          Current booking: <span className="text-brand-400 font-mono">{booking.pnr_code}</span>
        </p>
        <RescheduleClient
          booking={booking}
          alternativeFlights={altFlights ?? []}
        />
      </div>
    </div>
  );
}
