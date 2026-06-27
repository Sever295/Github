import { config } from "../config.js";
import type { Candle, Quote } from "../types.js";
import { findAsset } from "./assets.js";

const intervalResolution: Record<string, string> = {
  "1m": "1",
  "5m": "5",
  "1h": "60",
  "1d": "D"
};

const intervalSeconds: Record<string, number> = {
  "1m": 60,
  "5m": 300,
  "1h": 3600,
  "1d": 86400
};

export async function getQuote(ticker: string): Promise<Quote> {
  const asset = findAsset(ticker);
  if (!asset) {
    throw new Error(`Unsupported ticker ${ticker}`);
  }

  if (config.FINNHUB_API_KEY) {
    try {
      const url = new URL("https://finnhub.io/api/v1/quote");
      url.searchParams.set("symbol", asset.finnhubSymbol);
      url.searchParams.set("token", config.FINNHUB_API_KEY);
      const response = await fetch(url);
      if (response.ok) {
        const data = (await response.json()) as { c?: number; d?: number; dp?: number };
        if (data.c && data.c > 0) {
          return {
            ticker: asset.ticker,
            price: roundPrice(data.c),
            change: roundPrice(data.d ?? 0),
            changePercent: roundPercent(data.dp ?? 0),
            updatedAt: new Date().toISOString()
          };
        }
      }
    } catch (error) {
      console.warn(`Finnhub quote failed for ${asset.ticker}; using demo price`, error);
    }
  }

  return getDemoQuote(asset.ticker);
}

export async function getCandles(ticker: string, interval = "1h", limit = 100): Promise<Candle[]> {
  const asset = findAsset(ticker);
  if (!asset) {
    throw new Error(`Unsupported ticker ${ticker}`);
  }

  const resolution = intervalResolution[interval] ?? "60";
  const seconds = intervalSeconds[interval] ?? 3600;
  const to = Math.floor(Date.now() / 1000);
  const from = to - seconds * Math.min(Math.max(limit, 10), 500);

  if (config.FINNHUB_API_KEY) {
    try {
      const path = asset.type === "stock" ? "stock/candle" : asset.type === "forex" ? "forex/candle" : "crypto/candle";
      const url = new URL(`https://finnhub.io/api/v1/${path}`);
      url.searchParams.set("symbol", asset.finnhubSymbol);
      url.searchParams.set("resolution", resolution);
      url.searchParams.set("from", String(from));
      url.searchParams.set("to", String(to));
      url.searchParams.set("token", config.FINNHUB_API_KEY);
      const response = await fetch(url);
      if (response.ok) {
        const data = (await response.json()) as {
          s?: string;
          t?: number[];
          o?: number[];
          h?: number[];
          l?: number[];
          c?: number[];
          v?: number[];
        };
        if (data.s === "ok" && data.t?.length) {
          return data.t.map((time, index) => ({
            time,
            open: roundPrice(data.o?.[index] ?? 0),
            high: roundPrice(data.h?.[index] ?? 0),
            low: roundPrice(data.l?.[index] ?? 0),
            close: roundPrice(data.c?.[index] ?? 0),
            volume: roundPrice(data.v?.[index] ?? 0)
          }));
        }
      }
    } catch (error) {
      console.warn(`Finnhub candles failed for ${asset.ticker}; using demo candles`, error);
    }
  }

  return getDemoCandles(asset.ticker, interval, limit);
}

function getDemoQuote(ticker: string): Quote {
  const asset = findAsset(ticker);
  if (!asset) {
    throw new Error(`Unsupported ticker ${ticker}`);
  }

  const wave = Math.sin(Date.now() / 900000 + tickerSeed(asset.ticker)) * 0.025;
  const price = roundPrice(asset.basePrice * (1 + wave));
  return {
    ticker: asset.ticker,
    price,
    change: roundPrice(asset.basePrice * wave),
    changePercent: roundPercent(wave * 100),
    updatedAt: new Date().toISOString()
  };
}

function getDemoCandles(ticker: string, interval: string, limit: number): Candle[] {
  const asset = findAsset(ticker);
  if (!asset) {
    throw new Error(`Unsupported ticker ${ticker}`);
  }

  const seconds = intervalSeconds[interval] ?? 3600;
  const count = Math.min(Math.max(limit, 20), 300);
  const now = Math.floor(Date.now() / 1000);
  let previous = asset.basePrice * (1 + Math.sin(tickerSeed(asset.ticker)) * 0.02);

  return Array.from({ length: count }, (_, index) => {
    const time = now - (count - index - 1) * seconds;
    const drift = Math.sin(index / 7 + tickerSeed(asset.ticker)) * 0.006;
    const open = previous;
    const close = open * (1 + drift);
    const high = Math.max(open, close) * (1 + 0.004 + Math.abs(drift) / 3);
    const low = Math.min(open, close) * (1 - 0.004 - Math.abs(drift) / 3);
    previous = close;
    return {
      time,
      open: roundPrice(open),
      high: roundPrice(high),
      low: roundPrice(low),
      close: roundPrice(close),
      volume: Math.round(100000 + Math.abs(Math.sin(index)) * 900000)
    };
  });
}

function tickerSeed(ticker: string) {
  return ticker.split("").reduce((sum, char) => sum + char.charCodeAt(0), 0);
}

function roundPrice(value: number) {
  return Number(value.toFixed(value > 1000 ? 2 : 4));
}

function roundPercent(value: number) {
  return Number(value.toFixed(2));
}
