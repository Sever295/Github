import { createChart, LineSeries, type IChartApi, type LineData, type UTCTimestamp } from "lightweight-charts";
import { useEffect, useRef } from "react";
import type { PortfolioPoint } from "../types";

interface PortfolioLineChartProps {
  points: PortfolioPoint[];
}

export function PortfolioLineChart({ points }: PortfolioLineChartProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!containerRef.current) {
      return;
    }

    const chart: IChartApi = createChart(containerRef.current, {
      height: 220,
      layout: {
        background: { color: "transparent" },
        textColor: "#9ca3af"
      },
      grid: {
        horzLines: { color: "rgba(148, 163, 184, 0.12)" },
        vertLines: { color: "rgba(148, 163, 184, 0.12)" }
      },
      rightPriceScale: { borderVisible: false },
      timeScale: { borderVisible: false }
    });
    const series = chart.addSeries(LineSeries, {
      color: "#38bdf8",
      lineWidth: 3
    });
    const data: LineData[] = points.map((point) => ({
      time: Math.floor(new Date(point.date).getTime() / 1000) as UTCTimestamp,
      value: point.value
    }));
    series.setData(data);
    chart.timeScale().fitContent();

    const resize = () => {
      if (containerRef.current) {
        chart.applyOptions({ width: containerRef.current.clientWidth });
      }
    };
    resize();
    window.addEventListener("resize", resize);

    return () => {
      window.removeEventListener("resize", resize);
      chart.remove();
    };
  }, [points]);

  return <div className="chart chart--line" ref={containerRef} />;
}
