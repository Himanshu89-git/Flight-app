# ✈️ SkyPath — Flight Management PWA

A fully-featured, production-grade Flight Management web app built with **Next.js 14 App Router**, **Supabase**, **Zustand**, and **Tailwind CSS**. Configurable as an installable PWA.

---

## 🚀 Live Demo

> Deploy to Vercel and update this link.

---

## 🧪 Test Account

```
Email:    test@flightapp.com
Password: TestFlight123!
```

Create this user via the Supabase Dashboard → Auth → Users → Add user, or run the seed and create via Supabase Auth API.

---

## 📦 Tech Stack

| Layer            | Choice                                 |
|------------------|----------------------------------------|
| Framework        | Next.js 14 (App Router)                |
| Database & Auth  | Supabase (PostgreSQL + Auth + Realtime)|
| State Management | Zustand with persist middleware        |
| Styling          | Tailwind CSS                           |
| PWA              | next-pwa                               |
| Language         | TypeScript (strict, no `any`)          |
| Deployment       | Vercel                                 |

---

## 🛠 Local Setup

### 1. Clone & install

```bash
git clone <your-repo-url>
cd flight-management-pwa
npm install
```

### 2. Create a Supabase project

1. Go to [supabase.com](https://supabase.com) → New Project
2. Note your **Project URL** and **anon key** (Settings → API)
3. Also copy the **service role key** (keep secret)

### 3. Configure environment

```bash
cp .env.example .env.local
```

Fill in `.env.local`:

```env
NEXT_PUBLIC_SUPABASE_URL=https://xxxx.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJ...
SUPABASE_SERVICE_ROLE_KEY=eyJ...
NEXT_PUBLIC_APP_URL=http://localhost:3000
```

### 4. Run migrations

In the Supabase dashboard → SQL Editor, run in order:

```
supabase/migrations/001_initial_schema.sql
supabase/migrations/002_grants_and_indexes.sql
```

Or use the Supabase CLI:

```bash
npx supabase db push
```

### 5. Seed the database

In the Supabase SQL Editor, run:

```
supabase/seed.sql
```

This creates **8 flights across 4 routes** with a full 30-row × 6-column seat map per flight (first / business / economy zones), and pre-books a few seats to simulate a live environment.

### 6. Enable Realtime

In Supabase Dashboard → Database → Replication → enable the `seats` table for realtime (already done in migration via `alter publication supabase_realtime add table public.seats`).

### 7. Start dev server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000)

---

## 🗄 Database Schema

```
flights       id, flight_no, origin, destination, departs_at, arrives_at,
              aircraft_type, status, base_price

seats         id, flight_id, seat_number, class (economy/business/first),
              is_available, extra_fee

bookings      id, user_id, flight_id, seat_id, status, booked_at,
              total_price, pnr_code

passengers    id, booking_id, full_name, passport_no, nationality, dob

reschedules   id, booking_id, old_flight_id, new_flight_id,
              requested_at, fee_charged
```

### Row Level Security

All tables have RLS enabled. Policies ensure:
- Flights & seats: readable by any authenticated user
- Bookings, passengers, reschedules: only the owning user can read/write

### DB-level constraints

- **2-hour cancellation block**: A trigger on `bookings` rejects any update to `status = 'cancelled'` if departure is within 2 hours.
- **Double-booking prevention**: `reserve_seat` RPC uses `SELECT ... FOR UPDATE` to lock the seat row before inserting the booking, preventing race conditions.

---

## 🧠 Zustand Store Design

### `useFlightStore`

Manages the active booking journey:

| Field                | Persisted? | Notes                                        |
|----------------------|------------|----------------------------------------------|
| `searchQuery`        | ✅ Yes     | Restored when user reopens tab               |
| `selectedFlight`     | ✅ Yes     | Allows resuming mid-booking                  |
| `selectedSeat`       | ✅ Yes     | Allows resuming seat selection               |
| `currentStep`        | ✅ Yes     | Progress through search→seat→details→confirm |
| `passengerFormData`  | ⚠️ Partial | name/nationality/dob persisted; **passport excluded** |
| `confirmedPnr`       | ❌ No      | Session-only                                 |
| `optimisticSeatId`   | ❌ No      | Ephemeral UI state for optimistic updates    |

**`partialize`** is used to strip `passport_no` from the persisted payload — it is never written to `localStorage`.

**Optimistic seat selection**: When a user taps a seat, `optimisticSeatId` is set immediately (showing a highlighted state), before the Supabase write confirms. If the RPC fails, the state is rolled back and an error is shown.

### `useUserStore`

Manages auth session and offline-readable booking cache:

| Field            | Persisted?    | Notes                          |
|------------------|---------------|--------------------------------|
| `session`        | ✅ Token only | access_token + refresh_token   |
| `user`           | ❌ No         | Re-fetched from session        |
| `cachedBookings` | ✅ Yes        | Enables offline reading in PWA |

**`resetBooking`** is called on cancellation and logout to clear all booking state from both stores.

---

## ✅ Task Completion

| Task | Status | Notes |
|------|--------|-------|
| Task 01 — Flight Search & Booking | ✅ Complete | Server Components, RPC seat-lock |
| Task 02 — Interactive Seat Map | ✅ Complete | Realtime, optimistic UI, touch-friendly |
| Task 03 — Reschedule & Cancellation | ✅ Complete | Atomic RPCs, 2h DB rule, confirm dialog |
| Task 04 — Zustand Store | ✅ Complete | partialize, no passport in storage, reset |
| Task 05 — PWA (Bonus) | ✅ Complete | manifest, SW caching, offline page, install prompt |

---

## 📱 PWA Configuration

- **Manifest**: `/public/manifest.json` — name, icons (192×192 and 512×512), theme color, `display: standalone`
- **Cache strategies**:
  - `StaleWhileRevalidate` for Supabase flight search results
  - `CacheFirst` for Next.js static assets
- **Offline**: `/offline` page shown when no connectivity
- **My Bookings offline**: Cached in `useUserStore` (localStorage), readable without network
- **Install prompt**: Banner shown to first-time mobile visitors via `beforeinstallprompt` event

---

## 🗂 Project Structure

```
app/
  auth/login|register/   Authentication pages
  search/                Flight search with airport picker
  results/               Flight results (Server Component)
  booking/
    seat-selection/      Seat map with Realtime sync
    passenger-details/   Passenger form (passport excluded from storage)
    confirmation/        PNR + booking summary
  my-bookings/           Booking management (cancel / reschedule)
  reschedule/            Pick alternative flight + seat
  offline/               PWA offline fallback
  api/
    flights/             GET search endpoint
    bookings/            GET + POST bookings
    seats/               GET seats for a flight

components/
  layout/Navbar          Sticky nav with mobile menu
  flight/FlightCard      Flight result card
  seat-map/SeatMap       Interactive seat grid with Realtime
  booking/
    BookingSteps         Progress indicator
    BookingsList         Manage bookings with confirm dialog
    ConfirmationClient   PNR display + summary
    RescheduleClient     Alternative flight + seat picker
  ui/
    ConfirmDialog        Accessible modal for destructive actions
    InstallPrompt        PWA install banner
    Spinner              Loading indicator

lib/
  supabase/client.ts     Browser Supabase client (SSR-safe)
  supabase/server.ts     Server Supabase client (cookies)
  store/useFlightStore   Booking journey state + persistence
  store/useUserStore     Auth session + cached bookings
  types/                 TypeScript interfaces
  utils/                 Currency, date, duration helpers

supabase/
  migrations/            SQL migration files (run in order)
  seed.sql               8 flights, seat maps, sample data
```

---

## 🚢 Deployment (Vercel)

```bash
# Install Vercel CLI
npm i -g vercel

# Deploy
vercel

# Set env vars in Vercel dashboard or via CLI:
vercel env add NEXT_PUBLIC_SUPABASE_URL
vercel env add NEXT_PUBLIC_SUPABASE_ANON_KEY
vercel env add SUPABASE_SERVICE_ROLE_KEY
```

---

## ⚖️ Trade-offs & What I'd Do Differently

1. **Payment integration**: Currently `total_price` is recorded but no real payment gateway is integrated. I'd add Razorpay or Stripe with a webhook to only confirm bookings after payment succeeds.

2. **Multi-passenger bookings**: The schema supports multiple passengers per booking, but the UI handles one. I'd add a dynamic passenger form for the `passengers` count selected at search.

3. **Flight status realtime**: Only seats get Realtime updates. I'd also subscribe to the `flights` table so gate/delay changes appear live.

4. **Admin dashboard**: No admin UI for managing flights/seats. In production, I'd build a separate `/admin` route gated to service-role users.

5. **Testing**: Would add Vitest unit tests for store logic and Playwright e2e for the full booking flow.

6. **Email notifications**: After booking/cancellation, send transactional emails via Supabase Edge Functions + Resend.
