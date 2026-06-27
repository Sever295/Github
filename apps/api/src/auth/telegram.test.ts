import crypto from "node:crypto";
import { describe, expect, it } from "vitest";

describe("validateTelegramInitData", () => {
  it("accepts signed Telegram WebApp init data", async () => {
    process.env.TELEGRAM_BOT_TOKEN = "test-token";
    const { validateTelegramInitData } = await import("./telegram.js");
    const user = JSON.stringify({ id: 42, username: "alice", first_name: "Alice" });
    const params = new URLSearchParams({
      auth_date: "1710000000",
      query_id: "test-query",
      user
    });
    const dataCheckString = [...params.entries()]
      .sort(([left], [right]) => left.localeCompare(right))
      .map(([key, value]) => `${key}=${value}`)
      .join("\n");
    const secretKey = crypto.createHmac("sha256", "WebAppData").update("test-token").digest();
    const hash = crypto.createHmac("sha256", secretKey).update(dataCheckString).digest("hex");
    params.set("hash", hash);

    expect(validateTelegramInitData(params.toString()).user).toMatchObject({ id: 42, username: "alice" });
  });
});
