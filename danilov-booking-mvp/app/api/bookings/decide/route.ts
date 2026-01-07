import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabaseAdmin";
import { sendSms } from "@/lib/sms";

function authOk(req: Request) {
  const secret = process.env.ADMIN_SECRET!;
  const hdr = req.headers.get("x-admin-secret");
  return hdr && hdr === secret;
}

export async function POST(req: Request) {
  try {
    if (!authOk(req)) {
      return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json();
    const id = String(body.id ?? "");
    const action = String(body.action ?? ""); // APPROVE | DECLINE

    if (!id || !["APPROVE", "DECLINE"].includes(action)) {
      return NextResponse.json({ ok: false, error: "Bad request" }, { status: 400 });
    }

    const { data: br, error: e0 } = await supabaseAdmin
      .from("booking_requests")
      .select("id,client_phone,client_name,start_at,end_at,status")
      .eq("id", id)
      .single();

    if (e0) throw new Error(e0.message);
    if (br.status !== "PENDING") {
      return NextResponse.json({ ok: false, error: "Заявка уже обработана." }, { status: 409 });
    }

    const newStatus = action === "APPROVE" ? "APPROVED" : "DECLINED";

    const { error: e1 } = await supabaseAdmin
      .from("booking_requests")
      .update({
        status: newStatus,
        decided_at: new Date().toISOString(),
        decided_by: "ADMIN",
      })
      .eq("id", id);

    if (e1) throw new Error(e1.message);

    const startAt = new Date(br.start_at);
    const endAt = new Date(br.end_at);

    const sms =
      newStatus === "APPROVED"
        ? `Бронь подтверждена ✅\n${startAt.toLocaleString()} — ${endAt.toLocaleString()}\nЕсли планы изменятся — напишите нам.`
        : `Бронь отклонена ❌\n${startAt.toLocaleString()} — ${endAt.toLocaleString()}\nВыберите другое время и отправьте заявку.`;

    await sendSms(br.client_phone, sms);

    return NextResponse.json({ ok: true });
  } catch (err: any) {
    return NextResponse.json({ ok: false, error: err?.message ?? "Server error" }, { status: 500 });
  }
}
