# Portfolio Analyzer 📊

Centralize all your investments across multiple brokers in one dashboard. Buys, sells and dividends are added manually, prices and exchange rates are fetched for you, and the app computes your portfolio value, performance and income over time.

## ✨ Features

### 📈 Assets & performance
- Track every position with ticker, units, buy value, current value and benefit
- Historic portfolio chart with 1W / 1M / 1Y / YTD / MAX ranges, showing performance rate or total amount vs. invested amount
- Allocation breakdowns by sector, country, risk and custom tags
- Top movers and per-asset sparklines
- Filter assets by name/ticker, country and sector

### 🛒 Buys & sells
- Register purchases with date, units, price, fees and currency, including dividend reinvestments
- Register sales with acquisition value, fees and realized benefit
- Search operations by ticker or name, and filter sells by year
- Invested-per-month chart

### 💸 Dividends
- Log dividends per ticker with gross amount, taxes and currency
- Dividend KPIs: per month/year, per ticker, yield on cost
- Tax report exporter for your yearly declaration

### 🔐 Privacy & currencies
- Private mode masks every amount (`**** €`) so you can share your screen safely
- Multi-currency support (EUR, USD, GBP…) with automatic exchange-rate conversion to your main currency
- Google sign-in

## 🖼️ Screenshots

| Sign up | Top movers | Allocation by region |
| --- | --- | --- |
| <img src="screenshots/sign-up.png" width="260" alt="Sign up with Google" /> | <img src="screenshots/top-movers.png" width="260" alt="Top gainers and losers" /> | <img src="screenshots/allocation-region.png" width="260" alt="Total asset value by region" /> |

| Allocation by sector | Buys | Dividends |
| --- | --- | --- |
| <img src="screenshots/allocation-sector.png" width="260" alt="Total asset value by sector" /> | <img src="screenshots/buys.png" width="260" alt="Buys table" /> | <img src="screenshots/dividends.png" width="260" alt="Dividends breakdown" /> |

Dividend events calendar:

<img src="screenshots/events-calendar.png" width="320" alt="Dividend events calendar" />

Investments and assets management:

![Investments and assets](screenshots/screen1.png)

Allocation by risk and by tag:

![Allocation by risk and tag](screenshots/screen3.png)

## 🧑‍💻 For developers

### Tech stack

| Layer | Technology |
| --- | --- |
| Frontend | React 18 + TypeScript + Vite |
| State | Zustand |
| UI | Tailwind CSS + Tremor |
| Backend | Go (gorilla/mux), deployable as AWS Lambda |
| Database | SQLite / Turso (libSQL) via GORM |
| Auth | Google OAuth + JWT |

### Repository layout

```
portfolio-analyzer/
├── web-app/        # React frontend
│   └── src/
│       ├── features/   # assets, buys, sells, dividends, dashboard
│       ├── store/      # Zustand stores (assets, buys, sells, dividends, settings, user)
│       ├── services/   # API clients
│       └── components/ # shared UI (charts, tables, pagination…)
├── server/         # Go backend
│   ├── cmd/            # api + scheduled tasks (ticker cache, value computation, exchange rates)
│   └── internal/       # assets, buys, sells, dividends, tickers, auth, domain…
└── screenshots/
```

### Running the frontend

Prerequisites: Node.js and [pnpm](https://pnpm.io/).

```bash
cd web-app
pnpm install
pnpm dev
```

The dev server reads `web-app/.env.development`:

| Variable | Description |
| --- | --- |
| `VITE_SERVER_URL` | Base URL of the Go API (default `http://localhost:8080`) |
| `VITE_TICKER_URL` | Base URL of the ticker price service |

Other scripts:

```bash
pnpm build     # type-check (tsc) and build for production
pnpm lint      # ESLint with autofix
pnpm preview   # preview the production build
```

### Running the backend

Prerequisites: Go 1.22+.

```bash
cd server
go run ./cmd/api
```

Scheduled background tasks live in `server/cmd/`:

- `cache_tickers_task` — refreshes cached ticker data
- `compute_value_task` — snapshots the portfolio value for the historic chart
- `exchange_rates_task` — refreshes currency exchange rates

See `server/Makefile` and `server/Dockerfile` for build and deployment helpers, and `server/infrastructure/` for the deployment setup.

### Contributing

1. Fork the repo and create a feature branch from `main`
2. Make your change, keeping the existing code style (Prettier + ESLint on the frontend, `gofmt` on the backend)
3. Verify the frontend builds with `pnpm build`
4. Open a pull request describing what changed and why
