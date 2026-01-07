"use client";

import { useEffect, useMemo, useState } from "react";

type LocationRow = { id: string; name: string };
type ResourceRow = { id: string; location_id: string; code: string; name: string; buffer_minutes: number };

async function fetchJson(url: string) {
  const res = await fetch(url);
  if (!res.ok) throw new Error("Fetch failed");
  return res.json();
}

export default function Page() {
  const [locations, setLocations] = useState<LocationRow[]>([]);
  const [resources, setResources] = useState<ResourceRow[]>([]);

  const [locationId, setLocationId] = useState("");
  const [resourceId, setResourceId] = useState("");

  const [clientName, setClientName] = useState("");
  const [clientPhone, setClientPhone] = useState("");
  const [clientTelegram, setClientTelegram] = useState("");

  const [date, setDate] = useState("");
  const [time, setTime] = useState("");
  const [durationHours, setDurationHours] = useState(4);

  const [purpose, setPurpose] = useState("DnD");
  const [notes, setNotes] = useState("");

  const [status, setStatus] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      const data = await fetchJson("/api/public/meta");
      setLocations(data.locations);
      setResources(data.resources);
      if (data.locations?.[0]) setLocationId(data.locations[0].id);
    })().catch(() => setStatus("Не удалось загрузить локации/ресурсы. Проверь Supabase и env."));
  }, []);

  const filteredResources = useMemo(() => resources.filter((r) => r.location_id === locationId), [resources, locationId]);

  useEffect(() => {
    const first = filteredResources[0];
    if (first) setResourceId(first.id);
  }, [filteredResources]);

  async function submit() {
    setStatus(null);

    if (!locationId || !resourceId) return setStatus("Выберите локацию и ресурс.");
    if (!clientName || !clientPhone) return setStatus("Введите имя и телефон.");
    if (!date || !time) return setStatus("Выберите дату и время начала.");

    const startAt = new Date(`${date}T${time}:00`);
    const endAt = new Date(startAt.getTime() + durationHours * 60 * 60 * 1000);

    const res = await fetch("/api/bookings/request", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        location_id: locationId,
        resource_id: resourceId,
        client_name: clientName,
        client_phone: clientPhone,
        client_telegram: clientTelegram || null,
        start_at: startAt.toISOString(),
        end_at: endAt.toISOString(),
        purpose,
        notes,
      }),
    });

    const data = await res.json();
    if (!data.ok) {
      setStatus(data.error || "Ошибка при отправке заявки.");
      return;
    }
    setStatus(`Заявка отправлена ✅ (ожидает подтверждения). ID: ${data.id}`);
  }

  return (
    <main style={{ maxWidth: 720, margin: "40px auto", padding: 16, fontFamily: "system-ui" }}>
      <h1 style={{ fontSize: 28, fontWeight: 700 }}>Danilov Booking (MVP)</h1>
      <p style={{ opacity: 0.8 }}>
        Бронь по подтверждению. Минимум на следующий день. Среда закрыта. Буфер 1 час. DnD и Podcast не пересекаются.
      </p>

      <div style={{ display: "grid", gap: 12, marginTop: 24 }}>
        <label>
          Локация
          <select value={locationId} onChange={(e) => setLocationId(e.target.value)} style={{ width: "100%", padding: 10 }}>
            {locations.map((l) => (
              <option key={l.id} value={l.id}>{l.name}</option>
            ))}
          </select>
        </label>

        <label>
          Что бронируем
          <select value={resourceId} onChange={(e) => setResourceId(e.target.value)} style={{ width: "100%", padding: 10 }}>
            {filteredResources.map((r) => (
              <option key={r.id} value={r.id}>{r.name}</option>
            ))}
          </select>
        </label>

        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
          <label>
            Дата
            <input type="date" value={date} onChange={(e) => setDate(e.target.value)} style={{ width: "100%", padding: 10 }} />
          </label>
          <label>
            Время начала
            <input type="time" value={time} onChange={(e) => setTime(e.target.value)} style={{ width: "100%", padding: 10 }} />
          </label>
        </div>

        <label>
          Длительность (часов)
          <input type="number" min={1} max={12} value={durationHours} onChange={(e) => setDurationHours(Number(e.target.value))} style={{ width: "100%", padding: 10 }} />
        </label>

        <label>
          Имя
          <input value={clientName} onChange={(e) => setClientName(e.target.value)} style={{ width: "100%", padding: 10 }} />
        </label>

        <label>
          Телефон
          <input value={clientPhone} onChange={(e) => setClientPhone(e.target.value)} placeholder="+7..." style={{ width: "100%", padding: 10 }} />
        </label>

        <label>
          Telegram (необязательно)
          <input value={clientTelegram} onChange={(e) => setClientTelegram(e.target.value)} placeholder="@username" style={{ width: "100%", padding: 10 }} />
        </label>

        <label>
          Тип / цель
          <input value={purpose} onChange={(e) => setPurpose(e.target.value)} style={{ width: "100%", padding: 10 }} />
        </label>

        <label>
          Комментарий
          <textarea value={notes} onChange={(e) => setNotes(e.target.value)} style={{ width: "100%", padding: 10 }} />
        </label>

        <button onClick={submit} style={{ padding: 12, fontWeight: 700 }}>
          Отправить заявку
        </button>

        {status && <div style={{ padding: 12, background: "#f2f2f2" }}>{status}</div>}
      </div>

      <p style={{ marginTop: 24, opacity: 0.7 }}>
        Админка: <code>/admin</code>
      </p>
    </main>
  );
}
