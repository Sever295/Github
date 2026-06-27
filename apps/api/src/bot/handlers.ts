import { getLeaderboard, getPortfolio } from "../services/portfolioService.js";
import { ensureDefaultPortfolio, upsertUser } from "../services/userService.js";
import type { TelegramUser } from "../types.js";
import { sendMessage, webAppButton } from "./telegramClient.js";

interface TelegramUpdate {
  message?: {
    text?: string;
    chat: { id: number };
    from?: {
      id: number;
      username?: string;
      first_name?: string;
      last_name?: string;
    };
  };
  pre_checkout_query?: { id: string };
}

export async function handleTelegramUpdate(update: TelegramUpdate) {
  const message = update.message;
  if (!message?.text || !message.from) {
    return;
  }

  const user: TelegramUser = {
    id: message.from.id,
    username: message.from.username,
    first_name: message.from.first_name,
    last_name: message.from.last_name
  };
  await upsertUser(user);
  const portfolio = await ensureDefaultPortfolio(user.id);

  const command = message.text.split(/\s+/)[0].toLowerCase();
  switch (command) {
    case "/start":
      await sendWelcome(message.chat.id);
      break;
    case "/leaderboard":
      await sendLeaderboard(message.chat.id);
      break;
    case "/portfolio":
      await sendPortfolioSummary(message.chat.id, portfolio.id);
      break;
    case "/trade":
      await sendMessage(message.chat.id, "Quick trade opens the Mini App trading screen.", [
        [webAppButton("Trade now", "/?screen=trade")]
      ]);
      break;
    case "/help":
      await sendHelp(message.chat.id);
      break;
    default:
      await sendMessage(message.chat.id, "Use /trade to place a paper trade or /leaderboard to see the top traders.", [
        [webAppButton("Open app")]
      ]);
  }
}

export async function sendWelcome(chatId: number | string) {
  await sendMessage(
    chatId,
    [
      "<b>TradeStudio</b>",
      "Trade real market prices with virtual cash. Compete with friends. No real capital at risk, pure skill.",
      "",
      "Start with $100K paper money and chase the leaderboard."
    ].join("\n"),
    [[webAppButton("Open application")]]
  );
}

export async function sendLeaderboard(chatId: number | string) {
  const entries = await getLeaderboard({ limit: 10 });
  const lines = entries.map(
    (entry) => `${entry.rank}. ${entry.username} — ${entry.roi >= 0 ? "+" : ""}${entry.roi}% ROI, $${entry.currentValue.toLocaleString()}`
  );
  await sendMessage(chatId, `<b>Top 10 TradeStudio leaderboard</b>\n${lines.join("\n")}`, [[webAppButton("Open leaderboard")]]);
}

export async function sendPortfolioSummary(chatId: number | string, portfolioId: string) {
  const portfolio = await getPortfolio(portfolioId);
  const topPositions = portfolio.positions
    .slice(0, 5)
    .map((position) => `${position.ticker}: ${position.quantity} @ $${position.currentPrice} (${position.pnlPercent}%)`);

  await sendMessage(
    chatId,
    [
      `<b>${portfolio.name}</b>`,
      `Value: $${portfolio.currentValue.toLocaleString()} (${portfolio.totalPnlPercent >= 0 ? "+" : ""}${portfolio.totalPnlPercent}%)`,
      `Cash: $${portfolio.cash.toLocaleString()}`,
      topPositions.length ? topPositions.join("\n") : "No positions yet. Place your first paper trade."
    ].join("\n"),
    [[webAppButton("My portfolio", "/?screen=portfolio")]]
  );
}

export async function sendHelp(chatId: number | string) {
  await sendMessage(
    chatId,
    [
      "<b>How to play</b>",
      "1. Open the Mini App and create your $100K paper portfolio.",
      "2. Search AAPL, BTC, NVDA or another asset.",
      "3. BUY or SELL at live/demo market prices.",
      "4. Rank by ROI on daily, weekly and monthly leaderboards.",
      "",
      "Glossary: ROI = return on investment, P&L = profit and loss, entry price = your average fill price."
    ].join("\n"),
    [[webAppButton("Open TradeStudio")]]
  );
}
