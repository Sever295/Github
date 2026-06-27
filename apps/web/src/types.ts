export type TradeSide = "BUY" | "SELL";

export interface UserSession {
  user: {
    id: string;
    username?: string | null;
    firstName?: string | null;
    lastName?: string | null;
    photoUrl?: string | null;
  };
  portfolio: {
    id: string;
    name: string;
    startCapital: number;
    currentValue: number;
  };
  startParam?: string;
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

export interface Position {
  id: string;
  ticker: string;
  quantity: number;
  entryPrice: number;
  currentPrice: number;
  marketValue: number;
  pnl: number;
  pnlPercent: number;
  updatedAt: string;
}

export interface Trade {
  id: string;
  ticker: string;
  side: TradeSide;
  quantity: number;
  price: number;
  timestamp: string;
}

export interface Portfolio {
  id: string;
  userId: string;
  name: string;
  startCapital: number;
  cash: number;
  currentValue: number;
  totalPnl: number;
  totalPnlPercent: number;
  positions: Position[];
  trades: Trade[];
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

export interface PortfolioPoint {
  date: string;
  value: number;
}
