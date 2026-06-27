import { useEffect, useState } from "react";
import { fetchCandles, fetchQuote, placeTrade, searchAssets } from "../api/client";
import { CandlestickChart } from "../components/CandlestickChart";
import type { Asset, Candle, Quote, TradeSide } from "../types";
import { formatMoney, formatPercent } from "../utils";

interface TradingPageProps {
  portfolioId: string;
  onPortfolioUpdated: () => void;
}

const intervals = ["1m", "5m", "1h", "1d"];

export function TradingPage({ portfolioId, onPortfolioUpdated }: TradingPageProps) {
  const [query, setQuery] = useState("AAPL");
  const [assets, setAssets] = useState<Asset[]>([]);
  const [selectedAsset, setSelectedAsset] = useState<Asset | null>(null);
  const [quote, setQuote] = useState<Quote | null>(null);
  const [candles, setCandles] = useState<Candle[]>([]);
  const [interval, setInterval] = useState("1h");
  const [side, setSide] = useState<TradeSide>("BUY");
  const [quantity, setQuantity] = useState("1");
  const [status, setStatus] = useState("");
  const [loadingOrder, setLoadingOrder] = useState(false);

  useEffect(() => {
    searchAssets(query).then((response) => {
      setAssets(response.assets);
      setSelectedAsset((current) => current ?? response.assets[0] ?? null);
    });
  }, [query]);

  useEffect(() => {
    if (!selectedAsset) {
      return;
    }
    setStatus("");
    Promise.all([fetchQuote(selectedAsset.ticker), fetchCandles(selectedAsset.ticker, interval)]).then(
      ([quoteResponse, candlesResponse]) => {
        setQuote(quoteResponse);
        setCandles(candlesResponse.candles);
      }
    );
  }, [selectedAsset, interval]);

  const notional = (Number(quantity) || 0) * (quote?.price ?? 0);

  async function submitOrder() {
    if (!selectedAsset) {
      return;
    }
    setLoadingOrder(true);
    setStatus("");
    try {
      await placeTrade({
        portfolioId,
        ticker: selectedAsset.ticker,
        side,
        quantity: Number(quantity)
      });
      setStatus(`${side} ${quantity} ${selectedAsset.ticker} filled at ${formatMoney(quote?.price ?? 0)}.`);
      onPortfolioUpdated();
    } catch (error) {
      setStatus(error instanceof Error ? error.message : "Order failed");
    } finally {
      setLoadingOrder(false);
    }
  }

  return (
    <section className="screen">
      <div className="section-heading">
        <div>
          <p className="eyebrow">Trading screen</p>
          <h2>Two-tap paper trades</h2>
        </div>
      </div>

      <label className="search-box">
        <span>Search stocks + crypto</span>
        <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="AAPL, BTC, NVDA..." />
      </label>

      <div className="asset-pills">
        {assets.map((asset) => (
          <button
            className={selectedAsset?.ticker === asset.ticker ? "asset-pill asset-pill--active" : "asset-pill"}
            key={asset.ticker}
            onClick={() => setSelectedAsset(asset)}
            type="button"
          >
            <strong>{asset.ticker}</strong>
            <span>{asset.type}</span>
          </button>
        ))}
      </div>

      {selectedAsset && (
        <div className="panel">
          <div className="quote-header">
            <div>
              <p className="eyebrow">{selectedAsset.name}</p>
              <h3>{selectedAsset.ticker}</h3>
            </div>
            {quote && (
              <div className="quote-price">
                <strong>{formatMoney(quote.price)}</strong>
                <span className={quote.changePercent >= 0 ? "positive" : "negative"}>{formatPercent(quote.changePercent)}</span>
              </div>
            )}
          </div>

          <div className="intervals">
            {intervals.map((item) => (
              <button className={interval === item ? "chip chip--active" : "chip"} key={item} onClick={() => setInterval(item)} type="button">
                {item}
              </button>
            ))}
          </div>
          {candles.length ? <CandlestickChart candles={candles} /> : <div className="empty-card">Loading candles...</div>}

          <div className="order-card">
            <div className="side-toggle">
              <button className={side === "BUY" ? "buy active" : "buy"} onClick={() => setSide("BUY")} type="button">
                BUY
              </button>
              <button className={side === "SELL" ? "sell active" : "sell"} onClick={() => setSide("SELL")} type="button">
                SELL
              </button>
            </div>

            <label className="input-label">
              Quantity
              <input min="0" step="0.0001" type="number" value={quantity} onChange={(event) => setQuantity(event.target.value)} />
            </label>
            <div className="order-summary">
              <span>Current price</span>
              <strong>{quote ? formatMoney(quote.price) : "..."}</strong>
              <span>Commission</span>
              <strong>0%</strong>
              <span>Notional</span>
              <strong>{formatMoney(notional)}</strong>
            </div>
            <button className="primary-button" disabled={loadingOrder || !quote} onClick={submitOrder} type="button">
              {loadingOrder ? "Placing..." : "Place order"}
            </button>
            {status && <p className="status-message">{status}</p>}
          </div>
        </div>
      )}
    </section>
  );
}
