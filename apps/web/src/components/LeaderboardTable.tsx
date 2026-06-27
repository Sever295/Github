import type { LeaderboardEntry } from "../types";

interface LeaderboardTableProps {
  entries: LeaderboardEntry[];
  currentUserId?: string;
  onSelect: (entry: LeaderboardEntry) => void;
}

export function LeaderboardTable({ entries, currentUserId, onSelect }: LeaderboardTableProps) {
  return (
    <div className="table-card">
      <div className="table-row table-row--head">
        <span>#</span>
        <span>Trader</span>
        <span>ROI</span>
        <span>Value</span>
      </div>
      {entries.map((entry) => (
        <button
          className={`table-row table-row--button ${entry.userId === currentUserId ? "table-row--current" : ""}`}
          key={entry.userId}
          onClick={() => onSelect(entry)}
          type="button"
        >
          <span>{entry.rank}</span>
          <span>
            <strong>{entry.username}</strong>
            <small>{entry.tradeCount} trades</small>
          </span>
          <span className={entry.roi >= 0 ? "positive" : "negative"}>
            {entry.roi >= 0 ? "+" : ""}
            {entry.roi}%
          </span>
          <span>${entry.currentValue.toLocaleString()}</span>
        </button>
      ))}
    </div>
  );
}
