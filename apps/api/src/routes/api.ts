import { Router } from "express";
import { z } from "zod";
import { validateTelegramInitData } from "../auth/telegram.js";
import { getCandles, getQuote } from "../market/finnhub.js";
import { searchAssets } from "../market/assets.js";
import { getLeaderboard, getPortfolio, getPortfolioChart, placeTrade } from "../services/portfolioService.js";
import { ensureDefaultPortfolio, upsertUser } from "../services/userService.js";

export const apiRouter = Router();

apiRouter.post("/user/init", async (request, response, next) => {
  try {
    const body = z.object({ initData: z.string().optional().default("") }).parse(request.body);
    const session = validateTelegramInitData(body.initData);
    const user = await upsertUser(session.user);
    const portfolio = await ensureDefaultPortfolio(session.user.id);

    response.json({
      user: {
        id: String(user.user_id),
        username: user.username,
        firstName: user.first_name,
        lastName: user.last_name,
        photoUrl: user.photo_url
      },
      portfolio: {
        id: portfolio.id,
        name: portfolio.name,
        startCapital: Number(portfolio.start_capital),
        currentValue: Number(portfolio.current_value)
      },
      startParam: session.startParam
    });
  } catch (error) {
    next(error);
  }
});

apiRouter.get("/portfolio/:portfolioId", async (request, response, next) => {
  try {
    response.json(await getPortfolio(request.params.portfolioId));
  } catch (error) {
    next(error);
  }
});

apiRouter.get("/leaderboard", async (request, response, next) => {
  try {
    const limit = Number(request.query.limit ?? 50);
    const category = typeof request.query.category === "string" ? request.query.category : "top_roi";
    const period = typeof request.query.period === "string" ? request.query.period : "daily";
    const leaderboard = await getLeaderboard({ limit, category });
    response.json({ period, category, entries: leaderboard });
  } catch (error) {
    next(error);
  }
});

apiRouter.post("/trade", async (request, response, next) => {
  try {
    const body = z
      .object({
        portfolioId: z.string().uuid(),
        ticker: z.string().min(1).max(16),
        side: z.enum(["BUY", "SELL"]),
        quantity: z.coerce.number().positive()
      })
      .parse(request.body);
    response.status(201).json(await placeTrade(body));
  } catch (error) {
    next(error);
  }
});

apiRouter.get("/price/:ticker", async (request, response, next) => {
  try {
    response.json(await getQuote(request.params.ticker));
  } catch (error) {
    next(error);
  }
});

apiRouter.get("/chart/:ticker", async (request, response, next) => {
  try {
    const interval = typeof request.query.interval === "string" ? request.query.interval : "1h";
    const limit = Number(request.query.limit ?? 100);
    response.json({ ticker: request.params.ticker.toUpperCase(), interval, candles: await getCandles(request.params.ticker, interval, limit) });
  } catch (error) {
    next(error);
  }
});

apiRouter.get("/portfolio-chart/:portfolioId", async (request, response, next) => {
  try {
    const days = Number(request.query.days ?? 30);
    response.json({ portfolioId: request.params.portfolioId, points: await getPortfolioChart(request.params.portfolioId, days) });
  } catch (error) {
    next(error);
  }
});

apiRouter.get("/search", (request, response) => {
  const query = typeof request.query.query === "string" ? request.query.query : "";
  response.json({ assets: searchAssets(query) });
});
