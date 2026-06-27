import { createApp } from "./app.js";
import { config } from "./config.js";
import { startDailyJobs } from "./jobs/daily.js";

const app = createApp();

app.listen(config.PORT, () => {
  console.log(`TradeStudio API listening on http://localhost:${config.PORT}`);
});

startDailyJobs();
