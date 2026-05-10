# FLOW

A premium, developer-first frontend for a distributed workflow orchestration engine — combining the power of Temporal, n8n, and Airflow with a modern, minimal UI.

## Features

- **Visual DAG Builder** — Drag-and-drop workflow editor powered by React Flow with custom nodes (Webhook, Cron, HTTP, Condition, Notification).
- **Real-time Execution Monitor** — Node-by-node timeline, live log viewer, and execution metadata.
- **Dashboard** — Animated stat cards and execution activity charts (Recharts).
- **Workflow Management** — Create, run, pause, and kill workflows.
- **Auth & Settings** — Split-screen login with animated DAG previews and workspace settings.
- **Design System** — Custom dark theme using `oklch` color tokens, glassmorphism utilities, and motion primitives.

## Tech Stack

- **Framework**: TanStack Start v1 (React 19, SSR/SSG)
- **Build Tool**: Vite 7
- **Styling**: Tailwind CSS v4 with semantic design tokens
- **UI Primitives**: shadcn/ui + Radix
- **Routing**: TanStack Router (file-based)
- **Data**: TanStack Query
- **Graphs**: React Flow + Recharts
- **Animation**: Framer Motion
- **Icons**: Lucide

## Project Structure

```
src/
  routes/                   # File-based routes
    index.tsx               # Dashboard
    workflows.tsx           # Workflow list
    workflows.builder.tsx   # Visual DAG builder
    executions.tsx          # Execution list
    executions.$id.tsx      # Execution monitor
    login.tsx               # Auth
    settings.tsx            # Workspace settings
  components/
    flow/                   # AppShell, Sidebar, TopBar, StatusBadge
    builder/                # FlowNode (React Flow custom nodes)
    ui/                     # shadcn primitives
  lib/
    flow/data.ts            # Mock data layer
  styles.css                # Design tokens & utilities
```

## Getting Started

```bash
bun install
bun run dev
```

The app runs at `http://localhost:8080`.

## Environment Configuration

The frontend now reads backend/runtime URLs from env.

1. Use the included `.env` for local defaults, or copy:

```bash
cp .env.example .env.local
```

2. Adjust values as needed:

| Variable                  | Purpose                                     |
| ------------------------- | ------------------------------------------- |
| `VITE_BACKEND_ORIGIN`     | Backend origin URL                          |
| `VITE_API_BASE_URL`       | API base URL used by the centralized client |
| `VITE_BACKEND_HEALTH_URL` | Backend health endpoint                     |
| `VITE_BACKEND_DOCS_URL`   | Backend Swagger/docs URL                    |
| `VITE_WS_BASE_URL`        | WebSocket base URL                          |
| `VITE_REQUEST_TIMEOUT_MS` | Request timeout for API calls               |

All API calls are centralized in `src/lib/api.ts`, and env parsing/defaults are in `src/lib/env.ts`.

## Scripts

- `bun run dev` — Start the dev server
- `bun run build` — Production build
- `bun run preview` — Preview the production build

## Design System

Colors, gradients, shadows, and motion are defined as semantic tokens in `src/styles.css`. Always use tokens (`bg-primary`, `text-muted-foreground`, `shadow-glow`) — never hard-coded colors — to keep theming consistent.

## Routes

| Path                 | Description                       |
| -------------------- | --------------------------------- |
| `/`                  | Dashboard with stats and activity |
| `/workflows`         | Workflow listing                  |
| `/workflows/builder` | Visual DAG builder                |
| `/executions`        | Execution history                 |
| `/executions/$id`    | Live execution monitor            |
| `/login`             | Authentication                    |
| `/settings`          | Workspace settings                |

## License

MIT
