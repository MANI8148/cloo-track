const BASE = process.env.REACT_APP_API_URL || "http://localhost:8000";

export async function listTickets(filters = {}) {
  const params = new URLSearchParams();
  Object.entries(filters).forEach(([k, v]) => {
    if (v) params.append(k, v);
  });
  const res = await fetch(`${BASE}/api/tickets/?${params}`);
  if (!res.ok) throw new Error("Failed to fetch tickets");
  return res.json();
}

export async function createTicket(data) {
  const res = await fetch(`${BASE}/api/tickets/`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
  if (!res.ok) {
    const err = await res.json();
    throw new Error(JSON.stringify(err));
  }
  return res.json();
}

export async function patchTicket(id, data) {
  const res = await fetch(`${BASE}/api/tickets/${id}/`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error("Failed to update ticket");
  return res.json();
}

export async function getStats() {
  const res = await fetch(`${BASE}/api/tickets/stats/`);
  if (!res.ok) throw new Error("Failed to fetch stats");
  return res.json();
}

export async function classifyDescription(description) {
  const res = await fetch(`${BASE}/api/tickets/classify/`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ description }),
  });
  if (!res.ok) return { suggested_category: null, suggested_priority: null };
  return res.json();
}
