import { createClient } from "@/lib/supabase/server";
import Navbar from "@/components/layout/Navbar";
import ConfirmationClient from "@/components/booking/ConfirmationClient";
import { notFound } from "next/navigation";

interface Props {
  searchParams: { bookingId?: string };
}

export default async function ConfirmationPage({ searchParams }: Props) {
  const { bookingId } = searchParams;
  if (!bookingId) notFound();

  const supabase = createClient();
  const { data: booking } = await supabase
    .from("bookings")
    .select(`
      *,
      flight:flights(*),
      seat:seats(*),
      passengers(*)
    `)
    .eq("id", bookingId)
    .single();

  if (!booking) notFound();

  return (
    <div className="min-h-screen bg-surface-950">
      <Navbar />
      <div className="max-w-2xl mx-auto px-4 sm:px-6 py-12">
        <ConfirmationClient booking={booking} />
      </div>
    </div>
  );
}
