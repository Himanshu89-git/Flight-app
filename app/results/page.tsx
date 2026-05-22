import { Suspense } from "react";
import { createClient } from "@/lib/supabase/server";
import Navbar from "@/components/layout/Navbar";
import FlightCard from "@/components/flight/FlightCard";
import ResultsFilters from "@/components/flight/ResultsFilters";
import type { Flight } from "@/lib/types";
import { Plane } from "lucide-react";

interface Props {
  searchParams: {
    origin?: string;
    dest?: string;
    date?: string;
    pax?: string;
    class?: string;
  };
}

async function FlightResults({ searchParams }: Props) {
  const supabase = createClient();
  const { origin, dest, date, pax = "1", class: cls = "economy" } = searchParams;

  if (!origin || !dest || !date) {
    return (
      <div className="text-center py-20 text-white/40">
        <p>Please provide origin, destination, and date.</p>
      </div>
    );
  }

  const dateStart = `${date}T00:00:00`;
  const dateEnd = `${date}T23:59:59`;

  const { data: flights, error } = await supabase
    .from("flights")
    .select("*")
    .eq("origin", origin)
    .eq("destination", dest)
    .gte("departs_at", dateStart)
    .lte("departs_at", dateEnd)
    .neq("status", "cancelled")
    .order("departs_at");

  if (error) {
    return (
      <div className="text-center py-20 text-red-400">
        <p>Error loading flights: {error.message}</p>
      </div>
    );
  }

  if (!flights || flights.length === 0) {
    return (
      <div className="text-center py-20">
        <div className="w-16 h-16 bg-white/5 rounded-full flex items-center justify-center mx-auto mb-4">
          <Plane className="w-8 h-8 text-white/20" />
        </div>
        <p className="text-white/40 text-lg font-medium">No flights found</p>
        <p className="text-white/30 text-sm mt-1">Try a different date or route</p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {(flights as Flight[]).map((flight, i) => (
        <FlightCard
          key={flight.id}
          flight={flight}
          passengers={Number(pax)}
          seatClass={cls as "economy" | "business" | "first"}
          index={i}
        />
      ))}
    </div>
  );
}

export default function ResultsPage({ searchParams }: Props) {
  const { origin, dest, date, pax = "1", class: cls = "economy" } = searchParams;

  return (
    <div className="min-h-screen bg-surface-950">
      <Navbar />
      <div className="max-w-4xl mx-auto px-4 sm:px-6 py-8">
        {/* Header */}
        <div className="mb-6 animate-fade-in">
          <div className="flex items-center gap-3 mb-1">
            <h1 className="font-display text-2xl font-bold">
              {origin} <span className="text-white/30">→</span> {dest}
            </h1>
          </div>
          <p className="text-white/50 text-sm">
            {date} · {pax} passenger{Number(pax) > 1 ? "s" : ""} · {" "}
            <span className="capitalize">{cls}</span>
          </p>
        </div>

        <ResultsFilters />

        <Suspense
          fallback={
            <div className="space-y-3">
              {[...Array(3)].map((_, i) => (
                <div key={i} className="card p-6 animate-pulse">
                  <div className="h-5 bg-white/10 rounded w-32 mb-4" />
                  <div className="h-4 bg-white/5 rounded w-full" />
                </div>
              ))}
            </div>
          }
        >
          <FlightResults searchParams={searchParams} />
        </Suspense>
      </div>
    </div>
  );
}
