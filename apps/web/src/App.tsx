import { useEffect, useState } from "react";
import { initUser } from "./api/client";
import { useTelegram } from "./hooks/useTelegram";
import { LandingPage } from "./pages/LandingPage";
import { LeaderboardPage } from "./pages/LeaderboardPage";
import { PortfolioPage } from "./pages/PortfolioPage";
import { TradingPage } from "./pages/TradingPage";
import type { UserSession } from "./types";

type Screen = "home" | "portfolio" | "trade" | "leaderboard";

export function App() {
  useTelegram();
  const [session, setSession] = useState<UserSession | null>(null);
  const [screen, setScreen] = useState<Screen>(() => {
    const params = new URLSearchParams(window.location.search);
    const requested = params.get("screen");
    return requested === "trade" || requested === "portfolio" || requested === "leaderboard" ? requested : "home";
  });
  const [selectedPortfolio, setSelectedPortfolio] = useState<{ id: string; readOnly: boolean } | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    initUser()
      .then((response) => {
        setSession(response);
        setSelectedPortfolio({ id: response.portfolio.id, readOnly: false });
      })
      .catch((err: Error) => setError(err.message));
  }, []);

  function openPortfolio(portfolioId: string, readOnly = false) {
    setSelectedPortfolio({ id: portfolioId, readOnly });
    setScreen("portfolio");
  }

  if (error) {
    return (
      <main className="app-shell">
        <div className="empty-card">Could not start TradeStudio: {error}</div>
      </main>
    );
  }

  if (!session || !selectedPortfolio) {
    return (
      <main className="app-shell">
        <div className="loading-card">
          <span className="loader" />
          Loading TradeStudio...
        </div>
      </main>
    );
  }

  return (
    <main className="app-shell">
      <header className="top-bar">
        <div>
          <span className="logo-mark">TS</span>
          <strong>TradeStudio</strong>
        </div>
        <span className="user-pill">@{session.user.username ?? session.user.firstName ?? "trader"}</span>
      </header>

      {screen === "home" && <LandingPage session={session} onOpenPortfolio={openPortfolio} onTrade={() => setScreen("trade")} />}
      {screen === "portfolio" && (
        <PortfolioPage portfolioId={selectedPortfolio.id} readOnly={selectedPortfolio.readOnly} onTrade={() => setScreen("trade")} />
      )}
      {screen === "trade" && <TradingPage portfolioId={session.portfolio.id} onPortfolioUpdated={() => openPortfolio(session.portfolio.id)} />}
      {screen === "leaderboard" && <LeaderboardPage session={session} onOpenPortfolio={openPortfolio} />}

      <nav className="bottom-nav">
        <button className={screen === "home" ? "active" : ""} onClick={() => setScreen("home")} type="button">
          Home
        </button>
        <button className={screen === "portfolio" && !selectedPortfolio.readOnly ? "active" : ""} onClick={() => openPortfolio(session.portfolio.id)} type="button">
          Portfolio
        </button>
        <button className={screen === "trade" ? "active" : ""} onClick={() => setScreen("trade")} type="button">
          Trade
        </button>
        <button className={screen === "leaderboard" ? "active" : ""} onClick={() => setScreen("leaderboard")} type="button">
          Rank
        </button>
      </nav>
    </main>
  );
}
