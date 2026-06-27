import type { PoolClient } from "pg";
import { pool, query } from "../db/pool.js";
import { getQuote } from "../market/finnhub.js";
import type { LeaderboardEntry, TradeSide } from "../types.js";

const EPSILON = 0.00000001;

interface PortfolioRow {
  id: string;
  user_id: string;
  name: string;
  start_capital: string;
  current_value: string;
  created_at: Date;
}

interface PositionRow {
  id: string;
  portfolio_id: string;
  ticker: string;
  quantity: string;
  entry_price: string;
  created_at: Date;
  updated_at: Date;
}

interface TradeRow {
  id: string;
  portfolio_id: string;
  ticker: string;
  side: TradeSide;
  quantity: string;
  price: string;
  timestamp: Date;
}

export async function getPortfolio(portfolioId: string) {
  const portfolioResult = await query<PortfolioRow>("SELECT * FROM portfolios WHERE id = $1", [portfolioId]);
  const portfolio = portfolioResult.rows[0];
  if (!portfolio) {
    throw new Error("Portfolio not found");
  }

  const [positionResult, tradesResult, cash] = await Promise.all([
    query<PositionRow>("SELECT * FROM positions WHERE portfolio_id = $1 ORDER BY ticker", [portfolioId]),
    query<TradeRow>("SELECT * FROM trades WHERE portfolio_id = $1 ORDER BY timestamp DESC LIMIT 20", [portfolioId]),
    getCashBalance(portfolioId, Number(portfolio.start_capital))
  ]);

  const positions = await Promise.all(
    positionResult.rows.map(async (position) => {
      const quote = await getQuote(position.ticker);
      const quantity = Number(position.quantity);
      const entryPrice = Number(position.entry_price);
      const marketValue = quantity * quote.price;
      const pnl = (quote.price - entryPrice) * quantity;
      const pnlPercent = entryPrice > 0 ? ((quote.price - entryPrice) / entryPrice) * 100 : 0;

      return {
        id: position.id,
        ticker: position.ticker,
        quantity,
        entryPrice,
        currentPrice: quote.price,
        marketValue: roundMoney(marketValue),
        pnl: roundMoney(pnl),
        pnlPercent: roundPercent(pnlPercent),
        updatedAt: position.updated_at
      };
    })
  );

  const positionsValue = positions.reduce((sum, position) => sum + position.marketValue, 0);
  const currentValue = roundMoney(cash + positionsValue);
  const totalPnl = roundMoney(currentValue - Number(portfolio.start_capital));
  const totalPnlPercent = roundPercent((totalPnl / Number(portfolio.start_capital)) * 100);

  await query("UPDATE portfolios SET current_value = $1 WHERE id = $2", [currentValue, portfolioId]);

  return {
    id: portfolio.id,
    userId: portfolio.user_id,
    name: portfolio.name,
    startCapital: Number(portfolio.start_capital),
    cash: roundMoney(cash),
    currentValue,
    totalPnl,
    totalPnlPercent,
    positions,
    trades: tradesResult.rows.map((trade) => ({
      id: trade.id,
      ticker: trade.ticker,
      side: trade.side,
      quantity: Number(trade.quantity),
      price: Number(trade.price),
      timestamp: trade.timestamp
    }))
  };
}

