import React, { useEffect, useState } from "react";
import { getStats } from "../api";

const PRIORITY_COLORS = { low: "#22c55e", medium: "#f59e0b", high: "#f97316", critical: "#ef4444" };
const CATEGORY_COLORS = { billing: "#3b82f6", technical: "#a855f7", account: "#06b6d4", general: "#6b7280" };

function BreakdownBar({ data, colors }) {
  const total = Object.values(data).reduce((a, b) => a + b, 0);
  return (
    <div>
      <div className="breakdown-bar">
        {Object.entries(data).map(([key, count]) => (
          count > 0 && (
            <div
              key={key}
              className="breakdown-segment"
              style={{ width: `${(count / total) * 100}%`, background: colors[key] }}
              title={`${key}: ${count}`}
            />
          )
        ))}
      </div>
      <div className="breakdown-legend">
        {Object.entries(data).map(([key, count]) => (
          <span key={key} className="legend-item">
            <span className="legend-dot" style={{ background: colors[key] }} />
            {key}: {count}
          </span>
        ))}
      </div>
    </div>
  );
}

export default function StatsDashboard({ refreshKey }) {
  const [stats, setStats] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    getStats()
      .then(setStats)
      .catch(() => setError("Failed to load stats"));
  }, [refreshKey]);

  if (error) return <div className="card"><p className="alert alert-error">{error}</p></div>;
  if (!stats) return <div className="card"><p className="loading-state">Loading stats…</p></div>;

  return (
    <div className="card stats-card">
      <h2>Dashboard</h2>

      <div className="stat-grid">
        <div className="stat-box">
          <div className="stat-value">{stats.total_tickets}</div>
          <div className="stat-label">Total Tickets</div>
        </div>
        <div className="stat-box">
          <div className="stat-value" style={{ color: "#3b82f6" }}>{stats.open_tickets}</div>
          <div className="stat-label">Open</div>
        </div>
        <div className="stat-box">
          <div className="stat-value">{stats.avg_tickets_per_day}</div>
          <div className="stat-label">Avg / Day</div>
        </div>
        <div className="stat-box">
          <div className="stat-value" style={{ color: "#ef4444" }}>
            {stats.priority_breakdown.critical || 0}
          </div>
          <div className="stat-label">Critical</div>
        </div>
      </div>

      <div className="breakdown-section">
        <h3>Priority Breakdown</h3>
        <BreakdownBar data={stats.priority_breakdown} colors={PRIORITY_COLORS} />
      </div>

      <div className="breakdown-section">
        <h3>Category Breakdown</h3>
        <BreakdownBar data={stats.category_breakdown} colors={CATEGORY_COLORS} />
      </div>
    </div>
  );
}
