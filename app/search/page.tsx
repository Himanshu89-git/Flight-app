"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Plane, ArrowLeftRight, Calendar, Users, Search } from "lucide-react";
import Navbar from "@/components/layout/Navbar";
import { useFlightStore } from "@/lib/store/useFlightStore";
import { AIRPORTS } from "@/lib/types";
import { cn } from "@/lib/utils";
import type { SeatClass } from "@/lib/types";

const AIRPORT_CODES = Object.keys(AIRPORTS);

export default function SearchPage() {
  const router = useRouter();
  const { searchQuery, setSearchQuery, resetBooking } = useFlightStore();

  const [origin, setOrigin] = useState(searchQuery.origin || "");
  const [destination, setDestination] = useState(searchQuery.destination || "");
  const [date, setDate] = useState(searchQuery.date || "");
  const [passengers, setPassengers] = useState(searchQuery.passengers || 1);
  const [seatClass, setSeatClass] = useState<SeatClass>(searchQuery.class || "economy");

  function swapAirports() {
    setOrigin(destination);
    setDestination(origin);
  }

  function handleSearch() {
    if (!origin || !destination || !date) return;
    resetBooking();
    setSearchQuery({ origin, destination, date, passengers, class: seatClass });
    router.push(`/results?origin=${origin}&dest=${destination}&date=${date}&pax=${passengers}&class=${seatClass}`);
  }

  const today = new Date().toISOString().split("T")[0];

  return (
    <div className="min-h-screen bg-surface-950">
      <Navbar />

      {/* Hero */}
      <div className="relative overflow-hidden">
        <div className="absolute inset-0 pointer-events-none">
          <div className="absolute top-0 left-1/4 w-[500px] h-[500px] bg-brand-500/8 blur-[150px] rounded-full" />
          <div className="absolute bottom-0 right-1/4 w-[400px] h-[300px] bg-sky-500/8 blur-[120px] rounded-full" />
        </div>

        <div className="max-w-5xl mx-auto px-4 sm:px-6 pt-16 pb-12">
          <div className="text-center mb-12 animate-fade-in">
            <h1 className="font-display text-4xl sm:text-5xl font-bold mb-4">
              Where are you
              <span className="text-brand-400"> flying</span> today?
            </h1>
            <p className="text-white/50 text-lg">Search hundreds of flights, pick your seat, travel your way.</p>
          </div>

          {/* Search card */}
          <div className="card p-6 sm:p-8 animate-slide-up">
            {/* Class selector */}
            <div className="flex gap-2 mb-6">
              {(["economy", "business", "first"] as SeatClass[]).map((cls) => (
                <button
                  key={cls}
                  onClick={() => setSeatClass(cls)}
                  className={cn(
                    "px-4 py-2 rounded-lg text-sm font-medium transition-all capitalize",
                    seatClass === cls
                      ? "bg-brand-500 text-white"
                      : "bg-white/5 text-white/50 hover:bg-white/10 hover:text-white"
                  )}
                >
                  {cls === "first" ? "First Class" : cls.charAt(0).toUpperCase() + cls.slice(1)}
                </button>
              ))}
            </div>

            {/* Origin / Destination */}
            <div className="flex flex-col sm:flex-row gap-3 mb-4">
              <div className="flex-1">
                <label className="label">From</label>
                <div className="relative">
                  <Plane className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-white/30" />
                  <select
                    value={origin}
                    onChange={(e) => setOrigin(e.target.value)}
                    className="input pl-10 appearance-none cursor-pointer"
                  >
                    <option value="">Select origin</option>
                    {AIRPORT_CODES.filter((c) => c !== destination).map((code) => (
                      <option key={code} value={code}>
                        {code} — {AIRPORTS[code]}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Swap button */}
              <div className="flex items-end pb-[2px] justify-center sm:justify-start">
                <button
                  onClick={swapAirports}
                  className="w-10 h-10 rounded-xl bg-white/5 hover:bg-brand-500/20 border border-white/10
                             hover:border-brand-500/40 flex items-center justify-center transition-all
                             hover:rotate-180 duration-300"
                >
                  <ArrowLeftRight className="w-4 h-4 text-white/60" />
                </button>
              </div>

              <div className="flex-1">
                <label className="label">To</label>
                <div className="relative">
                  <Plane className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-white/30 rotate-90" />
                  <select
                    value={destination}
                    onChange={(e) => setDestination(e.target.value)}
                    className="input pl-10 appearance-none cursor-pointer"
                  >
                    <option value="">Select destination</option>
                    {AIRPORT_CODES.filter((c) => c !== origin).map((code) => (
                      <option key={code} value={code}>
                        {code} — {AIRPORTS[code]}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>

            {/* Date and Passengers */}
            <div className="flex flex-col sm:flex-row gap-3 mb-6">
              <div className="flex-1">
                <label className="label">Departure Date</label>
                <div className="relative">
                  <Calendar className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-white/30" />
                  <input
                    type="date"
                    value={date}
                    min={today}
                    onChange={(e) => setDate(e.target.value)}
                    className="input pl-10"
                  />
                </div>
              </div>
              <div className="sm:w-48">
                <label className="label">Passengers</label>
                <div className="relative">
                  <Users className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-white/30" />
                  <select
                    value={passengers}
                    onChange={(e) => setPassengers(Number(e.target.value))}
                    className="input pl-10 appearance-none cursor-pointer"
                  >
                    {[1, 2, 3, 4, 5, 6].map((n) => (
                      <option key={n} value={n}>
                        {n} Passenger{n > 1 ? "s" : ""}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>

            <button
              onClick={handleSearch}
              disabled={!origin || !destination || !date}
              className="btn-primary w-full flex items-center justify-center gap-2 py-4 text-base"
            >
              <Search className="w-5 h-5" />
              Search Flights
            </button>
          </div>

          {/* Route pills */}
          <div className="mt-8 text-center">
            <p className="text-white/40 text-sm mb-3">Popular routes</p>
            <div className="flex flex-wrap justify-center gap-2">
              {[
                { o: "DEL", d: "BOM" },
                { o: "BOM", d: "DEL" },
                { o: "BLR", d: "HYD" },
                { o: "MAA", d: "CCU" },
              ].map(({ o, d }) => (
                <button
                  key={`${o}-${d}`}
                  onClick={() => { setOrigin(o); setDestination(d); }}
                  className="px-3 py-1.5 rounded-full text-xs font-medium bg-white/5 text-white/50
                             hover:bg-brand-500/20 hover:text-brand-400 border border-white/10
                             hover:border-brand-500/30 transition-all"
                >
                  {o} → {d}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
