import { Router } from "express";
import { handleTelegramUpdate } from "../bot/handlers.js";

export const telegramRouter = Router();

telegramRouter.post("/webhook", async (request, response, next) => {
  try {
    await handleTelegramUpdate(request.body);
    response.json({ ok: true });
  } catch (error) {
    next(error);
  }
});
