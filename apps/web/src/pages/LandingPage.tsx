import { useEffect, useState } from "react";
import { fetchLeaderboard } from "../api/client";
import { LeaderboardTable } from "../components/LeaderboardTable";
import { StatCard } from "../components/StatCard";
import type { LeaderboardEntry, UserSession } from "../types";
import { formatMoney } from "../utils";

interface LandingPageProps {
  session: UserSession;
  onOpenPortfolio: (portfolioId: string, readOnly?: boolean) => void;
  onTrade: () => void;
}

export function LandingPage({ session, onOpenPortfolio, onTrade }: LandingPageProps) {
  const [entries, setEntries] = useState<LeaderboardEntry[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchLeaderboard("daily", "top_roi")
      .then((response) => setEntries(response.entries))
      .finally(() => setLoading(false));
  }, []);

  const leader = entries[0];
  const currentEntry = entries.find((entry) => entry.userId === session.user.id);

  return (
    <section className="screen">
      <div className="hero-card">
        <p className="eyebrow">Paper trading competition</p>
        <h1>Trade real prices. Beat your friends. Risk $0.</h1>
        <p>Create a $100K virtual portfolio, buy AAPL or BTC in two taps and climb the Telegram leaderboard.</p>
        <button className="primary-button" type="button" onClick={onTrade}>
          Place first trade
        </button>
      </div>

      <div className="stats-grid">
        <StatCard label="Your start capital" value={formatMoney(session.portfolio.startCapital)} />
        <StatCard label="Your rank" value={currentEntry ? `#${currentEntry.rank}` : "New"} />
        <StatCard label="Top trader" value={leader ? `${leader.username} ${leader.roi}%` : "Loading"} tone="positive" />
      </div>

      <div className="section-heading">
        <div>
          <p className="eyebrow">Daily leaderboard</p>
          <h2>Top 50 ROI</h2>
        </div>
        <button className="ghost-button" type="button" onClick={() => onOpenPortfolio(session.portfolio.id)}>
          My portfolio
        </button>
      </div>

      {loading ? (
        <div className="empty-card">Loading leaderboard...</div>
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
