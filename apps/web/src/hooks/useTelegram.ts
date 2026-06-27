import { useEffect } from "react";

export function useTelegram() {
  useEffect(() => {
    const webApp = window.Telegram?.WebApp;
    if (!webApp) {
      return;
    }

    webApp.ready();
    webApp.expand();
    document.documentElement.dataset.theme = webApp.colorScheme ?? "dark";
  }, []);

  return window.Telegram?.WebApp;
}
