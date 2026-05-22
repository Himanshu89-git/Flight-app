"use client";

import { WifiOff, Plane } from "lucide-react";
import Link from "next/link";

export default function OfflinePage() {
  return (
    <div className="min-h-screen bg-surface-950 flex items-center justify-center px-4">
      <div className="text-center max-w-md">
        <div className="w-20 h-20 bg-white/5 rounded-full flex items-center justify-center mx-auto mb-6">
          <WifiOff className="w-10 h-10 text-white/20" />
        </div>
        <h1 className="font-display text-3xl font-bold mb-3">You&apos;re offline</h1>
        <p className="text-white/50 mb-8">
          SkyPath needs an internet connection to search and book flights.
          Your previously viewed bookings are still accessible.
        </p>
        <div className="flex flex-col gap-3">
          <Link href="/my-bookings" className="btn-primary flex items-center justify-center gap-2">
            <Plane className="w-4 h-4" />
            View Cached Bookings
          </Link>
          <button
            onClick={() => window.location.reload()}
            className="btn-secondary"
          >
            Try Again
          </button>
        </div>
      </div>
    </div>
  );
}
