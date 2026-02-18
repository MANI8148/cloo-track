import React, { useState } from "react";
import StatsDashboard from "./components/StatsDashboard";
import TicketForm from "./components/TicketForm";
import TicketList from "./components/TicketList";

export default function App() {
  const [refreshKey, setRefreshKey] = useState(0);

  const handleNewTicket = () => {
    setRefreshKey((k) => k + 1);
  };

  return (
    <div className="app">
      <header className="app-header">
        <h1>🎫 Support Ticket System</h1>
        <span className="header-sub">AI-powered triage</span>
      </header>

      <main className="app-layout">
        <aside className="sidebar">
          <StatsDashboard refreshKey={refreshKey} />
          <TicketForm onSuccess={handleNewTicket} />
        </aside>
        <section className="main-content">
          <TicketList refreshKey={refreshKey} />
        </section>
      </main>
    </div>
  );
}
