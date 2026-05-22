"use client";

import { CheckCircle, Plane, Calendar, MapPin, Hash, Download } from "lucide-react";
import Link from "next/link";
import { useFlightStore } from "@/lib/store/useFlightStore";
import { formatDateTime, formatCurrency, flightDuration } from "@/lib/utils";
import type { Booking } from "@/lib/types";
import { useEffect } from "react";

export default function ConfirmationClient({ booking }: { booking: Booking & { flight: any; seat: any; passengers: any[] } }) {
  const resetBooking = useFlightStore((s) => s.resetBooking);

  // Reset store after viewing confirmation
  useEffect(() => {
    return () => {
      resetBooking();
    };
  }, []);

  const { flight, seat, passengers } = booking;

  return (
    <div className="animate-fade-in">
      {/* Success hero */}
      <div className="text-center mb-10">
        <div className="w-20 h-20 bg-emerald-500/20 rounded-full flex items-center justify-center mx-auto mb-4
                        border-2 border-emerald-500/30">
          <CheckCircle className="w-10 h-10 text-emerald-400" />
        </div>
        <h1 className="font-display text-3xl font-bold mb-2">Booking Confirmed!</h1>
        <p className="text-white/50">Your ticket has been booked successfully</p>
      </div>

      {/* PNR card */}
      <div className="card p-6 mb-6 text-center bg-gradient-to-br from-brand-500/10 to-transparent border-brand-500/20">
        <p className="text-sm text-white/50 mb-2 flex items-center justify-center gap-1.5">
          <Hash className="w-3.5 h-3.5" /> PNR Code
        </p>
        <p className="font-mono text-4xl font-bold tracking-[0.2em] text-brand-400">
          {booking.pnr_code}
        </p>
        <p className="text-xs text-white/30 mt-2">Save this code to manage your booking</p>
      </div>

      {/* Flight details */}
      <div className="card p-6 mb-4 space-y-4">
        <h2 className="font-display font-bold text-lg">Flight Details</h2>

        <div className="flex items-center gap-4">
          <div className="text-center">
            <p className="font-display text-2xl font-bold">
              {new Date(flight.departs_at).toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" })}
            </p>
            <p className="text-sm text-white/50 font-medium">{flight.origin}</p>
          </div>
          <div className="flex-1 flex flex-col items-center gap-1">
            <p className="text-xs text-white/30">{flightDuration(flight.departs_at, flight.arrives_at)}</p>
            <div className="flex items-center w-full gap-1">
              <div className="flex-1 h-px bg-white/10" />
              <Plane className="w-3.5 h-3.5 text-brand-400" />
              <div className="flex-1 h-px bg-white/10" />
            </div>
            <p className="text-xs text-white/30">{flight.flight_no}</p>
          </div>
          <div className="text-center">
            <p className="font-display text-2xl font-bold">
              {new Date(flight.arrives_at).toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" })}
            </p>
            <p className="text-sm text-white/50 font-medium">{flight.destination}</p>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3 pt-2 border-t border-white/10">
          <div>
            <p className="text-xs text-white/40">Departure</p>
            <p className="text-sm font-medium">{formatDateTime(flight.departs_at)}</p>
          </div>
          <div>
            <p className="text-xs text-white/40">Seat</p>
            <p className="text-sm font-mono font-bold text-brand-400">{seat.seat_number} ({seat.class})</p>
          </div>
          <div>
            <p className="text-xs text-white/40">Aircraft</p>
            <p className="text-sm font-medium">{flight.aircraft_type}</p>
          </div>
          <div>
            <p className="text-xs text-white/40">Total Paid</p>
            <p className="text-sm font-bold">{formatCurrency(booking.total_price)}</p>
          </div>
        </div>
      </div>

      {/* Passenger */}
      {passengers?.[0] && (
        <div className="card p-6 mb-6 space-y-3">
          <h2 className="font-display font-bold text-lg">Passenger</h2>
          <div className="grid grid-cols-2 gap-3 text-sm">
            <div>
              <p className="text-xs text-white/40">Full Name</p>
              <p className="font-medium">{passengers[0].full_name}</p>
            </div>
            <div>
              <p className="text-xs text-white/40">Nationality</p>
              <p className="font-medium">{passengers[0].nationality}</p>
            </div>
          </div>
        </div>
      )}

      {/* Actions */}
      <div className="flex gap-3">
        <Link href="/my-bookings" className="btn-secondary flex-1 text-center">
          My Bookings
        </Link>
        <Link href="/search" className="btn-primary flex-1 text-center">
          Book Another
        </Link>
      </div>
    </div>
  );
}
