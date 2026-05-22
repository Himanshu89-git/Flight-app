import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import type { Session, User } from "@supabase/supabase-js";
import type { Booking } from "@/lib/types";

interface UserStore {
  session: Session | null;
  user: User | null;
  cachedBookings: Booking[];

  setSession: (session: Session | null) => void;
  setUser: (user: User | null) => void;
  setCachedBookings: (bookings: Booking[]) => void;
  addCachedBooking: (booking: Booking) => void;
  updateCachedBooking: (id: string, updates: Partial<Booking>) => void;
  clearUser: () => void;
}

export const useUserStore = create<UserStore>()(
  persist(
    (set) => ({
      session: null,
      user: null,
      cachedBookings: [],

      setSession: (session) => set({ session }),
      setUser: (user) => set({ user }),
      setCachedBookings: (cachedBookings) => set({ cachedBookings }),
      addCachedBooking: (booking) =>
        set((s) => ({ cachedBookings: [booking, ...s.cachedBookings] })),
      updateCachedBooking: (id, updates) =>
        set((s) => ({
          cachedBookings: s.cachedBookings.map((b) =>
            b.id === id ? { ...b, ...updates } : b
          ),
        })),
      clearUser: () =>
        set({ session: null, user: null, cachedBookings: [] }),
    }),
    {
      name: "user-store",
      storage: createJSONStorage(() => localStorage),
      // Persist only the session token, not full user object or bookings (too large)
      partialize: (state) => ({
        session: state.session
          ? { access_token: state.session.access_token, refresh_token: state.session.refresh_token }
          : null,
        cachedBookings: state.cachedBookings, // for offline reading
      }),
    }
  )
);