export async function placeTrade(input: {
  portfolioId: string;
  ticker: string;
  side: TradeSide;
  quantity: number;
}) {
  const ticker = input.ticker.toUpperCase();
  const quantity = Number(input.quantity);
  if (!Number.isFinite(quantity) || quantity <= 0) {
    throw new Error("Quantity must be greater than zero");
  }

  const quote = await getQuote(ticker);
  const client = await pool.connect();

  try {
    await client.query("BEGIN");
    const portfolioResult = await client.query<PortfolioRow>("SELECT * FROM portfolios WHERE id = $1 FOR UPDATE", [
      input.portfolioId
    ]);
    const portfolio = portfolioResult.rows[0];
    if (!portfolio) {
      throw new Error("Portfolio not found");
    }

    const positionResult = await client.query<PositionRow>(
      "SELECT * FROM positions WHERE portfolio_id = $1 AND ticker = $2 FOR UPDATE",
      [input.portfolioId, ticker]
    );
    const existingPosition = positionResult.rows[0];
    const cash = await getCashBalance(input.portfolioId, Number(portfolio.start_capital), client);
    const notional = quantity * quote.price;

    if (input.side === "BUY") {
      if (notional > cash + EPSILON) {
        throw new Error("Not enough virtual cash for this order");
      }

      if (existingPosition) {
        const currentQuantity = Number(existingPosition.quantity);
        const currentEntry = Number(existingPosition.entry_price);
        const newQuantity = currentQuantity + quantity;
        const weightedEntry = (currentQuantity * currentEntry + quantity * quote.price) / newQuantity;
        await client.query(
          `
            UPDATE positions
            SET quantity = $1, entry_price = $2, updated_at = NOW()
            WHERE id = $3
          `,
          [newQuantity, weightedEntry, existingPosition.id]
        );
      } else {
        await client.query(
          `
            INSERT INTO positions (portfolio_id, ticker, quantity, entry_price)
            VALUES ($1, $2, $3, $4)
          `,
          [input.portfolioId, ticker, quantity, quote.price]
        );
      }
    } else {
      if (!existingPosition || Number(existingPosition.quantity) + EPSILON < quantity) {
        throw new Error("Not enough quantity to sell");
      }

      const remainingQuantity = Number(existingPosition.quantity) - quantity;
      if (remainingQuantity <= EPSILON) {
        await client.query("DELETE FROM positions WHERE id = $1", [existingPosition.id]);
      } else {
        await client.query("UPDATE positions SET quantity = $1, updated_at = NOW() WHERE id = $2", [
          remainingQuantity,
          existingPosition.id
        ]);
      }
    }

    await client.query(
      `
        INSERT INTO trades (portfolio_id, ticker, side, quantity, price)
        VALUES ($1, $2, $3, $4, $5)
      `,
      [input.portfolioId, ticker, input.side, quantity, quote.price]
    );
    await client.query("COMMIT");
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }

  return getPortfolio(input.portfolioId);
}

export async function getPortfolioChart(portfolioId: string, days = 30) {
  const portfolio = await getPortfolio(portfolioId);
  const snapshotResult = await query<{ snapshot_date: Date; value: string }>(
    `
      SELECT snapshot_date, value
      FROM portfolio_snapshots
      WHERE portfolio_id = $1
        AND snapshot_date >= CURRENT_DATE - $2::INTEGER
      ORDER BY snapshot_date ASC
    `,
    [portfolioId, days]
  );

  if (snapshotResult.rows.length >= 2) {
    return snapshotResult.rows.map((row) => ({
      date: row.snapshot_date.toISOString().slice(0, 10),
      value: Number(row.value)
    }));
  }

  const count = Math.min(Math.max(days, 7), 90);
  const today = new Date();
  return Array.from({ length: count }, (_, index) => {
    const date = new Date(today);
    date.setDate(today.getDate() - (count - index - 1));
    const progress = count <= 1 ? 1 : index / (count - 1);
    const wave = Math.sin(index / 4 + Number(portfolio.userId.slice(-3)) || 1) * 0.008;
    const value = portfolio.startCapital + (portfolio.currentValue - portfolio.startCapital) * progress;
    return {
      date: date.toISOString().slice(0, 10),
      value: roundMoney(value * (1 + wave))
    };
  });
}

export async function getLeaderboard(options: {
  limit?: number;
  category?: string;
} = {}): Promise<LeaderboardEntry[]> {
  const limit = Math.min(Math.max(options.limit ?? 50, 1), 100);
  const result = await query<{
    user_id: string;
    username: string | null;
    first_name: string | null;
    portfolio_id: string;
    portfolio_name: string;
    trade_count: string;
  }>(
    `
      SELECT
        u.user_id,
        u.username,
        u.first_name,
        p.id AS portfolio_id,
        p.name AS portfolio_name,
        COUNT(t.id) AS trade_count
      FROM portfolios p
      JOIN users u ON u.user_id = p.user_id
      LEFT JOIN trades t ON t.portfolio_id = p.id
      GROUP BY u.user_id, u.username, u.first_name, p.id, p.name
    `
  );

  if (!result.rows.length) {
    return getDemoLeaderboard(limit);
  }

  const entries = await Promise.all(
    result.rows.map(async (row) => {
      const portfolio = await getPortfolio(row.portfolio_id);
      const biggestMove = portfolio.positions.reduce(
        (max, position) => Math.max(max, Math.abs(position.pnlPercent)),
        Math.abs(portfolio.totalPnlPercent)
      );
      return {
        userId: row.user_id,
        username: row.username ?? row.first_name ?? `trader_${row.user_id.slice(-4)}`,
        portfolioId: row.portfolio_id,
        portfolioName: row.portfolio_name,
        rank: 0,
        roi: portfolio.totalPnlPercent,
        currentValue: portfolio.currentValue,
        tradeCount: Number(row.trade_count),
        biggestMove: roundPercent(biggestMove)
      };
    })
  );

  const sorted = sortLeaderboard(entries, options.category);
  return sorted.slice(0, limit).map((entry, index) => ({ ...entry, rank: index + 1 }));
}

