import { config } from "../config.js";

export interface InlineKeyboardButton {
  text: string;
  url?: string;
  web_app?: { url: string };
  callback_data?: string;
}

export async function sendMessage(chatId: number | string, text: string, buttons: InlineKeyboardButton[][] = []) {
  if (!config.TELEGRAM_BOT_TOKEN) {
    console.log(`[telegram:dry-run] sendMessage ${chatId}: ${text}`);
    return;
  }

  const response = await fetch(`https://api.telegram.org/bot${config.TELEGRAM_BOT_TOKEN}/sendMessage`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      chat_id: chatId,
      text,
      parse_mode: "HTML",
      reply_markup: buttons.length ? { inline_keyboard: buttons } : undefined
    })
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`Telegram sendMessage failed: ${errorText}`);
  }
}

export function webAppButton(text = "Open TradeStudio", path = "/") {
  const url = new URL(config.TELEGRAM_WEBAPP_URL);
  if (path !== "/") {
    url.pathname = path;
  }
  return { text, web_app: { url: url.toString() } };
}
