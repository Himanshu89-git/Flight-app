import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import type {
  SearchQuery,
  Flight,
  Seat,
  PassengerFormData,
  BookingStep,
  SeatClass,
} from "@/lib/types";

interface FlightStore {
  // Search
  searchQuery: SearchQuery;
  setSearchQuery: (q: Partial<SearchQuery>) => void;

  // Results
  selectedFlight: Flight | null;
  setSelectedFlight: (f: Flight | null) => void;

  // Seat
  selectedSeat: Seat | null;
  setSelectedSeat: (s: Seat | null) => void;
  optimisticSeatId: string | null; // Optimistic UI before Supabase confirms
  setOptimisticSeatId: (id: string | null) => void;

  // Booking step
  currentStep: BookingStep;
  setCurrentStep: (step: BookingStep) => void;

  // Passenger form data (passport excluded from persistence)
  passengerFormData: PassengerFormData;
  setPassengerFormData: (d: Partial<PassengerFormData>) => void;

  // PNR for confirmation
  confirmedPnr: string | null;
  confirmedBookingId: string | null;
  setConfirmation: (pnr: string, bookingId: string) => void;

  // Reset
  resetBooking: () => void;
}

const defaultSearch: SearchQuery = {
  origin: "",
  destination: "",
  date: "",
  passengers: 1,
  class: "economy",
};

const defaultPassenger: PassengerFormData = {
  full_name: "",
  passport_no: "",
  nationality: "",
  dob: "",
};

export const useFlightStore = create<FlightStore>()(
  persist(
    (set) => ({
      searchQuery: defaultSearch,
      setSearchQuery: (q) =>
        set((s) => ({ searchQuery: { ...s.searchQuery, ...q } })),

      selectedFlight: null,
      setSelectedFlight: (f) => set({ selectedFlight: f }),

      selectedSeat: null,
      setSelectedSeat: (s) => set({ selectedSeat: s }),

      optimisticSeatId: null,
      setOptimisticSeatId: (id) => set({ optimisticSeatId: id }),

      currentStep: "search",
      setCurrentStep: (step) => set({ currentStep: step }),

      passengerFormData: defaultPassenger,
      setPassengerFormData: (d) =>
        set((s) => ({ passengerFormData: { ...s.passengerFormData, ...d } })),

      confirmedPnr: null,
      confirmedBookingId: null,
      setConfirmation: (pnr, bookingId) =>
        set({ confirmedPnr: pnr, confirmedBookingId: bookingId }),

      resetBooking: () =>
        set({
          selectedFlight: null,
          selectedSeat: null,
          optimisticSeatId: null,
          currentStep: "search",
          passengerFormData: defaultPassenger,
          confirmedPnr: null,
          confirmedBookingId: null,
        }),
    }),
    {
      name: "flight-store",
      storage: createJSONStorage(() => localStorage),
      // IMPORTANT: Exclude passport numbers and sensitive fields
      partialize: (state) => ({
        searchQuery: state.searchQuery,
        selectedFlight: state.selectedFlight,
        selectedSeat: state.selectedSeat,
        currentStep: state.currentStep,
        // Persist passenger name, nationality, dob but NOT passport
        passengerFormData: {
          full_name: state.passengerFormData.full_name,
          nationality: state.passengerFormData.nationality,
          dob: state.passengerFormData.dob,
          passport_no: "", // explicitly excluded
        },
      }),
    }
  )
);
