"use client";

import { useEffect, useState } from "react";
import { apiFetch } from "@/lib/api";

const NEXT_STATUSES: Record<string, string[]> = {
  pending: ["confirmed", "cancelled"],
  confirmed: ["synced_to_odoo", "cancelled"],
  synced_to_odoo: ["fulfilled"],
  fulfilled: [],
  cancelled: [],
};

export default function OrdersPage() {
  const [rows, setRows] = useState<any[]>([]);
  const [error, setError] = useState("");

  function load() {
    apiFetch("/api/orders").then(setRows).catch(() => setRows([]));
  }

  useEffect(() => {
    load();
  }, []);

  async function updateStatus(id: string, status: string) {
    setError("");
    try {
      await apiFetch(`/api/orders/${id}/status`, { method: "PATCH", body: JSON.stringify({ status }) });
      load();
    } catch (e: any) {
      setError(e.message || "Could not update order status");
    }
  }

  return (
    <div>
      <h1 className="mb-4 text-xl font-bold">Orders</h1>
      {error && <p className="mb-3 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}
      <div className="overflow-x-auto rounded-2xl border border-b border-borderorder bg-surface">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-border text-left text-[11px] uppercase tracking-wide text-fg-muted">
              <th className="p-2">Number</th><th className="p-2">Customer</th>
              <th className="p-2">Total</th><th className="p-2">Status</th><th className="p-2">Odoo</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((o) => (
              <tr key={o.id} className="border-b border-border">
                <td className="p-2 font-mono text-xs">{o.orderNumber}</td>
                <td className="p-2">{o.customer?.name ?? "—"} <span className="text-xs text-fg-muted">{o.customer?.phone}</span></td>
                <td className="p-2">{o.total}</td>
                <td className="p-2">
                  <span className="mr-2">{o.status}</span>
                  {(NEXT_STATUSES[o.status] ?? []).length > 0 && (
                    <select
                      aria-label={`Advance order ${o.orderNumber}`}
                      defaultValue=""
                      onChange={(e) => { if (e.target.value) updateStatus(o.id, e.target.value); }}
                      className="rounded-md border border-border bg-surface px-1.5 py-1 text-xs text-fg"
                    >
                      <option value="" disabled>Advance…</option>
                      {(NEXT_STATUSES[o.status] ?? []).map((s) => (
                        <option key={s} value={s}>{s.replaceAll("_", " ")}</option>
                      ))}
                    </select>
                  )}
                </td>
                <td className="p-2">{o.odooId ?? "—"}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {rows.length === 0 && <div className="p-4 text-sm text-fg-muted">No orders yet.</div>}
      </div>
    </div>
  );
}
