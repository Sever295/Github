import type { Asset, Candle, LeaderboardEntry, Portfolio, PortfolioPoint, Quote, TradeSide, UserSession } from "../types";

const API_BASE = import.meta.env.VITE_API_BASE_URL ?? "";

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const response = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...(options.headers ?? {})
    }
  });

  if (!response.ok) {
    const error = (await response.json().catch(() => ({}))) as { error?: string };
    throw new Error(error.error ?? `Request failed: ${response.status}`);
  }

  return response.json() as Promise<T>;
}

export function getTelegramInitData() {
  return window.Telegram?.WebApp?.initData ?? "";
}

export function initUser() {
  return request<UserSession>("/api/user/init", {
    method: "POST",
    body: JSON.stringify({ initData: getTelegramInitData() })
  });
}

export function fetchLeaderboard(period: string, category: string, limit = 50) {
  const params = new URLSearchParams({ period, category, limit: String(limit) });
  return request<{ period: string; category: string; entries: LeaderboardEntry[] }>(`/api/leaderboard?${params}`);
}

export function fetchPortfolio(portfolioId: string) {
  return request<Portfolio>(`/api/portfolio/${portfolioId}`);
}

export function fetchPortfolioChart(portfolioId: string, days = 30) {
  return request<{ portfolioId: string; points: PortfolioPoint[] }>(`/api/portfolio-chart/${portfolioId}?days=${days}`);
}

export function searchAssets(queryText: string) {
  return request<{ assets: Asset[] }>(`/api/search?query=${encodeURIComponent(queryText)}`);
}

export function fetchQuote(ticker: string) {
  return request<Quote>(`/api/price/${ticker}`);
}

export function fetchCandles(ticker: string, interval: string) {
  const params = new URLSearchParams({ interval, limit: "120" });
  return request<{ ticker: string; interval: string; candles: Candle[] }>(`/api/chart/${ticker}?${params}`);
}

export function placeTrade(input: { portfolioId: string; ticker: string; side: TradeSide; quantity: number }) {
  return request<Portfolio>("/api/trade", {
    method: "POST",
    body: JSON.stringify(input)
  });
}
