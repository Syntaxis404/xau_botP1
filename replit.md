# XAU Bot Dashboard

A trading bot dashboard for XAUUSD (Gold) that controls and monitors a Python-based algorithmic trading bot connected to MetaTrader 5.

## Run & Operate

- `pnpm --filter @workspace/api-server run dev` — run the API server (port 8080, served at /api)
- `pnpm --filter @workspace/dashboard run dev` — run the dashboard frontend (port 3000)
- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from the OpenAPI spec

## Stack

- pnpm workspaces, Node.js 24, TypeScript 5.9
- Frontend: React + Vite + TailwindCSS v4 + shadcn/ui
- API: Express 5
- Python bot: `python-app/` — MT5 connector, strategies, risk engine, watchdog
- Validation: Zod (`zod/v4`)
- API codegen: Orval (from OpenAPI spec)
- Build: esbuild (CJS bundle)

## Where things live

- `artifacts/dashboard/` — React frontend dashboard
- `artifacts/api-server/` — Express API server that bridges dashboard ↔ Python bot
- `python-app/` — Python trading bot (watchdog, strategies, MT5 connector)
- `python-app/trades/` — JSON state files (bot_control, runtime_state, paper_trades, etc.)
- `lib/api-spec/openapi.yaml` — OpenAPI contract source of truth
- `lib/api-client-react/src/generated/` — generated React Query hooks

## Architecture decisions

- The API server reads/writes JSON files in `python-app/trades/` to communicate with the Python bot — no database needed for state exchange.
- The Python bot runs as a separate process (spawned via `watchdog.py`), managed by the dashboard's Start/Stop controls.
- Bot state is communicated via JSON files in `python-app/trades/` (runtime_state, bot_control, paper_trades, etc.).
- The dashboard polls the API every few seconds to keep state fresh.
- Market data is fetched via `dashboard.py` (Python) and cached for 55 seconds to avoid rate limits.

## Product

- Dashboard to monitor bot health (uptime, crash count, strategy stats)
- Start/stop/pause/emergency-stop controls for the bot
- Real-time paper trading P&L and trade log
- MT5 connection status
- Telegram notification status and test
- Market snapshot (XAUUSD price, spread, session)
- Setup wizard for initial configuration

## User preferences

_Populate as you build — explicit user instructions worth remembering across sessions._

## Gotchas

- `python-app/trades/` JSON files are the communication channel between the Node API and the Python bot — do not delete them.
- The Python bot is started with `python3 watchdog.py` from the `python-app/` directory.
- API server resolves `python-app/` relative to its CWD: `path.resolve(process.cwd(), "../../python-app")` — it must run from `artifacts/api-server/`.
- The dashboard PORT must be in the supported workflow port list (use 3000).

## Pointers

- See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details