export async function rebuildLeaderboardCache() {
  const leaderboard = await getLeaderboard({ limit: 100 });
  const today = new Date().toISOString().slice(0, 10);

  for (const entry of leaderboard) {
    await query(
      `
        INSERT INTO leaderboard_cache (date, period, user_id, user_rank, roi, trade_count)
        VALUES ($1, 'daily', $2, $3, $4, $5)
        ON CONFLICT (date, period, user_id)
        DO UPDATE SET user_rank = EXCLUDED.user_rank, roi = EXCLUDED.roi, trade_count = EXCLUDED.trade_count
      `,
      [today, entry.userId, entry.rank, entry.roi, entry.tradeCount]
    );
  }

  return leaderboard;
}

export async function snapshotPortfolioValues() {
  const portfolios = await query<{ id: string }>("SELECT id FROM portfolios");
  const today = new Date().toISOString().slice(0, 10);
  for (const row of portfolios.rows) {
    const portfolio = await getPortfolio(row.id);
    await query(
      `
        INSERT INTO portfolio_snapshots (portfolio_id, snapshot_date, value)
        VALUES ($1, $2, $3)
        ON CONFLICT (portfolio_id, snapshot_date)
        DO UPDATE SET value = EXCLUDED.value
      `,
      [row.id, today, portfolio.currentValue]
    );
  }
}

async function getCashBalance(portfolioId: string, startCapital: number, client?: PoolClient) {
  const executor = client ?? pool;
  const result = await executor.query<{ side: TradeSide; notional: string }>(
    `
      SELECT side, COALESCE(SUM(quantity * price), 0) AS notional
      FROM trades
      WHERE portfolio_id = $1
      GROUP BY side
    `,
    [portfolioId]
  );

  return result.rows.reduce((cash, row) => {
    const notional = Number(row.notional);
    return row.side === "BUY" ? cash - notional : cash + notional;
  }, startCapital);
}

function sortLeaderboard(entries: Omit<LeaderboardEntry, "rank">[], category?: string) {
  const sorted = [...entries];
  switch (category) {
    case "most_trades":
      return sorted.sort((left, right) => right.tradeCount - left.tradeCount || right.roi - left.roi);
    case "biggest_gainer":
      return sorted.sort((left, right) => right.biggestMove - left.biggestMove || right.roi - left.roi);
    case "biggest_loser":
      return sorted.sort((left, right) => left.roi - right.roi);
    case "top_roi":
    default:
      return sorted.sort((left, right) => right.roi - left.roi);
  }
}

function getDemoLeaderboard(limit: number): LeaderboardEntry[] {
  const names = ["Alice", "Alex", "Mira", "Nikolai", "Satoshi", "Lena", "Bob", "Daria", "Ivan", "Kate"];
  return names.slice(0, limit).map((name, index) => {
    const roi = roundPercent(18.5 - index * 2.1 + Math.sin(index) * 2);
    return {
      userId: String(900000 + index),
      username: name,
      portfolioId: `demo-${index}`,
      portfolioName: `${name}'s Alpha`,
      rank: index + 1,
      roi,
      currentValue: roundMoney(100000 * (1 + roi / 100)),
      tradeCount: 42 - index * 3,
      biggestMove: roundPercent(Math.max(roi, 1.2) + 4)
    };
  });
}

function roundMoney(value: number) {
  return Number(value.toFixed(2));
}

function roundPercent(value: number) {
  return Number(value.toFixed(2));
}
