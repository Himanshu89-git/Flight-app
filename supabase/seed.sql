-- ============================================================
-- Seed Data — Flights, Seats, Test User
-- ============================================================
-- Test user credentials (create via Supabase Auth dashboard or API):
--   Email: test@flightapp.com
--   Password: TestFlight123!

-- ============================================================
-- FLIGHTS (8 flights across 4 routes)
-- ============================================================
insert into public.flights (id, flight_no, origin, destination, departs_at, arrives_at, aircraft_type, status, base_price)
values
  -- Route 1: DEL → BOM (2 flights)
  ('11111111-0000-0000-0000-000000000001', 'IA101', 'DEL', 'BOM',
   now() + interval '3 days 6 hours', now() + interval '3 days 8 hours',
   'Airbus A320', 'scheduled', 4500.00),
  ('11111111-0000-0000-0000-000000000002', 'IA102', 'DEL', 'BOM',
   now() + interval '4 days 14 hours', now() + interval '4 days 16 hours',
   'Boeing 737', 'scheduled', 5200.00),

  -- Route 2: BOM → DEL (2 flights)
  ('11111111-0000-0000-0000-000000000003', 'IA201', 'BOM', 'DEL',
   now() + interval '3 days 10 hours', now() + interval '3 days 12 hours',
   'Airbus A320', 'scheduled', 4800.00),
  ('11111111-0000-0000-0000-000000000004', 'IA202', 'BOM', 'DEL',
   now() + interval '5 days 7 hours', now() + interval '5 days 9 hours',
   'Boeing 737', 'scheduled', 5500.00),

  -- Route 3: BLR → HYD (2 flights)
  ('11111111-0000-0000-0000-000000000005', 'IA301', 'BLR', 'HYD',
   now() + interval '2 days 8 hours', now() + interval '2 days 9 hours 15 minutes',
   'ATR 72', 'scheduled', 2200.00),
  ('11111111-0000-0000-0000-000000000006', 'IA302', 'BLR', 'HYD',
   now() + interval '6 days 16 hours', now() + interval '6 days 17 hours 15 minutes',
   'ATR 72', 'scheduled', 1900.00),

  -- Route 4: MAA → CCU (2 flights)
  ('11111111-0000-0000-0000-000000000007', 'IA401', 'MAA', 'CCU',
   now() + interval '4 days 5 hours', now() + interval '4 days 7 hours 30 minutes',
   'Airbus A321', 'scheduled', 6100.00),
  ('11111111-0000-0000-0000-000000000008', 'IA402', 'MAA', 'CCU',
   now() + interval '7 days 9 hours', now() + interval '7 days 11 hours 30 minutes',
   'Airbus A321', 'scheduled', 5800.00);

-- ============================================================
-- SEAT GENERATION FUNCTION (runs inline)
-- ============================================================
do $$
declare
  v_flight_id uuid;
  v_flight_ids uuid[] := array[
    '11111111-0000-0000-0000-000000000001'::uuid,
    '11111111-0000-0000-0000-000000000002'::uuid,
    '11111111-0000-0000-0000-000000000003'::uuid,
    '11111111-0000-0000-0000-000000000004'::uuid,
    '11111111-0000-0000-0000-000000000005'::uuid,
    '11111111-0000-0000-0000-000000000006'::uuid,
    '11111111-0000-0000-0000-000000000007'::uuid,
    '11111111-0000-0000-0000-000000000008'::uuid
  ];
  v_row int;
  v_col text;
  v_cols text[] := array['A','B','C','D','E','F'];
  v_seat_class text;
  v_extra_fee numeric;
begin
  foreach v_flight_id in array v_flight_ids loop
    -- First class: rows 1-2 (A-D only)
    for v_row in 1..2 loop
      foreach v_col in array['A','B','C','D'] loop
        insert into public.seats (flight_id, seat_number, class, is_available, extra_fee)
        values (v_flight_id, v_row || v_col, 'first', true, 8000.00);
      end loop;
    end loop;

    -- Business class: rows 3-7
    for v_row in 3..7 loop
      foreach v_col in array['A','B','C','D','E','F'] loop
        insert into public.seats (flight_id, seat_number, class, is_available, extra_fee)
        values (v_flight_id, v_row || v_col, 'business', true, 3000.00);
      end loop;
    end loop;

    -- Economy class: rows 8-30
    for v_row in 8..30 loop
      foreach v_col in array['A','B','C','D','E','F'] loop
        insert into public.seats (flight_id, seat_number, class, is_available, extra_fee)
        values (v_flight_id, v_row || v_col, 'economy', true, 0.00);
      end loop;
    end loop;

    -- Simulate some booked seats
    update public.seats set is_available = false
    where flight_id = v_flight_id
      and seat_number in ('10A','10B','12C','15D','20A','20B','25E','8F','9C','11A');
  end loop;
end;
$$;
