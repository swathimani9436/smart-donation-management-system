# SDMS Frontend

React + Vite + Tailwind CSS frontend for the Smart Donation Management
System, built against the real backend API contract (dual response
envelope: flat for auth/donations/needs/matches/admin, nested
`{success, message, data, meta}` for beneficiaries/allocations).

## Setup

```bash
npm install
cp .env.example .env
# edit .env if your backend runs on a different port/host
npm run dev
```

Make sure your backend is running first (default expected at
`http://localhost:5000/api`) and that CORS on the backend's `CLIENT_URL`
matches wherever this frontend runs (default `http://localhost:5173`).

## Structure

- `src/api/` — one module per backend resource (auth, donations, needs,
  matches, beneficiaries, allocations, uploads, admin), all going
  through `client.js` (axios + JWT interceptor) and `normalize.js`
  (reconciles the two real response shapes into one consistent
  `{success, message, payload, meta}` interface)
- `src/context/` — AuthContext (login/register/logout, persisted to
  localStorage) and ToastContext (global notifications)
- `src/components/layout/` — ProtectedRoute (role-based route guard),
  DashboardLayout (sidebar shell)
- `src/components/ui/` — Badge, ScoreBar (explainable scoring bar used
  for matching/allocation breakdowns), Modal, Feedback (spinner/empty
  state)
- `src/pages/` — auth pages, and donor/ngo/admin dashboards

## Build

```bash
npm run build
```

Output goes to `dist/`, ready to deploy to Vercel/Netlify.
