import cron from "node-cron";
import { config } from "../config.js";
import { rebuildLeaderboardCache, snapshotPortfolioValues } from "../services/portfolioService.js";

export function startDailyJobs() {
  cron.schedule("5 9 * * *", async () => {
    try {
      await snapshotPortfolioValues();
      const leaderboard = await rebuildLeaderboardCache();
      if (config.DAILY_DIGEST_ENABLED) {
        console.log(`Daily digest ready for ${leaderboard.length} leaderboard entries`);
      }
    } catch (error) {
      console.error("Daily TradeStudio batch failed", error);
    }
  });
}
