import crypto from "node:crypto";
import { config, isProduction } from "../config.js";
import type { TelegramUser } from "../types.js";

export interface ValidatedTelegramSession {
  user: TelegramUser;
  startParam?: string;
  authDate?: number;
}

export function validateTelegramInitData(initData: string): ValidatedTelegramSession {
  if (!initData) {
    if (isProduction) {
      throw new Error("Missing Telegram initData");
    }

    return {
      user: {
        id: 1000001,
        username: "demo_trader",
        first_name: "Demo",
        last_name: "Trader"
      }
    };
  }

  const params = new URLSearchParams(initData);
  const receivedHash = params.get("hash");
  if (!receivedHash) {
    throw new Error("Telegram initData is missing hash");
  }

  if (!config.TELEGRAM_BOT_TOKEN) {
    if (isProduction) {
      throw new Error("TELEGRAM_BOT_TOKEN is required to validate initData");
    }

    return parseUnsafeDevelopmentSession(params);
  }

  params.delete("hash");
  const dataCheckString = [...params.entries()]
    .sort(([left], [right]) => left.localeCompare(right))
    .map(([key, value]) => `${key}=${value}`)
    .join("\n");

  const secretKey = crypto
    .createHmac("sha256", "WebAppData")
    .update(config.TELEGRAM_BOT_TOKEN)
    .digest();
  const calculatedHash = crypto.createHmac("sha256", secretKey).update(dataCheckString).digest("hex");

  if (!crypto.timingSafeEqual(Buffer.from(calculatedHash, "hex"), Buffer.from(receivedHash, "hex"))) {
    throw new Error("Invalid Telegram initData signature");
  }

  const userJson = params.get("user");
  if (!userJson) {
    throw new Error("Telegram initData is missing user");
  }

  return {
    user: JSON.parse(userJson) as TelegramUser,
    startParam: params.get("start_param") ?? undefined,
    authDate: Number(params.get("auth_date") ?? 0) || undefined
  };
}

function parseUnsafeDevelopmentSession(params: URLSearchParams): ValidatedTelegramSession {
  const userJson = params.get("user");
  if (!userJson) {
    return {
      user: {
        id: 1000001,
        username: "demo_trader",
        first_name: "Demo",
        last_name: "Trader"
      },
      startParam: params.get("start_param") ?? undefined
    };
  }

  return {
    user: JSON.parse(userJson) as TelegramUser,
    startParam: params.get("start_param") ?? undefined,
    authDate: Number(params.get("auth_date") ?? 0) || undefined
  };
}
