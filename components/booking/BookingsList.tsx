"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Plane, Calendar, MapPin, RefreshCw, X } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { useUserStore } from "@/lib/store/useUserStore";
import { formatDateTime, formatCurrency, canCancel, flightDuration } from "@/lib/utils";
import type { Booking } from "@/lib/types";
import { cn } from "@/lib/utils";
import Link from "next/link";
import ConfirmDialog from "@/components/ui/ConfirmDialog";

type BookingWithRelations = Booking & { flight: any; seat: any; passengers: any[] };

export default function BookingsList({ bookings: initialBookings }: { bookings: BookingWithRelations[] }) {
  const router = useRouter();
  const updateCachedBooking = useUserStore((s) => s.updateCachedBooking);
  const user = useUserStore((s) => s.user);
  const [bookings, setBookings] = useState(initialBookings);
  const [cancelTarget, setCancelTarget] = useState<string | null>(null);
  const [cancelLoading, setCancelLoading] = useState(false);
  const [toastMsg, setToastMsg] = useState<{ msg: string; type: "error" | "success" } | null>(null);

  function showToast(msg: string, type: "error" | "success") {
    setToastMsg({ msg, type });
    setTimeout(() => setToastMsg(null), 4000);
  }

  async function handleConfirmCancel() {
    if (!cancelTarget || !user) return;
    setCancelLoading(true);
    try {
      const supabase = createClient();
      const { data } = await supabase.rpc("cancel_booking", {
        p_booking_id: cancelTarget,
        p_user_id: user.id,
      });
      if (!data?.success) {
        showToast(data?.error ?? "Cancellation failed", "error");
        return;
      }
      setBookings((prev) =>
        prev.map((b) => (b.id === cancelTarget ? { ...b, status: "cancelled" as const } : b))
      );
      updateCachedBooking(cancelTarget, { status: "cancelled" });
      showToast("Booking cancelled successfully", "success");
    } finally {
      setCancelLoading(false);
      setCancelTarget(null);
    }
  }

  const targetBooking = cancelTarget ? bookings.find((b) => b.id === cancelTarget) : null;
  const canCancelTarget = targetBooking?.flight
    ? canCancel(targetBooking.flight.departs_at)
    : false;

  return (
    <div className="space-y-4">
      {/* Toast */}
      {toastMsg && (
        <div
          className={cn(
            "flex items-center gap-2 text-sm rounded-xl px-4 py-3 border",
            toastMsg.type === "error"
              ? "text-red-400 bg-red-500/10 border-red-500/20"
              : "text-emerald-400 bg-emerald-500/10 border-emerald-500/20"
          )}
        >
          {toastMsg.msg}
        </div>
      )}

      {bookings.map((booking, i) => (
        <div
          key={booking.id}
          className="card p-5 sm:p-6 animate-slide-up"
          style={{ animationDelay: `${i * 60}ms`, animationFillMode: "backwards" }}
        >
          {/* Header row */}
          <div className="flex items-start justify-between gap-3 mb-4 flex-wrap">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="font-mono text-xs font-bold text-brand-400 bg-brand-500/10
                               border border-brand-500/20 px-2 py-0.5 rounded">
                #{booking.pnr_code}
              </span>
              <StatusBadge status={booking.status} />
            </div>
            <span className="text-sm font-bold text-white">{formatCurrency(booking.total_price)}</span>
          </div>

          {/* Flight route */}
          {booking.flight && (
            <div className="flex items-center gap-4 mb-4">
              <div>
                <p className="font-display text-xl font-bold">
                  {new Date(booking.flight.departs_at).toLocaleTimeString("en-IN", {
                    hour: "2-digit",
                    minute: "2-digit",
                  })}
                </p>
                <p className="text-sm text-white/50">{booking.flight.origin}</p>
              </div>

              <div className="flex-1 flex flex-col items-center">
                <p className="text-xs text-white/30">
                  {flightDuration(booking.flight.departs_at, booking.flight.arrives_at)}
                </p>
                <div className="flex items-center w-full gap-1 my-1">
                  <div className="flex-1 h-px bg-white/10" />
                  <Plane className="w-3.5 h-3.5 text-brand-400" />
                  <div className="flex-1 h-px bg-white/10" />
                </div>
                <p className="text-xs text-white/30">{booking.flight.flight_no}</p>
              </div>

              <div className="text-right">
                <p className="font-display text-xl font-bold">
                  {new Date(booking.flight.arrives_at).toLocaleTimeString("en-IN", {
                    hour: "2-digit",
                    minute: "2-digit",
                  })}
                </p>
                <p className="text-sm text-white/50">{booking.flight.destination}</p>
              </div>
            </div>
          )}

          {/* Meta */}
          <div className="flex flex-wrap gap-4 text-xs text-white/40 mb-5">
            {booking.flight && (
              <span className="flex items-center gap-1">
                <Calendar className="w-3 h-3" />
                {formatDateTime(booking.flight.departs_at)}
              </span>
            )}
            {booking.seat && (
              <span className="flex items-center gap-1">
                <MapPin className="w-3 h-3" />
                Seat {booking.seat.seat_number}{" "}
                <span className="capitalize">({booking.seat.class})</span>
              </span>
            )}
          </div>

          {/* Actions — only for active bookings */}
          {booking.status === "confirmed" && (
            <div className="flex gap-2 flex-wrap">
              <Link
                href={`/reschedule?bookingId=${booking.id}`}
                className="btn-secondary text-sm flex items-center gap-1.5 py-2 px-4"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                Reschedule
              </Link>

              <button
                onClick={() => setCancelTarget(booking.id)}
                className="btn-danger text-sm flex items-center gap-1.5 py-2 px-4"
              >
                <X className="w-3.5 h-3.5" />
                Cancel
              </button>
            </div>
          )}
        </div>
      ))}

      {/* Confirmation dialog */}
      <ConfirmDialog
        open={!!cancelTarget}
        title="Cancel this booking?"
        description={
          canCancelTarget
            ? "This action cannot be undone. Your seat will be released."
            : "Cancellation is not allowed within 2 hours of departure."
        }
        confirmLabel={canCancelTarget ? "Yes, cancel booking" : "Understood"}
        cancelLabel="Keep booking"
        danger={canCancelTarget}
        loading={cancelLoading}
        onConfirm={canCancelTarget ? handleConfirmCancel : () => setCancelTarget(null)}
        onCancel={() => setCancelTarget(null)}
      />
    </div>
  );
}

function StatusBadge({ status }: { status: string }) {
  if (status === "confirmed")
    return <span className="badge-confirmed">● Confirmed</span>;
  if (status === "rescheduled")
    return <span className="badge-rescheduled">↻ Rescheduled</span>;
  return <span className="badge-cancelled">✕ Cancelled</span>;
}
