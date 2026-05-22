-- ============================================================
-- Migration 002 — Additional policies & service-role grants
-- ============================================================

-- Allow service role to bypass RLS (needed for RPC functions)
alter table public.flights force row level security;
alter table public.seats force row level security;
alter table public.bookings force row level security;
alter table public.passengers force row level security;
alter table public.reschedules force row level security;

-- Grant execute on RPCs to authenticated role
grant execute on function public.reserve_seat(uuid, uuid, uuid, numeric, text) to authenticated;
grant execute on function public.cancel_booking(uuid, uuid) to authenticated;
grant execute on function public.reschedule_booking(uuid, uuid, uuid, uuid) to authenticated;

-- Indexes for performance
create index if not exists idx_flights_origin_dest on public.flights(origin, destination);
create index if not exists idx_flights_departs_at on public.flights(departs_at);
create index if not exists idx_seats_flight_id on public.seats(flight_id);
create index if not exists idx_seats_available on public.seats(flight_id, is_available);
create index if not exists idx_bookings_user_id on public.bookings(user_id);
create index if not exists idx_bookings_pnr on public.bookings(pnr_code);
create index if not exists idx_passengers_booking_id on public.passengers(booking_id);
create index if not exists idx_reschedules_booking_id on public.reschedules(booking_id);
