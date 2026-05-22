"use client";

import { SlidersHorizontal } from "lucide-react";

export default function ResultsFilters() {
  return (
    <div className="flex items-center gap-2 mb-4 text-sm text-white/50">
      <SlidersHorizontal className="w-4 h-4" />
      <span>Sorted by departure time</span>
    </div>
  );
}
