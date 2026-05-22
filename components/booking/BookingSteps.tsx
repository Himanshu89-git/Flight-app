"use client";

import { cn } from "@/lib/utils";
import type { BookingStep } from "@/lib/types";

const STEPS: { key: BookingStep; label: string }[] = [
  { key: "search", label: "Search" },
  { key: "results", label: "Flights" },
  { key: "seat", label: "Seat" },
  { key: "passengers", label: "Details" },
  { key: "confirmation", label: "Confirm" },
];

export default function BookingSteps({ currentStep }: { currentStep: BookingStep }) {
  const currentIdx = STEPS.findIndex((s) => s.key === currentStep);

  return (
    <div className="flex items-center gap-2 mb-8">
      {STEPS.slice(1).map((step, idx) => {
        const stepIdx = idx + 1;
        const isDone = stepIdx < currentIdx;
        const isCurrent = step.key === currentStep;
        return (
          <div key={step.key} className="flex items-center gap-2">
            {idx > 0 && <div className={cn("h-px w-8 sm:w-16 transition-all", isDone ? "bg-brand-500" : "bg-white/10")} />}
            <div className="flex items-center gap-1.5">
              <div className={cn(
                "w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold transition-all",
                isCurrent && "bg-brand-500 text-white",
                isDone && "bg-brand-500/30 text-brand-400",
                !isCurrent && !isDone && "bg-white/10 text-white/30"
              )}>
                {isDone ? "✓" : stepIdx}
              </div>
              <span className={cn(
                "text-xs font-medium hidden sm:block",
                isCurrent ? "text-white" : isDone ? "text-white/50" : "text-white/30"
              )}>
                {step.label}
              </span>
            </div>
          </div>
        );
      })}
    </div>
  );
}
