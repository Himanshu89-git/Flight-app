-- ============================================================
-- Flight Management App — Main Migration
-- ============================================================

-- Extensions
create extension if not exists "uuid-ossp";
create extension if not exists "pgcrypto";

-- ============================================================
-- TABLES
-- ============================================================

-- Flights
create table public.flights (
  id uuid primary key default uuid_generate_v4(),
  flight_no text not null unique,
  origin text not null,
  destination text not null,
  departs_at timestamptz not null,
  arrives_at timestamptz not null,
  aircraft_type text not null default 'Boeing 737',
  status text not null default 'scheduled'
    check (status in ('scheduled','boarding','departed','landed','cancelled','delayed')),
  base_price numeric(10,2) not null check (base_price > 0),
  created_at timestamptz default now()
);

-- Seats
create table public.seats (
  id uuid primary key default uuid_generate_v4(),
  flight_id uuid not null references public.flights(id) on delete cascade,
  seat_number text not null,
  class text not null check (class in ('economy','business','first')),
  is_available boolean not null default true,
  extra_fee numeric(10,2) not null default 0,
  created_at timestamptz default now(),
  unique(flight_id, seat_number)
);

-- Bookings
create table public.bookings (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid not null references auth.users(id) on delete cascade,
  flight_id uuid not null references public.flights(id),
  seat_id uuid not null references public.seats(id),
  status text not null default 'confirmed'
    check (status in ('confirmed','rescheduled','cancelled')),
  booked_at timestamptz default now(),
  total_price numeric(10,2) not null,
  pnr_code text not null unique default upper(substring(replace(gen_random_uuid()::text, '-', ''), 1, 6)),
  created_at timestamptz default now()
);

-- Passengers
create table public.passengers (
  id uuid primary key default uuid_generate_v4(),
  booking_id uuid not null references public.bookings(id) on delete cascade,
  full_name text not null,
  passport_no text not null,
  nationality text not null,
  dob date not null,
  created_at timestamptz default now()
);

-- Reschedules
create table public.reschedules (
  id uuid primary key default uuid_generate_v4(),
  booking_id uuid not null references public.bookings(id) on delete cascade,
  old_flight_id uuid not null references public.flights(id),
  new_flight_id uuid not null references public.flights(id),
  requested_at timestamptz default now(),
  fee_charged numeric(10,2) not null default 0
);

-- ============================================================
-- ROW LEVEL SECURITY
-- ============================================================

alter table public.flights enable row level security;
alter table public.seats enable row level security;
alter table public.bookings enable row level security;
alter table public.passengers enable row level security;
alter table public.reschedules enable row level security;

-- Flights — readable by all authenticated users
create policy "flights_read_all" on public.flights
  for select to authenticated using (true);

-- Seats — readable by all authenticated users
create policy "seats_read_all" on public.seats
  for select to authenticated using (true);

-- Bookings — users can only see/modify their own
create policy "bookings_select_own" on public.bookings
  for select to authenticated using (auth.uid() = user_id);

create policy "bookings_insert_own" on public.bookings
  for insert to authenticated with check (auth.uid() = user_id);

create policy "bookings_update_own" on public.bookings
  for update to authenticated using (auth.uid() = user_id);

-- Passengers — scoped via booking ownership
create policy "passengers_select_own" on public.passengers
  for select to authenticated
  using (
    exists (
      select 1 from public.bookings b
      where b.id = passengers.booking_id and b.user_id = auth.uid()
    )
  );

create policy "passengers_insert_own" on public.passengers
  for insert to authenticated
  with check (
    exists (
      select 1 from public.bookings b
      where b.id = passengers.booking_id and b.user_id = auth.uid()
    )
  );

-- Reschedules — scoped via booking ownership
create policy "reschedules_select_own" on public.reschedules
  for select to authenticated
  using (
    exists (
      select 1 from public.bookings b
      where b.id = reschedules.booking_id and b.user_id = auth.uid()
    )
  );

create policy "reschedules_insert_own" on public.reschedules
  for insert to authenticated
  with check (
    exists (
      select 1 from public.bookings b
      where b.id = reschedules.booking_id and b.user_id = auth.uid()
    )
  );

-- ============================================================
-- TRIGGERS & CONSTRAINTS
-- ============================================================

-- Block cancellation within 2 hours of departure (DB-level)
create or replace function public.check_cancellation_window()
returns trigger as $$
declare
  v_departs_at timestamptz;
begin
  if new.status = 'cancelled' and old.status != 'cancelled' then
    select departs_at into v_departs_at
    from public.flights
    where id = old.flight_id;

    if v_departs_at - now() < interval '2 hours' then
      raise exception 'Cancellation not allowed within 2 hours of departure';
    end if;
  end if;
  return new;
