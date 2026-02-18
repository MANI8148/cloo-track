import React, { useCallback, useEffect, useRef, useState } from "react";
import { listTickets, patchTicket } from "../api";

const STATUS_FLOW = {
  open: "in_progress",
  in_progress: "resolved",
  resolved: "closed",
  closed: "open",
};

const PRIORITY_COLOR = {
  low: "#22c55e",
  medium: "#f59e0b",
  high: "#f97316",
  critical: "#ef4444",
};

const STATUS_COLOR = {
  open: "#3b82f6",
  in_progress: "#a855f7",
  resolved: "#22c55e",
  closed: "#6b7280",
};

function formatDate(iso) {
  return new Date(iso).toLocaleString();
}

function truncate(str, n = 120) {
  return str.length > n ? str.slice(0, n) + "…" : str;
}

export default function TicketList({ refreshKey }) {
  const [tickets, setTickets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState({ category: "", priority: "", status: "", search: "" });
  const searchTimer = useRef(null);

  const fetchTickets = useCallback(async (f) => {
    setLoading(true);
    try {
      const data = await listTickets(f);
      setTickets(data);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchTickets(filters);
  }, [refreshKey, fetchTickets, filters]); // refetch when parent increments refreshKey OR filters change

  const handleFilter = (e) => {
    const updated = { ...filters, [e.target.name]: e.target.value };
    setFilters(updated);
    // Debounce search, but let useEffect handle the state-driven refetch for selects
    if (e.target.name === "search") {
      clearTimeout(searchTimer.current);
      searchTimer.current = setTimeout(() => fetchTickets(updated), 300);
    }
  };

  const advanceStatus = async (ticket) => {
    const next = STATUS_FLOW[ticket.status];
    const updated = await patchTicket(ticket.id, { status: next });
    setTickets((prev) => prev.map((t) => (t.id === updated.id ? updated : t)));
  };

  return (
    <div className="card">
      <h2>All Tickets {!loading && <span className="count-badge">{tickets.length}</span>}</h2>

      <div className="filter-bar">
        <input
          name="search"
          placeholder="Search title & description…"
          value={filters.search}
          onChange={handleFilter}
          className="search-input"
        />
        <select name="category" value={filters.category} onChange={handleFilter}>
          <option value="">All categories</option>
          {["billing", "technical", "account", "general"].map((c) => (
            <option key={c} value={c}>{c.charAt(0).toUpperCase() + c.slice(1)}</option>
          ))}
        </select>
        <select name="priority" value={filters.priority} onChange={handleFilter}>
          <option value="">All priorities</option>
          {["low", "medium", "high", "critical"].map((p) => (
            <option key={p} value={p}>{p.charAt(0).toUpperCase() + p.slice(1)}</option>
          ))}
        </select>
        <select name="status" value={filters.status} onChange={handleFilter}>
          <option value="">All statuses</option>
          {["open", "in_progress", "resolved", "closed"].map((s) => (
            <option key={s} value={s}>{s.replace("_", " ").charAt(0).toUpperCase() + s.replace("_", " ").slice(1)}</option>
          ))}
        </select>
      </div>

      {loading ? (
        <div className="loading-state">Loading tickets…</div>
      ) : tickets.length === 0 ? (
        <div className="empty-state">No tickets found. Try adjusting your filters.</div>
      ) : (
        <div className="ticket-list">
          {tickets.map((ticket) => (
            <div key={ticket.id} className="ticket-card">
              <div className="ticket-header">
                <span className="ticket-title">{ticket.title}</span>
                <span className="ticket-id">#{ticket.id}</span>
              </div>
              <p className="ticket-description">{truncate(ticket.description)}</p>
              <div className="ticket-meta">
                <span className="badge" style={{ background: PRIORITY_COLOR[ticket.priority] }}>
                  {ticket.priority}
                </span>
                <span className="badge badge-category">{ticket.category}</span>
                <button
                  className="badge badge-status"
                  style={{ background: STATUS_COLOR[ticket.status], cursor: "pointer", border: "none" }}
                  onClick={() => advanceStatus(ticket)}
                  title="Click to advance status"
                >
                  {ticket.status.replace("_", " ")} →
                </button>
                <span className="ticket-time">{formatDate(ticket.created_at)}</span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
