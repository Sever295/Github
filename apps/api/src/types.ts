export type TradeSide = "BUY" | "SELL";

export interface TelegramUser {
  id: number;
  username?: string;
  first_name?: string;
  last_name?: string;
  photo_url?: string;
}

export interface Asset {
  ticker: string;
  finnhubSymbol: string;
  name: string;
  type: "stock" | "crypto" | "forex";
  currency: string;
  basePrice: number;
}

export interface Quote {
  ticker: string;
  price: number;
  change: number;
  changePercent: number;
  updatedAt: string;
}

export interface Candle {
  time: number;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
}

export interface LeaderboardEntry {
  userId: string;
  username: string;
  portfolioId: string;
  portfolioName: string;
  rank: number;
  roi: number;
  currentValue: number;
  tradeCount: number;
  biggestMove: number;
}
