# Support Ticket System

A full-stack support ticket system with AI-powered triage using Claude (Anthropic).

## Tech Stack

- **Backend**: Django 4.2 + Django REST Framework + PostgreSQL
- **Frontend**: React 18
- **LLM**: Anthropic Claude 3.5 Haiku (`claude-3-5-haiku-20241022`)
- **Infrastructure**: Docker + Docker Compose

## Quick Start

### Prerequisites

- Docker and Docker Compose installed
- An Anthropic API key ([get one here](https://console.anthropic.com/))

### Run the App

```bash
# Clone / unzip the project
cd support-tickets

# Provide your Anthropic API key and start everything
LLM_API_KEY=your_anthropic_key_here docker-compose up --build
```

Then open **http://localhost:3000** in your browser.

> The app works without an API key — the LLM classification feature will be disabled, but ticket submission and all other features remain functional.

---

## Architecture

```
┌─────────────┐     ┌──────────────────┐     ┌─────────────┐
│  React (3000)│────▶│  Django (8000)   │────▶│  PostgreSQL │
│             │     │  REST API        │     │  (5432)     │
└─────────────┘     │  LLM classify    │     └─────────────┘
                    └──────┬───────────┘
                           │
                           ▼
                    ┌─────────────┐
                    │  Anthropic  │
                    │  Claude API │
                    └─────────────┘
```

## API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| `POST` | `/api/tickets/` | Create ticket (201) |
| `GET` | `/api/tickets/` | List tickets, supports `?category=`, `?priority=`, `?status=`, `?search=` |
| `PATCH` | `/api/tickets/<id>/` | Update ticket (status, category, priority) |
| `GET` | `/api/tickets/stats/` | Aggregated statistics |
| `POST` | `/api/tickets/classify/` | LLM classification of description |

## LLM Integration

**Why Claude Haiku?**
- Fastest response time in the Claude family (~200-400ms) — essential for a good UX when classifying on description blur
- Cheapest per-token cost, appropriate for high-frequency classification calls
- Reliable structured JSON output with minimal prompt engineering required
- The same Anthropic SDK used throughout means one consistent dependency

**Prompt Design**

The classify prompt (`backend/tickets/llm.py`) gives the model:
1. Clear output format — JSON only, no markdown, no explanation
2. Priority rubric — explicit criteria mapping urgency signals to severity levels
3. Category rubric — clear separation between billing, technical, account, general

**Error Handling**

All LLM failures are caught at the `classify_ticket()` function level. The endpoint always returns HTTP 200, and the frontend checks for `null` values to detect LLM unavailability without blocking ticket submission.

## Design Decisions

- **Classify on blur, not keystroke** — avoids spamming the API while the user types; waits for a natural pause in input
- **DB-level aggregation** — `StatsView` uses Django ORM `Count` + `annotate` exclusively; no Python-level loops
- **Migrations pre-written** — the initial migration is committed so `migrate --noinput` works without running `makemigrations` inside the container
- **Graceful degradation** — the full app works with no API key; LLM suggestions are additive, not required
- **Status cycling** — clicking a ticket's status badge advances it through the workflow (open → in_progress → resolved → closed → open) via PATCH, no extra modal needed

## Project Structure

```
support-tickets/
├── backend/
│   ├── core/              # Django project settings + URLs
│   ├── tickets/           # App: models, views, serializers, LLM
│   │   ├── llm.py         # classify_ticket() + prompt
│   │   ├── models.py
│   │   ├── serializers.py
│   │   ├── views.py
│   │   └── urls.py
│   ├── requirements.txt
│   └── Dockerfile
├── frontend/
│   ├── src/
│   │   ├── api.js                    # Fetch wrappers
│   │   ├── App.jsx                   # Root component + refreshKey state
│   │   └── components/
│   │       ├── TicketForm.jsx        # Submission form with AI suggestions
│   │       ├── TicketList.jsx        # Filterable ticket list
│   │       └── StatsDashboard.jsx    # Metrics + breakdown bars
│   └── Dockerfile
├── docker-compose.yml
└── README.md
```
