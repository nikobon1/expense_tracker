"use client";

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
    <section className="dashboard-mobile-summary">
      <div className="dashboard-mobile-summary-main">
        <div className="dashboard-mobile-summary-head">
          <span>Общие расходы</span>
          <strong>{formatCurrency(expensesTotal)}</strong>
          <p>
            {currentPeriodLabel} • {activeStoreLabel} • {activeCurrencyLabel}
          </p>
        </div>

        <div className="dashboard-mobile-summary-pills">
          <div className="dashboard-mobile-summary-pill">
            <span>Чеки</span>
            <strong>{transactionCount}</strong>
          </div>
          <div className="dashboard-mobile-summary-pill">
            <span>Средний чек</span>
            <strong>{formatCurrency(averageTransactionValue)}</strong>
          </div>
          <div className="dashboard-mobile-summary-pill">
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

        <div className="dashboard-mobile-summary-compare" aria-hidden="true">
          <div className="dashboard-mobile-summary-row">
            <span>Текущий</span>
            <div className="dashboard-mobile-summary-track">
              <div className="dashboard-mobile-summary-fill current" style={{ width: `${currentPeriodLineWidth}%` }} />
            </div>
            <strong>{formatCurrency(expensesTotal)}</strong>
          </div>
          <div className="dashboard-mobile-summary-row">
            <span>Прошлый</span>
            <div className="dashboard-mobile-summary-track">
              <div className="dashboard-mobile-summary-fill previous" style={{ width: `${previousPeriodLineWidth}%` }} />
            </div>
            <strong>{formatCurrency(prevMonthTotal)}</strong>
          </div>
        </div>
      </div>

      <div className="dashboard-mobile-summary-side">
        <div className="dashboard-mobile-summary-foot">
          <div className="dashboard-mobile-summary-foot-item">
            <span>Изменение к прошлому периоду</span>
            <strong>{deltaLabel}</strong>
          </div>
          <div className="dashboard-mobile-summary-foot-item">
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

        <div className="dashboard-mobile-summary-actions">
          <button type="button" className="dashboard-mobile-action-btn" onClick={onRefresh} disabled={isLoading}>
            {isLoading ? "Обновляем..." : "Обновить"}
          </button>
          <button
            type="button"
            className="dashboard-mobile-action-btn ghost"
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
