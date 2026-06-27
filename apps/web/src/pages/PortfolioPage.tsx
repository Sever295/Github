import { useEffect, useState } from "react";
import { fetchPortfolio, fetchPortfolioChart } from "../api/client";
import { PortfolioLineChart } from "../components/PortfolioLineChart";
import { StatCard } from "../components/StatCard";
import type { Portfolio, PortfolioPoint } from "../types";
import { formatMoney, formatPercent, toneFromNumber } from "../utils";

interface PortfolioPageProps {
  portfolioId: string;
  readOnly?: boolean;
  onTrade: () => void;
}

export function PortfolioPage({ portfolioId, readOnly = false, onTrade }: PortfolioPageProps) {
  const [portfolio, setPortfolio] = useState<Portfolio | null>(null);
  const [points, setPoints] = useState<PortfolioPoint[]>([]);
  const [error, setError] = useState("");

  useEffect(() => {
    setPortfolio(null);
    setError("");
    Promise.all([fetchPortfolio(portfolioId), fetchPortfolioChart(portfolioId)])
      .then(([portfolioResponse, chartResponse]) => {
        setPortfolio(portfolioResponse);
        setPoints(chartResponse.points);
      })
      .catch((err: Error) => setError(err.message));
  }, [portfolioId]);

  if (error) {
    return <div className="empty-card">Portfolio unavailable: {error}</div>;
  }

  if (!portfolio) {
    return <div className="empty-card">Loading portfolio...</div>;
  }

  return (
    <section className="screen">
      <div className="section-heading">
        <div>
          <p className="eyebrow">{readOnly ? "Read-only portfolio" : "Portfolio dashboard"}</p>
          <h2>{portfolio.name}</h2>
        </div>
        {!readOnly && (
          <button className="primary-button primary-button--small" type="button" onClick={onTrade}>
            Trade
          </button>
        )}
      </div>

      <div className="stats-grid">
        <StatCard label="Total value" value={formatMoney(portfolio.currentValue)} tone={toneFromNumber(portfolio.totalPnl)} />
        <StatCard label="P&L" value={`${formatMoney(portfolio.totalPnl)} (${formatPercent(portfolio.totalPnlPercent)})`} tone={toneFromNumber(portfolio.totalPnl)} />
        <StatCard label="Cash" value={formatMoney(portfolio.cash)} />
      </div>

      <div className="panel">
        <div className="section-heading section-heading--compact">
          <h3>Portfolio value, 30 days</h3>
        </div>
        <PortfolioLineChart points={points} />
      </div>

      <div className="panel">
        <h3>Positions</h3>
        {portfolio.positions.length ? (
          <div className="position-list">
            {portfolio.positions.map((position) => (
              <div className="position-card" key={position.id}>
                <div>
                  <strong>{position.ticker}</strong>
                  <small>
                    {position.quantity} units @ {formatMoney(position.entryPrice)}
                  </small>
                </div>
                <div>
                  <span>{formatMoney(position.marketValue)}</span>
                  <small className={position.pnl >= 0 ? "positive" : "negative"}>
                    {formatMoney(position.pnl)} ({formatPercent(position.pnlPercent)})
                  </small>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="empty-card">No open positions yet.</div>
        )}
      </div>

      <div className="panel">
        <h3>Last 20 trades</h3>
        {portfolio.trades.length ? (
          <div className="trade-list">
            {portfolio.trades.map((trade) => (
              <div className="trade-row" key={trade.id}>
                <span className={trade.side === "BUY" ? "positive" : "negative"}>{trade.side}</span>
                <strong>{trade.ticker}</strong>
                <span>{trade.quantity}</span>
                <span>{formatMoney(trade.price)}</span>
              </div>
            ))}
          </div>
        ) : (
          <div className="empty-card">Your trade history will appear here.</div>
        )}
      </div>
    </section>
  );
}
