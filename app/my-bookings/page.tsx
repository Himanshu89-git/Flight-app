import { createClient } from "@/lib/supabase/server";
import Navbar from "@/components/layout/Navbar";
import BookingsList from "@/components/booking/BookingsList";
import type { Booking } from "@/lib/types";
import { BookOpen } from "lucide-react";
import Link from "next/link";

export default async function MyBookingsPage() {
  const supabase = createClient();
  const { data: { user } } = await supabase.auth.getUser();

  const { data: bookings } = await supabase
    .from("bookings")
    .select(`
      *,
      flight:flights(*),
      seat:seats(*),
      passengers(*)
    `)
    .eq("user_id", user!.id)
    .order("created_at", { ascending: false });

  return (
    <div className="min-h-screen bg-surface-950">
      <Navbar />
      <div className="max-w-4xl mx-auto px-4 sm:px-6 py-8">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="font-display text-2xl font-bold">My Bookings</h1>
            <p className="text-white/50 text-sm mt-1">
              {bookings?.length ?? 0} booking{bookings?.length !== 1 ? "s" : ""}
            </p>
          </div>
          <Link href="/search" className="btn-primary text-sm flex items-center gap-2">
            + New Booking
          </Link>
        </div>

        {!bookings || bookings.length === 0 ? (
          <div className="text-center py-24">
            <div className="w-16 h-16 bg-white/5 rounded-full flex items-center justify-center mx-auto mb-4">
              <BookOpen className="w-8 h-8 text-white/20" />
            </div>
            <p className="text-white/40 font-medium">No bookings yet</p>
            <p className="text-white/25 text-sm mt-1 mb-6">Your booked flights will appear here</p>
            <Link href="/search" className="btn-primary">Search Flights</Link>
          </div>
        ) : (
          <BookingsList bookings={bookings as (Booking & { flight: any; seat: any; passengers: any[] })[]} />
        )}
      </div>
    </div>
  );
}
