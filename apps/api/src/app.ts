import cors from "cors";
import express from "express";
import helmet from "helmet";
import { config } from "./config.js";
import { apiRouter } from "./routes/api.js";
import { telegramRouter } from "./routes/telegram.js";

export function createApp() {
  const app = express();

  app.use(helmet());
  app.use(
    cors({
      origin: config.CORS_ORIGIN.split(",").map((origin) => origin.trim()),
      credentials: true
    })
  );
  app.use(express.json({ limit: "1mb" }));

  app.get("/health", (_request, response) => {
    response.json({ ok: true, service: "tradestudio-api" });
  });
  app.use("/api", apiRouter);
  app.use("/telegram", telegramRouter);

  app.use((error: unknown, _request: express.Request, response: express.Response, _next: express.NextFunction) => {
    const message = error instanceof Error ? error.message : "Unknown error";
    const status = message.includes("not found") ? 404 : message.includes("Invalid") ? 400 : 500;
    if (status >= 500) {
      console.error(error);
    }
    response.status(status).json({ error: message });
  });

  return app;
}
