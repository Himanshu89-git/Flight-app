"use client";

import { useRouter } from "next/navigation";
import { Plane, Clock, ChevronRight } from "lucide-react";
import { useFlightStore } from "@/lib/store/useFlightStore";
import { formatTime, formatCurrency, flightDuration } from "@/lib/utils";
import type { Flight, SeatClass } from "@/lib/types";
import { cn } from "@/lib/utils";

interface Props {
  flight: Flight;
  passengers: number;
  seatClass: SeatClass;
  index?: number;
}

const CLASS_FEE: Record<SeatClass, number> = {
  economy: 0,
  business: 3000,
  first: 8000,
};

export default function FlightCard({ flight, passengers, seatClass, index = 0 }: Props) {
  const router = useRouter();
  const { setSelectedFlight, setCurrentStep, setSearchQuery } = useFlightStore();

  const totalPrice = (flight.base_price + CLASS_FEE[seatClass]) * passengers;

  function handleSelect() {
    setSelectedFlight(flight);
    setSearchQuery({ class: seatClass, passengers });
    setCurrentStep("seat");
    router.push(`/booking/seat-selection?flightId=${flight.id}&class=${seatClass}`);
  }

  const statusColors: Record<string, string> = {
    scheduled: "text-emerald-400 bg-emerald-500/10",
    boarding: "text-amber-400 bg-amber-500/10",
    delayed: "text-red-400 bg-red-500/10",
    departed: "text-blue-400 bg-blue-500/10",
  };

  return (
    <div
      className="card-hover p-5 sm:p-6 cursor-pointer group animate-slide-up"
      style={{ animationDelay: `${index * 80}ms`, animationFillMode: "backwards" }}
      onClick={handleSelect}
    >
      <div className="flex flex-col sm:flex-row sm:items-center gap-4">
        {/* Flight info */}
        <div className="flex-1">
          <div className="flex items-center gap-2 mb-3">
            <span className="text-xs font-mono font-semibold text-brand-400 bg-brand-500/10
                             border border-brand-500/20 px-2 py-0.5 rounded">
              {flight.flight_no}
            </span>
            <span className={cn(
              "text-xs font-medium px-2 py-0.5 rounded capitalize",
              statusColors[flight.status] ?? "text-white/40 bg-white/5"
            )}>
              {flight.status}
            </span>
            <span className="text-xs text-white/30">{flight.aircraft_type}</span>
          </div>

          {/* Times */}
          <div className="flex items-center gap-4">
            <div>
              <p className="font-display text-2xl font-bold">{formatTime(flight.departs_at)}</p>
              <p className="text-sm text-white/50 font-medium">{flight.origin}</p>
            </div>

            <div className="flex-1 flex flex-col items-center gap-1">
              <p className="text-xs text-white/30 flex items-center gap-1">
                <Clock className="w-3 h-3" />
                {flightDuration(flight.departs_at, flight.arrives_at)}
              </p>
              <div className="w-full flex items-center gap-1">
                <div className="flex-1 h-px bg-white/10" />
                <Plane className="w-3.5 h-3.5 text-brand-400" />
                <div className="flex-1 h-px bg-white/10" />
              </div>
              <p className="text-xs text-white/30">Direct</p>
            </div>

            <div className="text-right">
              <p className="font-display text-2xl font-bold">{formatTime(flight.arrives_at)}</p>
              <p className="text-sm text-white/50 font-medium">{flight.destination}</p>
            </div>
          </div>
        </div>

        {/* Price & CTA */}
        <div className="flex sm:flex-col items-center sm:items-end justify-between sm:justify-center
                        gap-3 sm:gap-2 sm:min-w-[140px]">
          <div className="text-right">
            <p className="font-display text-xl font-bold text-white">
              {formatCurrency(totalPrice)}
            </p>
            <p className="text-xs text-white/40">
              {passengers > 1 ? `for ${passengers} pax` : "per person"} · {seatClass}
            </p>
          </div>
          <button className="btn-primary flex items-center gap-1.5 py-2 px-4 text-sm whitespace-nowrap">
            Select
            <ChevronRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
          </button>
        </div>
      </div>
    </div>
  );
}
