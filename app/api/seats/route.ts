import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

// GET /api/seats?flightId=xxx&class=economy
export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const flightId = searchParams.get("flightId");
  const seatClass = searchParams.get("class");

  if (!flightId) {
    return NextResponse.json({ error: "flightId is required" }, { status: 400 });
  }

  const supabase = createClient();

  let query = supabase
    .from("seats")
    .select("*")
    .eq("flight_id", flightId)
    .order("seat_number");

  if (seatClass) {
    query = query.eq("class", seatClass);
  }

  const { data, error } = await query;

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ seats: data });
}
