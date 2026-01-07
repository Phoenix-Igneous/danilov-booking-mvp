import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabaseAdmin";

export async function GET() {
  const { data: locations, error: e1 } = await supabaseAdmin
    .from("locations")
    .select("id,name")
    .order("name");

  if (e1) return NextResponse.json({ ok: false, error: e1.message }, { status: 500 });

  const { data: resources, error: e2 } = await supabaseAdmin
    .from("resources")
    .select("id,location_id,code,name,buffer_minutes,is_active")
    .eq("is_active", true);

  if (e2) return NextResponse.json({ ok: false, error: e2.message }, { status: 500 });

  return NextResponse.json({ locations, resources });
}
