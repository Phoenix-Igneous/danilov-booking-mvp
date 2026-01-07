"use client";

import { useEffect, useState } from "react";

type ReqRow = {
  id: string;
  client_name: string;
  client_phone: string;
  start_at: string;
  end_at: string;
  status: string;
};

export default function AdminPage() {
  const [secret, setSecret] = useState("");
  const [rows, setRows] = useState<ReqRow[]>([]);
  const [msg, setMsg] = useState<string | null>(null);

  async function load() {
    setMsg(null);
    const res = await fetch("/api/admin/list", { headers: { "x-admin-secret": secret } });
    const data = await res.json();
    if (!data.ok) return setMsg(data.error || "Ошибка загрузки");
    setRows(data.rows);
  }

  async function decide(id: string, action: "APPROVE" | "DECLINE") {
    setMsg(null);
    const res = await fetch("/api/bookings/decide", {
      method: "POST",
      headers: { "content-type": "application/json", "x-admin-secret": secret },
      body: JSON.stringify({ id, action }),
    });
    const data = await res.json();
    if (!data.ok) return setMsg(data.error || "Ошибка");
    setMsg("Готово ✅");
    await load();
  }

  useEffect(() => {
    setRows([]);
  }, [secret]);

  return (
    <main style={{ maxWidth: 900, margin: "40px auto", padding: 16, fontFamily: "system-ui" }}>
      <h1 style={{ fontSize: 24, fontWeight: 700 }}>Admin</h1>

      <label>
        Admin secret
        <input value={secret} onChange={(e) => setSecret(e.target.value)} style={{ width: "100%", padding: 10, marginTop: 6 }} />
      </label>

      <button onClick={load} style={{ padding: 12, fontWeight: 700, marginTop: 12 }}>
        Загрузить PENDING
      </button>

      {msg && <div style={{ marginTop: 12, padding: 12, background: "#f2f2f2" }}>{msg}</div>}

      <div style={{ marginTop: 20, display: "grid", gap: 12 }}>
        {rows.map((r) => (
          <div key={r.id} style={{ border: "1px solid #ddd", borderRadius: 8, padding: 12 }}>
            <div style={{ fontWeight: 700 }}>
              {r.client_name} — {r.client_phone}
            </div>
            <div style={{ opacity: 0.8 }}>
              {new Date(r.start_at).toLocaleString()} — {new Date(r.end_at).toLocaleString()}
            </div>
            <div style={{ marginTop: 10, display: "flex", gap: 8 }}>
              <button onClick={() => decide(r.id, "APPROVE")} style={{ padding: 10 }}>Approve</button>
              <button onClick={() => decide(r.id, "DECLINE")} style={{ padding: 10 }}>Decline</button>
            </div>
            <div style={{ marginTop: 6, fontSize: 12, opacity: 0.7 }}>ID: {r.id}</div>
          </div>
        ))}
      </div>
    </main>
  );
}
