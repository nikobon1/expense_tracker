"use client";

import { useRef } from "react";
import styles from "./Dashboard.module.css";
import { DASHBOARD_RANGE_PRESET_OPTIONS, formatPeriodLabel } from "./dashboard-helpers";
import type { DashboardRangePreset } from "./types";

interface DashboardFiltersProps {
  startDate: string;
  endDate: string;
  activeRangePreset: DashboardRangePreset;
  activeStore: string;
  storeOptions: string[];
  selectedCurrency: string;
  currencyOptions: string[];
  onStartDateChange: (value: string) => void;
  onEndDateChange: (value: string) => void;
  onPresetChange: (value: DashboardRangePreset) => void;
  onStoreChange: (value: string) => void;
  onCurrencyChange: (value: string) => void;
}

export default function DashboardFilters({
  startDate,
  endDate,
  activeRangePreset,
  activeStore,
  storeOptions,
  selectedCurrency,
  currencyOptions,
  onStartDateChange,
  onEndDateChange,
  onPresetChange,
  onStoreChange,
  onCurrencyChange,
}: DashboardFiltersProps) {
  const startDateInputRef = useRef<HTMLInputElement | null>(null);
  const endDateInputRef = useRef<HTMLInputElement | null>(null);

  const openDatePicker = (input: HTMLInputElement | null) => {
    if (!input) return;

    input.focus({ preventScroll: true });

    if (typeof input.showPicker === "function") {
      input.showPicker();
      return;
    }

    input.click();
  };

  return (
    <section className={styles.dashboardMobileControls}>
      <div className={styles.dashboardMobileDateRow}>
        <div
          className={`${styles.dashboardMobileDateCard} ${styles.dashboardDateTrigger}`}
          role="button"
          tabIndex={0}
          onClick={() => openDatePicker(startDateInputRef.current)}
          onKeyDown={(event) => {
            if (event.key === "Enter" || event.key === " ") {
              event.preventDefault();
              openDatePicker(startDateInputRef.current);
            }
          }}
        >
          <label htmlFor="dashboard-start-date">Начало периода</label>
          <span className={styles.dashboardDateValue}>{formatPeriodLabel(startDate)}</span>
          <input
            className={styles.dashboardDateInputOverlay}
            id="dashboard-start-date"
            ref={startDateInputRef}
            type="date"
            aria-label="Начало периода"
            name="dashboardStartDate"
            value={startDate}
            onChange={(e) => onStartDateChange(e.target.value)}
          />
        </div>
        <div
          className={`${styles.dashboardMobileDateCard} ${styles.dashboardDateTrigger}`}
          role="button"
          tabIndex={0}
          onClick={() => openDatePicker(endDateInputRef.current)}
          onKeyDown={(event) => {
            if (event.key === "Enter" || event.key === " ") {
              event.preventDefault();
              openDatePicker(endDateInputRef.current);
            }
          }}
        >
          <label htmlFor="dashboard-end-date">Конец периода</label>
          <span className={styles.dashboardDateValue}>{formatPeriodLabel(endDate)}</span>
          <input
            className={styles.dashboardDateInputOverlay}
            id="dashboard-end-date"
            ref={endDateInputRef}
            type="date"
            aria-label="Конец периода"
            name="dashboardEndDate"
            value={endDate}
            onChange={(e) => onEndDateChange(e.target.value)}
          />
        </div>
      </div>

      <div className={styles.dashboardMobileFilterCard}>
        <label htmlFor="dashboard-range-preset-mobile">Быстрый период</label>
        <select
          id="dashboard-range-preset-mobile"
          className={styles.dashboardMobileSelect}
          value={activeRangePreset}
          onChange={(e) => onPresetChange(e.target.value as DashboardRangePreset)}
        >
          {DASHBOARD_RANGE_PRESET_OPTIONS.map((option) => (
            <option key={`mobile-range-${option.value}`} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      </div>

      <div className={styles.dashboardMobileFilterCard}>
        <label htmlFor="dashboard-store-select">Магазин</label>
        <select
          id="dashboard-store-select"
          className={styles.dashboardMobileSelect}
          aria-label="Магазин"
          name="dashboardStore"
          value={activeStore}
          onChange={(e) => onStoreChange(e.target.value)}
        >
          <option value="all">Все магазины</option>
          {storeOptions.map((store) => (
            <option key={store} value={store}>
              {store}
            </option>
          ))}
        </select>
      </div>
      <div className={styles.dashboardMobileFilterCard}>
        <label htmlFor="dashboard-currency-select">Currency</label>
        <select
          id="dashboard-currency-select"
          className={styles.dashboardMobileSelect}
          aria-label="Currency"
          name="dashboardCurrency"
          value={selectedCurrency}
          onChange={(e) => onCurrencyChange(e.target.value)}
        >
          {currencyOptions.map((currency) => (
            <option key={currency} value={currency}>
              {currency}
            </option>
          ))}
        </select>
      </div>
    </section>
  );
}
