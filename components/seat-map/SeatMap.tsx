"use client";

import { useEffect, useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { useFlightStore } from "@/lib/store/useFlightStore";
import { formatCurrency } from "@/lib/utils";
import type { Flight, Seat, SeatClass } from "@/lib/types";
import { cn } from "@/lib/utils";

interface Props {
  flight: Flight;
  seats: Seat[];
  preferredClass: SeatClass;
}

const CLASS_COLORS = {
  first: "bg-amber-500/80 border-amber-400 text-amber-900",
  business: "bg-blue-500/80 border-blue-400 text-blue-900",
  economy: "bg-brand-500/80 border-brand-400 text-brand-900",
};

const CLASS_BADGE = {
  first: "bg-amber-500/20 text-amber-400 border-amber-500/30",
  business: "bg-blue-500/20 text-blue-400 border-blue-500/30",
  economy: "bg-brand-500/20 text-brand-400 border-brand-500/30",
};

export default function SeatMap({ flight, seats: initialSeats, preferredClass }: Props) {
  const router = useRouter();
  const { selectedSeat, setSelectedSeat, optimisticSeatId, setOptimisticSeatId } = useFlightStore();
  const [seats, setSeats] = useState<Seat[]>(initialSeats);
  const [hoveredSeat, setHoveredSeat] = useState<Seat | null>(null);

  // Subscribe to Realtime changes on seats table
  useEffect(() => {
    const supabase = createClient();
    const channel = supabase
      .channel(`seats:${flight.id}`)
      .on(
        "postgres_changes",
        {
          event: "UPDATE",
          schema: "public",
          table: "seats",
          filter: `flight_id=eq.${flight.id}`,
        },
        (payload) => {
          setSeats((prev) =>
            prev.map((s) => (s.id === payload.new.id ? { ...s, ...payload.new } : s))
          );
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [flight.id]);

  const groupedByClass = {
    first: seats.filter((s) => s.class === "first"),
    business: seats.filter((s) => s.class === "business"),
    economy: seats.filter((s) => s.class === "economy"),
  };

  // Get unique rows for a class
  function getRows(classSeats: Seat[]) {
    const rowMap = new Map<string, Seat[]>();
    classSeats.forEach((seat) => {
      const rowNum = seat.seat_number.replace(/[A-Z]/g, "");
      if (!rowMap.has(rowNum)) rowMap.set(rowNum, []);
      rowMap.get(rowNum)!.push(seat);
    });
    return Array.from(rowMap.entries()).sort((a, b) => Number(a[0]) - Number(b[0]));
  }

  function handleSeatClick(seat: Seat) {
    if (!seat.is_available && seat.id !== selectedSeat?.id) return;
    if (selectedSeat?.id === seat.id) {
      setSelectedSeat(null);
      setOptimisticSeatId(null);
    } else {
      // Optimistic: mark selected before DB write
      setOptimisticSeatId(seat.id);
      setSelectedSeat(seat);
    }
  }

  function getSeatState(seat: Seat): "available" | "occupied" | "selected" | "optimistic" {
    if (seat.id === selectedSeat?.id) return "selected";
    if (seat.id === optimisticSeatId) return "optimistic";
    if (!seat.is_available) return "occupied";
    return "available";
  }

  const totalPrice = selectedSeat
    ? flight.base_price + selectedSeat.extra_fee
    : null;

  return (
    <div className="flex flex-col lg:flex-row gap-6">
      {/* Seat map */}
      <div className="flex-1">
        {/* Legend */}
        <div className="flex flex-wrap gap-3 mb-6">
          {[
            { label: "Available", color: "bg-white/10 border-white/20" },
            { label: "Selected", color: "bg-brand-500 border-brand-400" },
            { label: "Occupied", color: "bg-white/5 border-white/5 opacity-40" },
          ].map(({ label, color }) => (
            <div key={label} className="flex items-center gap-2 text-xs text-white/50">
              <div className={cn("w-5 h-5 rounded border", color)} />
              {label}
            </div>
          ))}
        </div>

        {/* Aircraft */}
        <div className="card overflow-auto max-h-[70vh] p-4 sm:p-6">
          <div className="min-w-[320px]">
            {/* Nose */}
            <div className="flex justify-center mb-4">
              <div className="w-12 h-12 bg-white/5 rounded-t-full border border-white/10
                              flex items-end justify-center pb-2">
                <span className="text-xs text-white/30">✈</span>
              </div>
            </div>

            {(["first", "business", "economy"] as SeatClass[]).map((cls) => {
              const rows = getRows(groupedByClass[cls]);
              if (rows.length === 0) return null;
              return (
                <div key={cls} className="mb-6">
                  <div className={cn(
                    "inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold mb-4",
                    "border",
                    CLASS_BADGE[cls]
                  )}>
                    {cls === "first" ? "First Class" : cls.charAt(0).toUpperCase() + cls.slice(1)}
                    <span className="opacity-60">· ₹{cls === "first" ? "8,000" : cls === "business" ? "3,000" : "0"} extra</span>
                  </div>

                  <div className="space-y-1.5">
                    {rows.map(([rowNum, rowSeats]) => {
                      const sorted = [...rowSeats].sort((a, b) => a.seat_number.localeCompare(b.seat_number));
                      const left = sorted.filter((s) => ["A", "B", "C"].includes(s.seat_number.slice(-1)));
                      const right = sorted.filter((s) => ["D", "E", "F"].includes(s.seat_number.slice(-1)));
                      return (
                        <div key={rowNum} className="flex items-center gap-2">
                          <span className="text-xs text-white/20 w-6 text-right font-mono">{rowNum}</span>
                          <div className="flex gap-1">
                            {left.map((seat) => (
                              <SeatButton
                                key={seat.id}
                                seat={seat}
                                state={getSeatState(seat)}
                                onHover={setHoveredSeat}
                                onClick={handleSeatClick}
                                cls={cls}
                              />
                            ))}
                          </div>
                          <div className="w-6" />
                          <div className="flex gap-1">
                            {right.map((seat) => (
                              <SeatButton
                                key={seat.id}
                                seat={seat}
                                state={getSeatState(seat)}
                                onHover={setHoveredSeat}
                                onClick={handleSeatClick}
                                cls={cls}
                              />
                            ))}
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {cls !== "economy" && (
                    <div className="mt-4 border-t border-white/5 border-dashed" />
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Tooltip */}
        {hoveredSeat && (
          <div className="card p-3 mt-3 text-sm flex items-center justify-between">
            <span className="text-white/60">
              Seat <strong className="text-white">{hoveredSeat.seat_number}</strong>{" "}
              · {hoveredSeat.class}
            </span>
            <span className="text-white/60">
              Extra fee: <strong className="text-white">{formatCurrency(hoveredSeat.extra_fee)}</strong>
            </span>
          </div>
        )}
      </div>

      {/* Sidebar: selection summary */}
      <div className="lg:w-72">
        <div className="card p-5 sticky top-24">
          <h3 className="font-display font-bold text-lg mb-4">Your Selection</h3>

          {selectedSeat ? (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-white/50 text-sm">Seat</span>
                <span className="font-mono font-bold text-brand-400 text-lg">
                  {selectedSeat.seat_number}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-white/50 text-sm">Class</span>
                <span className="capitalize text-sm font-medium">{selectedSeat.class}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-white/50 text-sm">Base fare</span>
                <span className="text-sm">{formatCurrency(flight.base_price)}</span>
              </div>
              {selectedSeat.extra_fee > 0 && (
                <div className="flex items-center justify-between">
                  <span className="text-white/50 text-sm">Seat fee</span>
                  <span className="text-sm">{formatCurrency(selectedSeat.extra_fee)}</span>
                </div>
              )}
              <div className="border-t border-white/10 pt-4 flex items-center justify-between">
                <span className="font-semibold">Total</span>
                <span className="font-display font-bold text-xl text-white">
                  {formatCurrency(totalPrice!)}
                </span>
              </div>
              <button
                className="btn-primary w-full"
                onClick={() => router.push(`/booking/passenger-details?flightId=${flight.id}&seatId=${selectedSeat.id}`)}
              >
                Continue
              </button>
            </div>
          ) : (
            <p className="text-white/30 text-sm">Tap a seat on the map to select it.</p>
          )}
        </div>
      </div>
    </div>
  );
}

function SeatButton({
  seat,
  state,
  onHover,
  onClick,
  cls,
}: {
  seat: Seat;
  state: "available" | "occupied" | "selected" | "optimistic";
  onHover: (s: Seat | null) => void;
  onClick: (s: Seat) => void;
  cls: SeatClass;
}) {
  return (
    <button
      disabled={state === "occupied"}
      onClick={() => onClick(seat)}
      onMouseEnter={() => onHover(seat)}
      onMouseLeave={() => onHover(null)}
      className={cn(
        "w-8 h-8 rounded-md border text-xs font-mono font-bold transition-all duration-150",
        state === "selected" && "bg-brand-500 border-brand-400 text-white scale-110 shadow-lg shadow-brand-500/30",
        state === "optimistic" && "bg-brand-400/60 border-brand-300 text-white animate-pulse-soft",
        state === "occupied" && "bg-white/5 border-white/5 text-white/10 cursor-not-allowed",
        state === "available" && cn(
          "bg-white/10 border-white/20 text-white/60 hover:scale-105",
          cls === "first" && "hover:bg-amber-500/30 hover:border-amber-400",
          cls === "business" && "hover:bg-blue-500/30 hover:border-blue-400",
          cls === "economy" && "hover:bg-brand-500/30 hover:border-brand-400",
        )
      )}
    >
      {seat.seat_number.slice(-1)}
    </button>
  );
}
