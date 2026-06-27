# TradeStudio

Telegram paper-trading competition MVP: Node.js API + PostgreSQL backend, Telegram bot webhook, and a React/TypeScript Mini App.

## Features

- Bot commands: `/start`, `/leaderboard`, `/portfolio`, `/trade`, `/help`
- Telegram Mini App initData validation on `POST /api/user/init`
- Paper portfolio with $100K virtual start capital
- BUY/SELL order flow with 0% commission
- Live Finnhub quotes/candles when `FINNHUB_API_KEY` is configured
- Deterministic demo market data fallback for local development
- Portfolio P&L, positions, last 20 trades, and 30-day value chart
- Daily/weekly/monthly leaderboard UI with Top ROI, Most Trades, Biggest Gainer, Biggest Loser filters
- Daily batch hooks for portfolio snapshots and leaderboard cache

## Stack

- Backend: Express, TypeScript, PostgreSQL (`pg`), node-cron
- Frontend: React, Vite, TypeScript, TradingView Lightweight Charts
- Integrations: Telegram Bot API, Telegram Web Apps, Finnhub

## Local setup

```bash
npm install
cp .env.example .env
# edit DATABASE_URL / TELEGRAM_BOT_TOKEN / FINNHUB_API_KEY as needed
npm run db:migrate
npm run dev
```

API runs on `http://localhost:4000`; Mini App runs on `http://localhost:5173`.

Without `TELEGRAM_BOT_TOKEN` and `FINNHUB_API_KEY`, the app uses a development demo Telegram user and mock market data.

## Environment

See `.env.example`.

- `DATABASE_URL` - PostgreSQL connection string
- `TELEGRAM_BOT_TOKEN` - bot token used to validate Mini App `initData` and send messages
- `TELEGRAM_WEBAPP_URL` - public Mini App URL used in bot buttons
- `FINNHUB_API_KEY` - optional live quote/candle source
- `DAILY_DIGEST_ENABLED` - enables digest logging hook for the daily batch

## API

- `POST /api/user/init`
- `GET /api/portfolio/:portfolioId`
- `GET /api/leaderboard?period=daily&category=top_roi&limit=50`
- `POST /api/trade`
- `GET /api/price/:ticker`
- `GET /api/chart/:ticker?interval=1h&limit=100`
- `GET /api/portfolio-chart/:portfolioId?days=30`
- `GET /api/search?query=AAPL`

Telegram webhook endpoint:

- `POST /telegram/webhook`

## Production notes

1. Run migrations against PostgreSQL.
2. Host the Mini App at `https://your-domain/app` or another HTTPS path and set `TELEGRAM_WEBAPP_URL`.
3. Configure the bot webhook with Telegram Bot API `setWebhook`.
4. Configure the bot menu button to open the Mini App.
5. Add `FINNHUB_API_KEY` for real market prices.