end;
$$ language plpgsql security definer;

create trigger trg_cancellation_window
  before update on public.bookings
  for each row execute function public.check_cancellation_window();

-- ============================================================
-- RPC: Atomic seat reservation (prevents double-booking)
-- ============================================================
create or replace function public.reserve_seat(
  p_flight_id uuid,
  p_seat_id uuid,
  p_user_id uuid,
  p_total_price numeric,
  p_pnr_code text
)
returns json
language plpgsql
security definer
as $$
declare
  v_booking_id uuid;
  v_seat_available boolean;
begin
  -- Lock the seat row to prevent race conditions
  select is_available into v_seat_available
  from public.seats
  where id = p_seat_id and flight_id = p_flight_id
  for update;

  if not found then
    return json_build_object('success', false, 'error', 'Seat not found');
  end if;

  if not v_seat_available then
    return json_build_object('success', false, 'error', 'Seat is already taken');
  end if;

  -- Mark seat unavailable
  update public.seats
  set is_available = false
  where id = p_seat_id;

  -- Create booking
  insert into public.bookings (user_id, flight_id, seat_id, total_price, pnr_code)
  values (p_user_id, p_flight_id, p_seat_id, p_total_price, p_pnr_code)
  returning id into v_booking_id;

  return json_build_object('success', true, 'booking_id', v_booking_id);
end;
$$;

-- ============================================================
-- RPC: Atomic cancellation (frees seat + updates booking)
-- ============================================================
create or replace function public.cancel_booking(
  p_booking_id uuid,
  p_user_id uuid
)
returns json
language plpgsql
security definer
as $$
declare
  v_seat_id uuid;
  v_flight_id uuid;
  v_departs_at timestamptz;
begin
  -- Verify ownership and get details
  select seat_id, flight_id into v_seat_id, v_flight_id
  from public.bookings
  where id = p_booking_id and user_id = p_user_id and status = 'confirmed'
  for update;

  if not found then
    return json_build_object('success', false, 'error', 'Booking not found or already cancelled');
  end if;

  -- Check departure window
  select departs_at into v_departs_at
  from public.flights where id = v_flight_id;

  if v_departs_at - now() < interval '2 hours' then
    return json_build_object('success', false, 'error', 'Cannot cancel within 2 hours of departure');
  end if;

  -- Update booking status
  update public.bookings set status = 'cancelled' where id = p_booking_id;

  -- Free the seat
  update public.seats set is_available = true where id = v_seat_id;

  return json_build_object('success', true);
end;
$$;

-- ============================================================
-- RPC: Reschedule booking
-- ============================================================
create or replace function public.reschedule_booking(
  p_booking_id uuid,
  p_user_id uuid,
  p_new_flight_id uuid,
  p_new_seat_id uuid
)
returns json
language plpgsql
security definer
as $$
declare
  v_old_flight_id uuid;
  v_old_seat_id uuid;
  v_old_price numeric;
  v_new_base_price numeric;
  v_seat_extra_fee numeric;
  v_fee_charged numeric := 0;
begin
  -- Lock and verify booking
  select flight_id, seat_id, total_price into v_old_flight_id, v_old_seat_id, v_old_price
  from public.bookings
  where id = p_booking_id and user_id = p_user_id and status in ('confirmed')
  for update;

  if not found then
    return json_build_object('success', false, 'error', 'Booking not found or not eligible for rescheduling');
  end if;

  -- Lock new seat
  perform id from public.seats
  where id = p_new_seat_id and flight_id = p_new_flight_id and is_available = true
  for update;

  if not found then
    return json_build_object('success', false, 'error', 'New seat is unavailable');
  end if;

  -- Calculate fee if new flight is more expensive
  select f.base_price + s.extra_fee
  into v_new_base_price
  from public.flights f
  join public.seats s on s.id = p_new_seat_id
  where f.id = p_new_flight_id;

  if v_new_base_price > v_old_price then
    v_fee_charged := v_new_base_price - v_old_price;
  end if;

  -- Free old seat
  update public.seats set is_available = true where id = v_old_seat_id;

  -- Reserve new seat
  update public.seats set is_available = false where id = p_new_seat_id;

  -- Log reschedule
  insert into public.reschedules (booking_id, old_flight_id, new_flight_id, fee_charged)
  values (p_booking_id, v_old_flight_id, p_new_flight_id, v_fee_charged);

  -- Update booking
  update public.bookings
  set flight_id = p_new_flight_id,
      seat_id = p_new_seat_id,
      status = 'rescheduled',
      total_price = v_new_base_price
  where id = p_booking_id;

  return json_build_object('success', true, 'fee_charged', v_fee_charged);
end;
$$;

-- Enable realtime on seats
alter publication supabase_realtime add table public.seats;
