# NTTV Web

React + TypeScript + Vite + Tailwind CSS frontend for the NTTV ticketing system
([nttv_api](https://github.com/AvesekShrestha/nttv_api)).

## Backend services

| Service        | Branch                 | Default port | Paths handled under `/api/v1`             |
| -------------- | ---------------------- | ------------ | ----------------------------------------- |
| authentication | `feature/ticket`       | 8002         | `/auth`, `/user`, `/team`, `/category`    |
| ticket         | `feature/ticket`       | 8001         | `/ticket`, `/assignment`                  |
| notification   | `feature/notification` | 8000         | `/notifications` (REST + websocket `/ws`) |

The `analytics` service is still an empty stub on the backend, so the dashboards
compute their figures from the ticket/user/team/category APIs.

The ticket service's `ORGANIZATION_SERVICE_URL` must point at the authentication
service (e.g. `http://localhost:8002`).

## Running locally

```bash
pnpm install
cp .env.example .env   # optional: only needed to change service ports
pnpm dev               # http://localhost:5173
```

In development the browser only talks to `http://localhost:5173`. The Vite dev
server proxies each `/api/v1/*` path to the right microservice (see
`vite.config.ts`), so there are no CORS or refresh-cookie path problems.
Service locations are configured with `AUTH_SERVICE_URL`, `TICKET_SERVICE_URL`
and `NOTIFICATION_SERVICE_URL` in `.env`.

> **Port 8000 conflict:** if another program (e.g. Splunk) already uses port
> 8000, start the notification service on a free port
> (`uv run uvicorn src.main:app --reload --port 8003`) and set
> `NOTIFICATION_SERVICE_URL=http://localhost:8003` in `.env`.

To call the services directly instead (e.g. behind a gateway in production), set
`VITE_AUTH_API_URL`, `VITE_TICKET_API_URL`, `VITE_NOTIFICATION_API_URL` and
`VITE_NOTIFICATION_WS_URL` (see `.env.example`).

## Features by role

- **Customer / Staff:** register (with email OTP verification), create tickets,
  track their own tickets.
- **Agent:** Ticket Center (team queue), acknowledge to claim, forward to a
  same-level team, escalate to a higher-level team, complete.
- **Supervisor:** organisation-wide ticket overview, forwarded/escalated views, teams.
- **Admin:** everything above plus users, teams (members) and categories management.
- **Everyone:** realtime notification inbox (websocket), unread badge and toasts.

## Scripts

- `pnpm dev`: start the dev server
- `pnpm build`: type-check and build for production
- `pnpm lint`: run ESLint
