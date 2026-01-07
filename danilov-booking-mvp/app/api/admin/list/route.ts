import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabaseAdmin";

function authOk(req: Request) {
  const secret = process.env.ADMIN_SECRET!;
  const hdr = req.headers.get("x-admin-secret");
  return hdr && hdr === secret;
}

export async function GET(req: Request) {
  try {
    if (!authOk(req)) return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 });

    const { data, error } = await supabaseAdmin
      .from("booking_requests")
      .select("id,client_name,client_phone,start_at,end_at,status")
      .eq("status", "PENDING")
      .order("created_at", { ascending: true });

    if (error) throw new Error(error.message);
    return NextResponse.json({ ok: true, rows: data ?? [] });
  } catch (e: any) {
    return NextResponse.json({ ok: false, error: e?.message ?? "Server error" }, { status: 500 });
  }
}
