"use client";

import Link from "next/link";
import type { AnalyzeUsage } from "@/lib/account-api";
import styles from "./Dashboard.module.css";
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
    ? styles.dashboardUsageBannerBadgeNeutral
    : analyzeUsage
      ? analyzeUsage.canAnalyzeNow
        ? styles.dashboardUsageBannerBadgeOk
        : styles.dashboardUsageBannerBadgeWarn
      : styles.dashboardUsageBannerBadgeNeutral;

  const analyzeUsageText = analyzeUsage
    ? analyzeUsage.canAnalyzeNow
      ? `Today ${analyzeUsage.countToday} / ${analyzeUsage.dailyLimit > 0 ? analyzeUsage.dailyLimit : "∞"}`
      : `Today ${analyzeUsage.countToday} / ${analyzeUsage.dailyLimit > 0 ? analyzeUsage.dailyLimit : "∞"} · Next scan in ${formatSeconds(analyzeUsage.retryAfterSeconds ?? 0)}`
    : "Quota usage is unavailable right now.";

  return (
    <>
      <header className={styles.dashboardMobileTopbar}>
        <div>
          <div className={styles.dashboardMobileKicker}>{dashboardMonthLabel}</div>
          <h2>Трекер Расходов</h2>
        </div>
        <div className={styles.dashboardMobileTopbarActions}>
          {onOpenScan ? (
            <button type="button" className={styles.dashboardDesktopTopAction} onClick={onOpenScan}>
              Добавить чек
            </button>
          ) : null}
          <Link href="/account" className={styles.dashboardDesktopTopAction}>
            Account
          </Link>
          <div className={styles.dashboardMobileAvatar} aria-hidden="true">
            ТР
          </div>
        </div>
      </header>

      <div className={styles.dashboardUsageBanner}>
        <div className={styles.dashboardUsageBannerCopy}>
          <div className={styles.dashboardUsageBannerKicker}>Analyze quota</div>
          <div className={styles.dashboardUsageBannerMain}>
            <strong>{analyzeUsageText}</strong>
            <span>
              Cooldown {analyzeUsage ? formatSeconds(analyzeUsage.cooldownSeconds) : "—"}
              {analyzeUsage?.latestCreatedAt
                ? ` · Last ${new Date(analyzeUsage.latestCreatedAt).toLocaleTimeString("ru-RU", { hour: "2-digit", minute: "2-digit" })}`
                : ""}
            </span>
          </div>
        </div>
        <div className={`${styles.dashboardUsageBannerBadge} ${analyzeUsageBadgeClass}`}>
          {analyzeUsageLabel}
        </div>
      </div>
    </>
  );
}
