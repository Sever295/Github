import type { Asset } from "../types.js";

export const assets: Asset[] = [
  { ticker: "AAPL", finnhubSymbol: "AAPL", name: "Apple Inc.", type: "stock", currency: "USD", basePrice: 205 },
  { ticker: "NVDA", finnhubSymbol: "NVDA", name: "NVIDIA Corporation", type: "stock", currency: "USD", basePrice: 128 },
  { ticker: "TSLA", finnhubSymbol: "TSLA", name: "Tesla Inc.", type: "stock", currency: "USD", basePrice: 184 },
  { ticker: "MSFT", finnhubSymbol: "MSFT", name: "Microsoft Corporation", type: "stock", currency: "USD", basePrice: 452 },
  { ticker: "GOOGL", finnhubSymbol: "GOOGL", name: "Alphabet Inc.", type: "stock", currency: "USD", basePrice: 173 },
  { ticker: "AMZN", finnhubSymbol: "AMZN", name: "Amazon.com Inc.", type: "stock", currency: "USD", basePrice: 187 },
  { ticker: "META", finnhubSymbol: "META", name: "Meta Platforms Inc.", type: "stock", currency: "USD", basePrice: 504 },
  { ticker: "BTC", finnhubSymbol: "BINANCE:BTCUSDT", name: "Bitcoin", type: "crypto", currency: "USD", basePrice: 66000 },
  { ticker: "ETH", finnhubSymbol: "BINANCE:ETHUSDT", name: "Ethereum", type: "crypto", currency: "USD", basePrice: 3400 },
  { ticker: "SOL", finnhubSymbol: "BINANCE:SOLUSDT", name: "Solana", type: "crypto", currency: "USD", basePrice: 145 },
  { ticker: "TON", finnhubSymbol: "BINANCE:TONUSDT", name: "Toncoin", type: "crypto", currency: "USD", basePrice: 6.2 },
  { ticker: "EURUSD", finnhubSymbol: "OANDA:EUR_USD", name: "Euro / US Dollar", type: "forex", currency: "USD", basePrice: 1.08 }
];

export function findAsset(ticker: string) {
  return assets.find((asset) => asset.ticker === ticker.toUpperCase());
}

export function searchAssets(query: string) {
  const normalized = query.trim().toLowerCase();
  if (!normalized) {
    return assets.slice(0, 8);
  }

  return assets.filter(
    (asset) =>
      asset.ticker.toLowerCase().includes(normalized) ||
      asset.name.toLowerCase().includes(normalized) ||
      asset.type.includes(normalized)
  );
}
