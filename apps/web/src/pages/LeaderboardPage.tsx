import { useEffect, useState } from "react";
import { fetchLeaderboard } from "../api/client";
import { LeaderboardTable } from "../components/LeaderboardTable";
import type { LeaderboardEntry, UserSession } from "../types";

interface LeaderboardPageProps {
  session: UserSession;
  onOpenPortfolio: (portfolioId: string, readOnly?: boolean) => void;
}

const periods = [
  { value: "daily", label: "Day" },
  { value: "weekly", label: "Week" },
  { value: "monthly", label: "Month" }
];

const categories = [
  { value: "top_roi", label: "Top ROI" },
  { value: "most_trades", label: "Most Trades" },
  { value: "biggest_gainer", label: "Biggest Gainer" },
  { value: "biggest_loser", label: "Biggest Loser" }
];

export function LeaderboardPage({ session, onOpenPortfolio }: LeaderboardPageProps) {
  const [period, setPeriod] = useState("daily");
  const [category, setCategory] = useState("top_roi");
  const [entries, setEntries] = useState<LeaderboardEntry[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    fetchLeaderboard(period, category)
      .then((response) => setEntries(response.entries))
      .finally(() => setLoading(false));
  }, [period, category]);

  return (
    <section className="screen">
      <div className="section-heading">
        <div>
          <p className="eyebrow">Leaderboard details</p>
          <h2>Compete by ROI, pace and swings</h2>
        </div>
      </div>

      <div className="tabs">
        {periods.map((item) => (
          <button className={period === item.value ? "chip chip--active" : "chip"} key={item.value} onClick={() => setPeriod(item.value)} type="button">
            {item.label}
          </button>
        ))}
      </div>

      <div className="category-grid">
        {categories.map((item) => (
          <button
            className={category === item.value ? "category-card category-card--active" : "category-card"}
            key={item.value}
            onClick={() => setCategory(item.value)}
            type="button"
          >
            {item.label}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="empty-card">Refreshing leaderboard...</div>
      ) : (
        <LeaderboardTable
          entries={entries}
          currentUserId={session.user.id}
          onSelect={(entry) => onOpenPortfolio(entry.portfolioId, entry.userId !== session.user.id)}
        />
      )}
    </section>
  );
}
