# ServiceHub — IT Help Desk Backend API

REST API for the ServiceHub IT Help Desk application.
**Stack:** Node.js 18+ · Express 4 · SQLite (sql.js) · JWT · bcrypt

---

## Quick Start

```bash
# 1. Install dependencies
cd it-helpdesk-backend
npm install

# 2. Seed the database with demo users and tickets
npm run seed

# 3. Start the dev server (auto-restarts on file change)
npm run dev

# API is now live at http://localhost:4000
```

---

## Environment Variables (`.env`)

| Variable         | Default                          | Description                  |
|------------------|----------------------------------|------------------------------|
| `PORT`           | `4000`                           | Server port                  |
| `JWT_SECRET`     | `servicehub_super_secret_...`    | **Change in production!**    |
| `JWT_EXPIRES_IN` | `24h`                            | Token lifetime               |
| `FRONTEND_URL`   | `http://localhost:5173`          | CORS allowed origin          |
| `NODE_ENV`       | `development`                    | Enables verbose errors       |

---

## Demo Credentials

After running `npm run seed`:

| Role          | Email                     | Password   | Workspace               |
|---------------|---------------------------|------------|-------------------------|
| Employee      | `maya.chen@acme.com`      | `demo1234` | `acme.servicehub.com`   |
| IT Engineer   | `alex@acme.com`           | `demo1234` | `acme.servicehub.com`   |

All other seeded users also use `demo1234`.

---

## API Reference

### Auth

| Method | Endpoint          | Auth     | Description              |
|--------|-------------------|----------|--------------------------|
| POST   | `/api/auth/login` | —        | Login, returns JWT token |
| GET    | `/api/auth/me`    | Bearer   | Current user profile     |

**Login request body:**
```json
{
  "email": "maya.chen@acme.com",
  "password": "demo1234",
  "workspace": "acme.servicehub.com"
}
```

**Login response:**
```json
{
  "token": "<jwt>",
  "user": { "id": "...", "name": "Maya Chen", "role": "employee", "workspace": "acme.servicehub.com" }
}
```

---

### Tickets

All ticket endpoints require `Authorization: Bearer <token>`.

| Method | Endpoint                       | Role    | Description                        |
|--------|--------------------------------|---------|------------------------------------|
| GET    | `/api/tickets`                 | Both    | List tickets (employees see own)   |
| POST   | `/api/tickets`                 | Both    | Create new ticket                  |
| GET    | `/api/tickets/:id`             | Both    | Get single ticket                  |
| PATCH  | `/api/tickets/:id`             | Both    | Update ticket fields               |
| DELETE | `/api/tickets/:id`             | Admin   | Delete ticket                      |
| PATCH  | `/api/tickets/:id/assign`      | Admin   | Assign engineer                    |
| PATCH  | `/api/tickets/:id/status`      | Admin   | Move Kanban column                 |
| GET    | `/api/tickets/:id/comments`    | Both    | List comments                      |
| POST   | `/api/tickets/:id/comments`    | Both    | Add comment                        |

**Query params for GET /api/tickets:**
- `status` — `Backlog | Assigned | In Review | Closed`
- `priority` — `High | Medium | Low`
- `category` — `Network | Hardware | Software | Security | Setup | Other`
- `search` — searches ticket ID and title
- `assignee` — filter by engineer user ID

**Create ticket body:**
```json
{
  "title": "VPN not connecting",
  "description": "Detailed description here",
  "category": "Network",
  "priority": "High"
}
```

**Assign engineer:**
```json
{ "assignee_id": "<user-id>" }
```

**Change status:**
```json
{ "status": "In Review" }
```

---

### Users

| Method | Endpoint               | Role    | Description              |
|--------|------------------------|---------|--------------------------|
| GET    | `/api/users/engineers` | Admin   | List IT engineers + load |
| GET    | `/api/users/:id`       | Both    | User profile + stats     |

---

### Analytics

| Method | Endpoint               | Role    | Description              |
|--------|------------------------|---------|--------------------------|
| GET    | `/api/analytics/kpis`  | Admin   | Dashboard KPI numbers    |
| GET    | `/api/analytics/board` | Admin   | Kanban column counts     |

**KPI response:**
```json
{
  "kpis": {
    "open_tickets": 7,
    "total_tickets": 8,
    "sla_breaches": 0,
    "sla_risk": 2,
    "avg_resolution_h": 2.4,
    "active_engineers": 2,
    "resolved_today": 1
  }
}
```

---

## Project Structure

```
it-helpdesk-backend/
├── .env                      ← Environment config
├── package.json
├── data/
│   └── servicehub.db         ← SQLite file (auto-created)
└── src/
    ├── server.js             ← Express app entry point
    ├── db/
    │   ├── database.js       ← sql.js wrapper (run/get/all)
    │   └── seed.js           ← Demo data seeder
    ├── middleware/
    │   ├── auth.js           ← JWT verify + role guard
    │   └── errorHandler.js   ← 404 + global error handler
    └── routes/
        ├── auth.js           ← Login, /me
        ├── tickets.js        ← Full CRUD + assign + comments
        ├── users.js          ← Engineers list, profiles
        └── analytics.js      ← KPIs, board counts
```

---

## Running Both Frontend & Backend

```bash
# Terminal 1 — Backend
cd it-helpdesk-backend
npm run dev           # http://localhost:4000

# Terminal 2 — Frontend
cd it-helpdesk
npm install
npm run dev           # http://localhost:5173
```

Then open `http://localhost:5173` in your browser.

---

## Connecting Frontend to Backend

In your frontend, create `src/lib/api.js`:

```js
const BASE = 'http://localhost:4000/api'

export async function login(email, password, workspace) {
  const res = await fetch(`${BASE}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password, workspace }),
  })
  return res.json()  // { token, user }
}

export function apiFetch(path, token, options = {}) {
  return fetch(`${BASE}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
      ...options.headers,
    },
  }).then(r => r.json())
}
```

Usage:
```js
// Employee raises a ticket
await apiFetch('/tickets', token, {
  method: 'POST',
  body: JSON.stringify({ title, description, category, priority }),
})

// Admin moves ticket on Kanban
await apiFetch(`/tickets/${id}/status`, adminToken, {
  method: 'PATCH',
  body: JSON.stringify({ status: 'In Review' }),
})
```
