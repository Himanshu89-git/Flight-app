"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Plane, AlertTriangle, CheckCircle, RefreshCw } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { useUserStore } from "@/lib/store/useUserStore";
import { formatDateTime, formatCurrency, flightDuration } from "@/lib/utils";
import type { Flight } from "@/lib/types";
import { cn } from "@/lib/utils";

interface Props {
  booking: any;
  alternativeFlights: Flight[];
}

export default function RescheduleClient({ booking, alternativeFlights }: Props) {
  const router = useRouter();
  const user = useUserStore((s) => s.user);
  const updateCachedBooking = useUserStore((s) => s.updateCachedBooking);

  const [selectedFlightId, setSelectedFlightId] = useState<string | null>(null);
  const [selectedSeatId, setSelectedSeatId] = useState<string | null>(null);
  const [availableSeats, setAvailableSeats] = useState<any[]>([]);
  const [loadingSeats, setLoadingSeats] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);
  const [feeCharged, setFeeCharged] = useState<number | null>(null);

  async function loadSeats(flightId: string) {
    setSelectedFlightId(flightId);
    setSelectedSeatId(null);
    setLoadingSeats(true);
    try {
      const supabase = createClient();
      const { data } = await supabase
        .from("seats")
        .select("*")
        .eq("flight_id", flightId)
        .eq("class", booking.seat.class)
        .eq("is_available", true)
        .order("seat_number")
        .limit(20);
      setAvailableSeats(data ?? []);
    } finally {
      setLoadingSeats(false);
    }
  }

  async function handleReschedule() {
    if (!selectedFlightId || !selectedSeatId || !user) return;
    setError("");
    setLoading(true);
    try {
      const supabase = createClient();
      const { data } = await supabase.rpc("reschedule_booking", {
        p_booking_id: booking.id,
        p_user_id: user.id,
        p_new_flight_id: selectedFlightId,
        p_new_seat_id: selectedSeatId,
      });
      if (!data?.success) {
        setError(data?.error ?? "Rescheduling failed");
        return;
      }
      setFeeCharged(data.fee_charged ?? 0);
      setSuccess(true);
      updateCachedBooking(booking.id, { status: "rescheduled", flight_id: selectedFlightId });
      setTimeout(() => router.push("/my-bookings"), 2500);
    } finally {
      setLoading(false);
    }
  }

  if (success) {
    return (
      <div className="text-center py-16 animate-fade-in">
        <div className="w-16 h-16 bg-emerald-500/20 rounded-full flex items-center justify-center mx-auto mb-4">
          <CheckCircle className="w-8 h-8 text-emerald-400" />
        </div>
        <h2 className="font-display text-2xl font-bold mb-2">Rescheduled!</h2>
        {feeCharged && feeCharged > 0 ? (
          <p className="text-white/50">Additional fee charged: {formatCurrency(feeCharged)}</p>
        ) : (
          <p className="text-white/50">No additional fee charged</p>
        )}
        <p className="text-white/30 text-sm mt-2">Redirecting to your bookings…</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Current flight */}
      <div className="card p-5 border-white/5">
        <p className="text-xs text-white/40 mb-3">Current Flight</p>
        <FlightRow flight={booking.flight} />
      </div>

      {/* Alternative flights */}
      <div>
        <p className="text-sm text-white/50 mb-3">Choose a new flight on the same route</p>
        {alternativeFlights.length === 0 ? (
          <div className="card p-6 text-center text-white/40">
            No alternative flights available on this route.
          </div>
        ) : (
          <div className="space-y-2">
            {alternativeFlights.map((flight) => (
              <button
                key={flight.id}
                onClick={() => loadSeats(flight.id)}
                className={cn(
                  "w-full card p-5 text-left transition-all",
                  selectedFlightId === flight.id
                    ? "border-brand-500/40 bg-brand-500/5"
                    : "hover:border-white/20 hover:bg-white/5"
                )}
              >
                <div className="flex items-center justify-between">
                  <FlightRow flight={flight} />
                  <div className="text-right">
                    <p className="text-sm font-bold">{formatCurrency(flight.base_price)}</p>
                    <p className="text-xs text-white/30">base price</p>
                  </div>
                </div>
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Seat picker */}
      {selectedFlightId && (
        <div className="card p-5">
          <p className="text-sm text-white/50 mb-3">
            Available seats in <span className="capitalize text-white">{booking.seat.class}</span>
          </p>
          {loadingSeats ? (
            <p className="text-white/30 text-sm">Loading seats…</p>
          ) : availableSeats.length === 0 ? (
            <p className="text-white/30 text-sm">No available seats in this class.</p>
          ) : (
            <div className="flex flex-wrap gap-2">
              {availableSeats.map((seat) => (
                <button
                  key={seat.id}
                  onClick={() => setSelectedSeatId(seat.id)}
                  className={cn(
                    "w-12 h-12 rounded-lg border text-sm font-mono font-bold transition-all",
                    selectedSeatId === seat.id
                      ? "bg-brand-500 border-brand-400 text-white"
                      : "bg-white/5 border-white/10 text-white/60 hover:border-brand-400 hover:text-white"
                  )}
                >
                  {seat.seat_number}
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {error && (
        <div className="flex items-center gap-2 text-red-400 text-sm bg-red-500/10
                        border border-red-500/20 rounded-xl px-4 py-3">
          <AlertTriangle className="w-4 h-4" />
          {error}
        </div>
      )}

      <div className="flex gap-3">
        <button onClick={() => router.back()} className="btn-secondary flex-1">
          Cancel
        </button>
        <button
          disabled={!selectedFlightId || !selectedSeatId || loading}
          onClick={handleReschedule}
          className="btn-primary flex-1 flex items-center justify-center gap-2"
        >
          <RefreshCw className="w-4 h-4" />
          {loading ? "Rescheduling…" : "Confirm Reschedule"}
        </button>
      </div>
    </div>
  );
}

function FlightRow({ flight }: { flight: Flight }) {
  return (
    <div className="flex items-center gap-4">
      <div>
        <p className="font-display text-lg font-bold">
          {new Date(flight.departs_at).toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" })}
        </p>
        <p className="text-xs text-white/50">{flight.origin}</p>
      </div>
      <div className="flex-1 flex items-center gap-1">
        <div className="flex-1 h-px bg-white/10" />
        <Plane className="w-3.5 h-3.5 text-brand-400" />
        <div className="flex-1 h-px bg-white/10" />
      </div>
      <div className="text-right">
        <p className="font-display text-lg font-bold">
          {new Date(flight.arrives_at).toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" })}
        </p>
        <p className="text-xs text-white/50">{flight.destination}</p>
      </div>
      <div className="ml-4">
        <p className="text-xs text-white/30 font-mono">{flight.flight_no}</p>
        <p className="text-xs text-white/20">{formatDateTime(flight.departs_at).split(",")[0]}</p>
      </div>
    </div>
  );
}
