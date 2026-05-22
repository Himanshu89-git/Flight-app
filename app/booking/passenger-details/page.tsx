"use client";

import { useState, FormEvent } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { User, FileText, Globe, Calendar, AlertCircle } from "lucide-react";
import Navbar from "@/components/layout/Navbar";
import BookingSteps from "@/components/booking/BookingSteps";
import { useFlightStore } from "@/lib/store/useFlightStore";
import { useUserStore } from "@/lib/store/useUserStore";
import { createClient } from "@/lib/supabase/client";
import { formatCurrency, generatePnr } from "@/lib/utils";

export default function PassengerDetailsPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const flightId = searchParams.get("flightId")!;
  const seatId = searchParams.get("seatId")!;

  const {
    selectedFlight,
    selectedSeat,
    searchQuery,
    passengerFormData,
    setPassengerFormData,
    setCurrentStep,
    setConfirmation,
    setOptimisticSeatId,
  } = useFlightStore();
  const user = useUserStore((s) => s.user);
  const addCachedBooking = useUserStore((s) => s.addCachedBooking);

  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!selectedFlight || !selectedSeat || !user) return;

    setError("");
    setLoading(true);

    try {
      const supabase = createClient();
      const totalPrice = selectedFlight.base_price + selectedSeat.extra_fee;
      const pnrCode = generatePnr();

      // Call the atomic seat reservation RPC
      const { data, error: rpcError } = await supabase.rpc("reserve_seat", {
        p_flight_id: flightId,
        p_seat_id: seatId,
        p_user_id: user.id,
        p_total_price: totalPrice,
        p_pnr_code: pnrCode,
      });

      if (rpcError || !data?.success) {
        setError(data?.error ?? rpcError?.message ?? "Booking failed. The seat may already be taken.");
        setOptimisticSeatId(null);
        return;
      }

      const bookingId: string = data.booking_id;

      // Insert passenger details
      await supabase.from("passengers").insert({
        booking_id: bookingId,
        full_name: passengerFormData.full_name,
        passport_no: passengerFormData.passport_no,
        nationality: passengerFormData.nationality,
        dob: passengerFormData.dob,
      });

      // Cache booking locally
      addCachedBooking({
        id: bookingId,
        user_id: user.id,
        flight_id: flightId,
        seat_id: seatId,
        status: "confirmed",
        booked_at: new Date().toISOString(),
        total_price: totalPrice,
        pnr_code: pnrCode,
        created_at: new Date().toISOString(),
        flight: selectedFlight,
        seat: selectedSeat,
      });

      setConfirmation(pnrCode, bookingId);
      setCurrentStep("confirmation");
      router.push(`/booking/confirmation?bookingId=${bookingId}`);
    } catch (err) {
      setError("An unexpected error occurred. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  if (!selectedFlight || !selectedSeat) {
    router.push("/search");
    return null;
  }

  const totalPrice = selectedFlight.base_price + selectedSeat.extra_fee;

  return (
    <div className="min-h-screen bg-surface-950">
      <Navbar />
      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-8">
        <BookingSteps currentStep="passengers" />

        <h1 className="font-display text-2xl font-bold mb-2">Passenger Details</h1>
        <p className="text-white/50 text-sm mb-8">Enter details for the primary passenger</p>

        <div className="grid gap-6 lg:grid-cols-[1fr,280px]">
          {/* Form */}
          <form onSubmit={handleSubmit} className="card p-6 space-y-5">
            <div>
              <label className="label">Full Name (as on passport)</label>
              <div className="relative">
                <User className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-white/30" />
                <input
                  type="text"
                  required
                  value={passengerFormData.full_name}
                  onChange={(e) => setPassengerFormData({ full_name: e.target.value })}
                  placeholder="John Michael Doe"
                  className="input pl-10"
                />
              </div>
            </div>

            <div>
              <label className="label">Passport Number</label>
              <div className="relative">
                <FileText className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-white/30" />
                <input
                  type="text"
                  required
                  value={passengerFormData.passport_no}
                  onChange={(e) => setPassengerFormData({ passport_no: e.target.value.toUpperCase() })}
                  placeholder="A1234567"
                  className="input pl-10 font-mono tracking-widest"
                />
              </div>
              <p className="text-xs text-white/30 mt-1.5">Not stored in browser storage for your privacy</p>
            </div>

            <div>
              <label className="label">Nationality</label>
              <div className="relative">
                <Globe className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-white/30" />
                <input
                  type="text"
                  required
                  value={passengerFormData.nationality}
                  onChange={(e) => setPassengerFormData({ nationality: e.target.value })}
                  placeholder="Indian"
                  className="input pl-10"
                />
              </div>
            </div>

            <div>
              <label className="label">Date of Birth</label>
              <div className="relative">
                <Calendar className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-white/30" />
                <input
                  type="date"
                  required
                  value={passengerFormData.dob}
                  onChange={(e) => setPassengerFormData({ dob: e.target.value })}
                  max={new Date().toISOString().split("T")[0]}
                  className="input pl-10"
                />
              </div>
            </div>

            {error && (
              <div className="flex items-center gap-2 text-red-400 text-sm bg-red-500/10
                              border border-red-500/20 rounded-xl px-4 py-3">
                <AlertCircle className="w-4 h-4 flex-shrink-0" />
                {error}
              </div>
            )}

            <button type="submit" disabled={loading} className="btn-primary w-full py-4">
              {loading ? "Confirming booking…" : "Confirm & Pay"}
            </button>
          </form>

          {/* Summary sidebar */}
          <div className="card p-5 h-fit sticky top-24 space-y-4">
            <h3 className="font-display font-bold">Booking Summary</h3>
            <div className="space-y-3 text-sm">
              <div className="flex justify-between">
                <span className="text-white/50">Flight</span>
                <span className="font-mono font-semibold">{selectedFlight.flight_no}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-white/50">Route</span>
                <span>{selectedFlight.origin} → {selectedFlight.destination}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-white/50">Seat</span>
                <span className="font-mono font-bold text-brand-400">{selectedSeat.seat_number}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-white/50">Class</span>
                <span className="capitalize">{selectedSeat.class}</span>
              </div>
            </div>
            <div className="border-t border-white/10 pt-4 flex justify-between items-center">
              <span className="font-semibold">Total</span>
              <span className="font-display font-bold text-xl">{formatCurrency(totalPrice)}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
