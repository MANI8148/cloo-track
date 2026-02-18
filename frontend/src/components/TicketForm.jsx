import React, { useState } from "react";
import { classifyDescription, createTicket } from "../api";

const CATEGORIES = ["billing", "technical", "account", "general"];
const PRIORITIES = ["low", "medium", "high", "critical"];

export default function TicketForm({ onSuccess }) {
  const [form, setForm] = useState({
    title: "",
    description: "",
    category: "",
    priority: "",
  });
  const [classifying, setClassifying] = useState(false);
  const [suggestion, setSuggestion] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(false);

  const handleChange = (e) => {
    setForm((f) => ({ ...f, [e.target.name]: e.target.value }));
  };

  const handleDescriptionBlur = async () => {
    if (!form.description.trim() || form.description.trim().length < 10) return;
    setClassifying(true);
    setSuggestion(null);
    try {
      const result = await classifyDescription(form.description);
      if (result.suggested_category || result.suggested_priority) {
        setSuggestion(result);
        setForm((f) => ({
          ...f,
          category: result.suggested_category || f.category,
          priority: result.suggested_priority || f.priority,
        }));
      }
    } catch {
      // graceful degradation — LLM failure doesn't block submission
    } finally {
      setClassifying(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);
    if (!form.title || !form.description || !form.category || !form.priority) {
      setError("All fields are required.");
      return;
    }
    setSubmitting(true);
    try {
      const ticket = await createTicket(form);
      setSuccess(true);
      setSuggestion(null);
      setForm({ title: "", description: "", category: "", priority: "" });
      setTimeout(() => setSuccess(false), 3000);
      onSuccess(ticket);
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="card">
      <h2>Submit a Support Ticket</h2>
      {success && <div className="alert alert-success">✓ Ticket submitted successfully!</div>}
      {error && <div className="alert alert-error">{error}</div>}

      <form onSubmit={handleSubmit}>
        <div className="form-group">
          <label>Title *</label>
          <input
            name="title"
            value={form.title}
            onChange={handleChange}
            maxLength={200}
            placeholder="Brief summary of your issue"
            required
          />
          <small>{form.title.length}/200</small>
        </div>

        <div className="form-group">
          <label>Description *</label>
          <textarea
            name="description"
            value={form.description}
            onChange={handleChange}
            onBlur={handleDescriptionBlur}
            rows={5}
            placeholder="Describe your issue in detail. When you finish typing, AI will suggest a category and priority."
            required
          />
          {classifying && (
            <div className="classifying-badge">
              <span className="spinner" /> AI is analysing your description…
            </div>
          )}
          {suggestion && !classifying && (
            <div className="suggestion-badge">
              ✨ AI suggested <strong>{suggestion.suggested_category}</strong> /{" "}
              <strong>{suggestion.suggested_priority}</strong> — feel free to change below
            </div>
          )}
        </div>

        <div className="form-row">
          <div className="form-group">
            <label>Category *</label>
            <select name="category" value={form.category} onChange={handleChange} required>
              <option value="">Select category…</option>
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c.charAt(0).toUpperCase() + c.slice(1)}
                </option>
              ))}
            </select>
          </div>

          <div className="form-group">
            <label>Priority *</label>
            <select name="priority" value={form.priority} onChange={handleChange} required>
              <option value="">Select priority…</option>
              {PRIORITIES.map((p) => (
                <option key={p} value={p}>
                  {p.charAt(0).toUpperCase() + p.slice(1)}
                </option>
              ))}
            </select>
          </div>
        </div>

        <button type="submit" className="btn btn-primary" disabled={submitting || classifying}>
          {submitting ? "Submitting…" : "Submit Ticket"}
        </button>
      </form>
    </div>
  );
}
