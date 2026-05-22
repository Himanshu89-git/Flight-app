import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";
import { format, differenceInMinutes, parseISO } from "date-fns";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatCurrency(amount: number): string {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(amount);
}

export function formatDateTime(isoString: string): string {
  return format(parseISO(isoString), "dd MMM yyyy, HH:mm");
}

export function formatTime(isoString: string): string {
  return format(parseISO(isoString), "HH:mm");
}

export function formatDate(isoString: string): string {
  return format(parseISO(isoString), "dd MMM yyyy");
}

export function flightDuration(departs: string, arrives: string): string {
  const mins = differenceInMinutes(parseISO(arrives), parseISO(departs));
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return `${h}h ${m}m`;
}

export function generatePnr(): string {
  return Math.random().toString(36).substring(2, 8).toUpperCase();
}

export function canCancel(departsAt: string): boolean {
  const departs = parseISO(departsAt);
  const diffMins = differenceInMinutes(departs, new Date());
  return diffMins > 120;
}

export function seatClassLabel(cls: string): string {
  return { economy: "Economy", business: "Business", first: "First Class" }[cls] ?? cls;
}
