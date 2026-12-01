"use client";

import styles from "./Dashboard.module.css";
import type { FormatCurrencyFn } from "./types";

interface DashboardSummaryProps {
  expensesTotal: number;
  prevMonthTotal: number;
  currentPeriodLabel: string;
  activeStoreLabel: string;
  activeCurrencyLabel: string;
  transactionCount: number;
  averageTransactionValue: number;
  activeDays: number;
  hasCategoryChartData: boolean;
  hasExcludedCategories: boolean;
  isAllCategoriesFilter: boolean;
  currentPeriodLineWidth: number;
  previousPeriodLineWidth: number;
  deltaLabel: string;
  hasStrongestDay: boolean;
  strongestDayDateLabel: string;
  strongestDayAmountLabel: string;
  isLoading: boolean;
  isReadOnly: boolean;
  hasExpenses: boolean;
  onRefresh?: () => void;
  onExportExcel: () => void;
  formatCurrency: FormatCurrencyFn;
}

export default function DashboardSummary({
  expensesTotal,
  prevMonthTotal,
  currentPeriodLabel,
  activeStoreLabel,
  activeCurrencyLabel,
  transactionCount,
  averageTransactionValue,
  activeDays,
  hasCategoryChartData,
  hasExcludedCategories,
  isAllCategoriesFilter,
  currentPeriodLineWidth,
  previousPeriodLineWidth,
  deltaLabel,
  hasStrongestDay,
  strongestDayDateLabel,
  strongestDayAmountLabel,
  isLoading,
  isReadOnly,
  hasExpenses,
  onRefresh,
  onExportExcel,
  formatCurrency,
}: DashboardSummaryProps) {
  return (
    <section className={styles.dashboardMobileSummary}>
      <div className={styles.dashboardMobileSummaryMain}>
        <div className={styles.dashboardMobileSummaryHead}>
          <span>Общие расходы</span>
          <strong>{formatCurrency(expensesTotal)}</strong>
          <p>
            {currentPeriodLabel} • {activeStoreLabel} • {activeCurrencyLabel}
          </p>
        </div>

        <div className={styles.dashboardMobileSummaryPills}>
          <div className={styles.dashboardMobileSummaryPill}>
            <span>Чеки</span>
            <strong>{transactionCount}</strong>
          </div>
          <div className={styles.dashboardMobileSummaryPill}>
            <span>Средний чек</span>
            <strong>{formatCurrency(averageTransactionValue)}</strong>
          </div>
          <div className={styles.dashboardMobileSummaryPill}>
            <span>Активных дней</span>
            <strong>{activeDays}</strong>
          </div>
          {!hasCategoryChartData ? (
            <div className="empty-state">
              <p>
                {hasExcludedCategories && isAllCategoriesFilter
                  ? "Нет расходов после исключения выбранных категорий."
                  : "Нет расходов по выбранной категории."}
              </p>
            </div>
          ) : null}
        </div>

        <div className={styles.dashboardMobileSummaryCompare} aria-hidden="true">
          <div className={styles.dashboardMobileSummaryRow}>
            <span>Текущий</span>
            <div className={styles.dashboardMobileSummaryTrack}>
              <div
                className={`${styles.dashboardMobileSummaryFill} ${styles.dashboardMobileSummaryFillCurrent}`}
                style={{ width: `${currentPeriodLineWidth}%` }}
              />
            </div>
            <strong>{formatCurrency(expensesTotal)}</strong>
          </div>
          <div className={styles.dashboardMobileSummaryRow}>
            <span>Прошлый</span>
            <div className={styles.dashboardMobileSummaryTrack}>
              <div
                className={`${styles.dashboardMobileSummaryFill} ${styles.dashboardMobileSummaryFillPrevious}`}
                style={{ width: `${previousPeriodLineWidth}%` }}
              />
            </div>
            <strong>{formatCurrency(prevMonthTotal)}</strong>
          </div>
        </div>
      </div>

      <div className={styles.dashboardMobileSummarySide}>
        <div className={styles.dashboardMobileSummaryFoot}>
          <div className={styles.dashboardMobileSummaryFootItem}>
            <span>Изменение к прошлому периоду</span>
            <strong>{deltaLabel}</strong>
          </div>
          <div className={styles.dashboardMobileSummaryFootItem}>
            <span>Пиковый день</span>
            {hasStrongestDay ? (
              <>
                <strong>{strongestDayDateLabel}</strong>
                <p>{strongestDayAmountLabel}</p>
              </>
            ) : (
              <strong>Еще не определен</strong>
            )}
          </div>
        </div>

        <div className={styles.dashboardMobileSummaryActions}>
          <button type="button" className={styles.dashboardMobileActionBtn} onClick={onRefresh} disabled={isLoading}>
            {isLoading ? "Обновляем..." : "Обновить"}
          </button>
          <button
            type="button"
            className={`${styles.dashboardMobileActionBtn} ${styles.dashboardMobileActionBtnGhost}`}
            onClick={onExportExcel}
            disabled={isReadOnly || isLoading || !hasExpenses}
          >
            Экспорт
          </button>
        </div>
      </div>
    </section>
  );
}
