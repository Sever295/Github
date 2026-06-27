import { query } from "../db/pool.js";
import type { TelegramUser } from "../types.js";

export async function upsertUser(user: TelegramUser) {
  const result = await query<{
    user_id: string;
    username: string | null;
    first_name: string | null;
    last_name: string | null;
    photo_url: string | null;
    created_at: Date;
  }>(
    `
      INSERT INTO users (user_id, username, first_name, last_name, photo_url)
      VALUES ($1, $2, $3, $4, $5)
      ON CONFLICT (user_id)
      DO UPDATE SET
        username = EXCLUDED.username,
        first_name = EXCLUDED.first_name,
        last_name = EXCLUDED.last_name,
        photo_url = EXCLUDED.photo_url
      RETURNING *
    `,
    [user.id, user.username ?? null, user.first_name ?? null, user.last_name ?? null, user.photo_url ?? null]
  );

  return result.rows[0];
}

export async function ensureDefaultPortfolio(userId: number | string) {
  const existing = await query<{ id: string; name: string; start_capital: string; current_value: string }>(
    "SELECT id, name, start_capital, current_value FROM portfolios WHERE user_id = $1 ORDER BY created_at ASC LIMIT 1",
    [userId]
  );

  if (existing.rows[0]) {
    return existing.rows[0];
  }

  const created = await query<{ id: string; name: string; start_capital: string; current_value: string }>(
    `
      INSERT INTO portfolios (user_id, name, start_capital, current_value)
      VALUES ($1, 'Main Portfolio', 100000, 100000)
      RETURNING id, name, start_capital, current_value
    `,
    [userId]
  );

  return created.rows[0];
}
