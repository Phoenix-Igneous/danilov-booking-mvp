import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabaseAdmin";
import { sendSms } from "@/lib/sms";

function tomorrowOrLater(d: Date) {
  const now = new Date();
  const t = new Date(now);
  t.setDate(now.getDate() + 1);
  t.setHours(0, 0, 0, 0);
  return d >= t;
}

function isWednesday(d: Date) {
  return d.getDay() === 3; // Wed
}

function isValidPhone(phone: string) {
  return typeof phone === "string" && phone.replace(/\D/g, "").length >= 10;
}

async function getResourceBuffer(resourceId: string): Promise<number> {
  const { data, error } = await supabaseAdmin
    .from("resources")
    .select("buffer_minutes")
    .eq("id", resourceId)
    .single();
  if (error) throw new Error(error.message);
  return data.buffer_minutes ?? 60;
}

async function hasAnyConflicts(locationId: string, startAt: Date, endAt: Date, bufferMinutes: number) {
  const startBuffered = new Date(startAt.getTime() - bufferMinutes * 60_000);
  const endBuffered = new Date(endAt.getTime() + bufferMinutes * 60_000);

  const { data: approved, error: e1 } = await supabaseAdmin
    .from("booking_requests")
    .select("id,start_at,end_at")
    .eq("location_id", locationId)
    .eq("status", "APPROVED")
    .lt("start_at", endBuffered.toISOString())
    .gt("end_at", startBuffered.toISOString());

  if (e1) throw new Error(e1.message);
  if ((approved?.length ?? 0) > 0) return true;

  const { data: blocks, error: e2 } = await supabaseAdmin
    .from("calendar_blocks")
    .select("id,start_at,end_at,resource_id")
    .eq("location_id", locationId)
    .lt("start_at", endBuffered.toISOString())
    .gt("end_at", startBuffered.toISOString());

  if (e2) throw new Error(e2.message);
  if ((blocks?.length ?? 0) > 0) return true;

  return false;
}

export async function POST(req: Request) {
  try {
    const body = await req.json();

    const location_id = String(body.location_id ?? "");
    const resource_id = String(body.resource_id ?? "");
    const client_name = String(body.client_name ?? "").trim();
    const client_phone = String(body.client_phone ?? "").trim();
    const client_telegram = body.client_telegram ? String(body.client_telegram).trim() : null;
    const purpose = body.purpose ? String(body.purpose).trim() : null;
    const notes = body.notes ? String(body.notes).trim() : null;

    const startAt = new Date(body.start_at);
    const endAt = new Date(body.end_at);

    if (!location_id || !resource_id || !client_name || !client_phone) {
      return NextResponse.json({ ok: false, error: "Заполните все обязательные поля." }, { status: 400 });
    }
    if (!isValidPhone(client_phone)) {
      return NextResponse.json({ ok: false, error: "Некорректный телефон." }, { status: 400 });
    }
    if (!(endAt > startAt)) {
      return NextResponse.json({ ok: false, error: "Некорректный интервал времени." }, { status: 400 });
    }
    if (!tomorrowOrLater(startAt)) {
      return NextResponse.json({ ok: false, error: "Бронь возможна минимум на следующий день." }, { status: 400 });
    }
    if (isWednesday(startAt)) {
      return NextResponse.json({ ok: false, error: "Среда закрыта (Production Day)." }, { status: 400 });
    }

    const buffer = await getResourceBuffer(resource_id);
    const conflict = await hasAnyConflicts(location_id, startAt, endAt, buffer);
    if (conflict) {
      return NextResponse.json({ ok: false, error: "В это время занято или буфер не позволяет." }, { status: 409 });
    }

    const { data: ins, error: ei } = await supabaseAdmin
      .from("booking_requests")
      .insert({
        location_id,
        resource_id,
        client_name,
        client_phone,
        client_telegram,
        start_at: startAt.toISOString(),
        end_at: endAt.toISOString(),
        purpose,
        notes,
        status: "PENDING",
      })
      .select("id")
      .single();

    if (ei) throw new Error(ei.message);

    const msg =
      `Заявка на бронь (PENDING)\n` +
      `${client_name} ${client_phone}\n` +
      `${startAt.toLocaleString()} — ${endAt.toLocaleString()}\n` +
      `ID: ${ins.id}`;

    await Promise.allSettled([
      sendSms(process.env.SMS_TO_OWNER!, msg),
      process.env.SMS_TO_BACKUP ? sendSms(process.env.SMS_TO_BACKUP!, msg) : Promise.resolve(),
    ]);

    return NextResponse.json({ ok: true, id: ins.id });
  } catch (err: any) {
    return NextResponse.json({ ok: false, error: err?.message ?? "Ошибка сервера" }, { status: 500 });
  }
}
