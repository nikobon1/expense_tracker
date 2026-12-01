"use client";

import Link from "next/link";
import type { AnalyzeUsage } from "@/lib/account-api";
import { formatSeconds } from "./dashboard-helpers";

interface DashboardHeaderProps {
  dashboardMonthLabel: string;
  onOpenScan?: () => void;
  analyzeUsage: AnalyzeUsage | null;
  isAnalyzeUsageLoading: boolean;
}

export default function DashboardHeader({
  dashboardMonthLabel,
  onOpenScan,
  analyzeUsage,
  isAnalyzeUsageLoading,
}: DashboardHeaderProps) {
  const analyzeUsageLabel = isAnalyzeUsageLoading
    ? "Loading"
    : analyzeUsage
      ? analyzeUsage.canAnalyzeNow
        ? "Available"
        : "Cooling down"
      : "Unavailable";

  const analyzeUsageBadgeClass = isAnalyzeUsageLoading
    ? "neutral"
    : analyzeUsage
      ? analyzeUsage.canAnalyzeNow
        ? "ok"
        : "warn"
      : "neutral";

  const analyzeUsageText = analyzeUsage
    ? analyzeUsage.canAnalyzeNow
      ? `Today ${analyzeUsage.countToday} / ${analyzeUsage.dailyLimit > 0 ? analyzeUsage.dailyLimit : "∞"}`
      : `Today ${analyzeUsage.countToday} / ${analyzeUsage.dailyLimit > 0 ? analyzeUsage.dailyLimit : "∞"} · Next scan in ${formatSeconds(analyzeUsage.retryAfterSeconds ?? 0)}`
    : "Quota usage is unavailable right now.";

  return (
    <>
      <header className="dashboard-mobile-topbar">
        <div>
          <div className="dashboard-mobile-kicker">{dashboardMonthLabel}</div>
          <h2>Трекер Расходов</h2>
        </div>
        <div className="dashboard-mobile-topbar-actions">
          {onOpenScan ? (
            <button type="button" className="dashboard-desktop-top-action" onClick={onOpenScan}>
              Добавить чек
            </button>
          ) : null}
          <Link href="/account" className="dashboard-desktop-top-action">
            Account
          </Link>
          <div className="dashboard-mobile-avatar" aria-hidden="true">
            ТР
          </div>
        </div>
      </header>

      <div className="dashboard-usage-banner">
        <div className="dashboard-usage-banner-copy">
          <div className="dashboard-usage-banner-kicker">Analyze quota</div>
          <div className="dashboard-usage-banner-main">
            <strong>{analyzeUsageText}</strong>
            <span>
              Cooldown {analyzeUsage ? formatSeconds(analyzeUsage.cooldownSeconds) : "—"}
              {analyzeUsage?.latestCreatedAt
                ? ` · Last ${new Date(analyzeUsage.latestCreatedAt).toLocaleTimeString("ru-RU", { hour: "2-digit", minute: "2-digit" })}`
                : ""}
            </span>
          </div>
        </div>
        <div className={`dashboard-usage-banner-badge ${analyzeUsageBadgeClass}`}>
          {analyzeUsageLabel}
        </div>
      </div>
    </>
  );
}
