# RevenuePilot 🚀

**A mobile-friendly growth workspace for small businesses, freelancers and agencies.** RevenuePilot brings a lightweight sales pipeline, lead management, follow-up tasks, business analytics and an AI content drafting workspace together.

> This repository is an original implementation. It is not affiliated with or a clone of any proprietary CRM. The current frontend runs in demo mode with browser-local persistence; the FastAPI service provides a separate SQLite-backed API foundation.

## Why this product?

Indian small businesses increasingly use digital tools but often have fragmented workflows across spreadsheets, messaging and marketing tools. RevenuePilot focuses on a practical wedge: capture every lead, keep follow-ups visible and make customer-facing content easier to prepare. See [Market notes](docs/MARKET-RESEARCH.md).

## Features

- Responsive dashboard with revenue and pipeline overview.
- Lead CRM: create, search, filter and remove leads; track stage, source and potential value.
- Follow-up task list with completion tracking.
- AI Studio interface for channel-aware content drafts (local demo template until an AI provider is configured).
- Analytics for pipeline value, closed revenue, win rate and stage distribution.
- Browser-local demo data, so the UI works without an account or backend.
- FastAPI + SQLAlchemy API starter with SQLite persistence for leads and tasks.
- PWA manifest for installable mobile-web experience.

## Quick start: frontend

Requirements: Node.js 20+ and npm.

```bash
npm install
npm run dev
```

Open the local URL printed by Vite (usually `http://localhost:5173`). The dashboard is preloaded with sample data. Changes persist in your browser's local storage.

## Start the API

```bash
cd backend
python -m venv .venv
# macOS/Linux
source .venv/bin/activate
# Windows PowerShell: .venv\\Scripts\\Activate.ps1
pip install -r requirements.txt
uvicorn main:app --reload
```

API docs: `http://localhost:8000/docs`  
Health check: `http://localhost:8000/health`

### API routes

| Method | Route | Purpose |
|---|---|---|
| GET | `/api/leads` | List, filter and search leads |
| POST | `/api/leads` | Create a lead |
| PATCH | `/api/leads/{id}` | Update a lead |
| DELETE | `/api/leads/{id}` | Delete a lead |
| GET | `/api/tasks` | List tasks |
| POST | `/api/tasks` | Create a task |
| PATCH | `/api/tasks/{id}` | Update a task |
| DELETE | `/api/tasks/{id}` | Delete a task |

## Docker API

```bash
cd backend
docker build -t revenuepilot-api .
docker run --rm -p 8000:8000 -v "$PWD/data:/app/data" revenuepilot-api
```

For persistent Docker data, set `DATABASE_URL=sqlite:////app/data/revenuepilot.db`.

## Product architecture

```text
Mobile / Desktop Browser (React + Vite)
          │
          ├── Demo mode: localStorage (works immediately)
          │
          └── API mode (integration point)
                    │
              FastAPI REST API
                    │
              SQLAlchemy ORM
                    │
                SQLite / PostgreSQL
```

## Security and production readiness

This is a functional starter, not yet a production SaaS. Before onboarding real customers, implement tenant-aware authentication and authorization, rate limiting, audit logs, encrypted secrets, backups, request validation, privacy/retention controls, automated tests, monitoring and a managed PostgreSQL deployment. Do not store customer credentials or API keys in the browser. The current frontend uses local demo state and does not yet authenticate users or call the API automatically.

## Roadmap

- [x] Responsive dashboard and navigation
- [x] Lead capture and local CRM workflow
- [x] Tasks and follow-up checklist
- [x] Pipeline analytics
- [x] AI Studio interface with local draft fallback
- [x] FastAPI CRUD foundation
- [ ] Tenant-aware authentication and team roles
- [ ] Connect frontend to API and PostgreSQL
- [ ] Secure AI provider integration and usage limits
- [ ] WhatsApp Business Platform integration with opt-in and approved templates
- [ ] Email sequences, reminders and integrations
- [ ] Billing, subscriptions and usage metering
- [ ] Automated tests, CI and deployment

## Contributing

Issues and pull requests are welcome. See [CONTRIBUTING.md](CONTRIBUTING.md).

## License

MIT. See [LICENSE](LICENSE).
