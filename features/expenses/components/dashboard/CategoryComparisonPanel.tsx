"use client";

import { useState } from "react";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import styles from "./Dashboard.module.css";
import { truncateLabel } from "./dashboard-helpers";
import type { CategoryComparisonChartDatum, CategoryComparisonRow, FormatCurrencyFn } from "./types";

interface CategoryComparisonPanelProps {
  comparisonTitle: string;
  comparisonSubtitle: string;
  comparisonEmptyMessage: string;
  comparisonLeftLabel: string;
  comparisonRightLabel: string;
  activeComparisonRows: CategoryComparisonRow[];
  activeComparisonTableRows: CategoryComparisonRow[];
  activeComparisonChartData: CategoryComparisonChartDatum[];
  formatCurrency: FormatCurrencyFn;
}

export default function CategoryComparisonPanel({
  comparisonTitle,
  comparisonSubtitle,
  comparisonEmptyMessage,
  comparisonLeftLabel,
  comparisonRightLabel,
  activeComparisonRows,
  activeComparisonTableRows,
  activeComparisonChartData,
  formatCurrency,
}: CategoryComparisonPanelProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [comparisonView, setComparisonView] = useState<"table" | "bars">("bars");

  const chartWidth = Math.max(activeComparisonChartData.length * 96, 560);

  return (
    <section className={`${styles.dashboardMobilePanel} ${styles.dashboardMobileCompare}`}>
      <div className={styles.dashboardMobileCompareHead}>
        <div className={styles.dashboardMobilePanelHeadMain}>
          <span className={styles.dashboardMobilePanelKicker}>Сравнение категорий</span>
          <h3>{comparisonTitle}</h3>
        </div>
        <button
          type="button"
          className={`${styles.dashboardMobileLinkBtn} ${styles.dashboardMobileCompareToggle}`}
          onClick={() => setIsOpen((prev) => !prev)}
          aria-expanded={isOpen}
          aria-controls="dashboard-category-comparison-content"
        >
          {isOpen ? "Свернуть" : "Показать"}
        </button>
      </div>

      <p className={styles.dashboardMobileCompareSubtitle}>{comparisonSubtitle}</p>

      {isOpen ? (
        <div id="dashboard-category-comparison-content">
          <div className={styles.dashboardMobileCompareContent}>
            {activeComparisonRows.length > 0 ? (
              <>
                <div className={styles.dashboardMobileSegmented} aria-label="Формат сравнения категорий">
                  <button
                    type="button"
                    className={`${styles.dashboardMobileSegmentedBtn} ${
                      comparisonView === "bars" ? styles.dashboardMobileSegmentedBtnActive : ""
                    }`}
                    onClick={() => setComparisonView("bars")}
                    aria-pressed={comparisonView === "bars"}
                  >
                    Диаграмма
                  </button>
                  <button
                    type="button"
                    className={`${styles.dashboardMobileSegmentedBtn} ${
                      comparisonView === "table" ? styles.dashboardMobileSegmentedBtnActive : ""
                    }`}
                    onClick={() => setComparisonView("table")}
                    aria-pressed={comparisonView === "table"}
                  >
                    Таблица
                  </button>
                </div>

                {comparisonView === "bars" ? (
                  <div className={styles.categoryComparisonChart}>
                    <div className={styles.dashboardMobileCompareLegend}>
                      <span>
                        <i className={styles.dashboardMobileCompareLegendCurrent} aria-hidden="true" />
                        {comparisonLeftLabel}
                      </span>
                      <span>
                        <i className={styles.dashboardMobileCompareLegendPrevious} aria-hidden="true" />
                        {comparisonRightLabel}
                      </span>
                    </div>
                    <div className={styles.categoryComparisonChartScroll}>
                      <div className={styles.categoryComparisonChartCanvas} style={{ minWidth: chartWidth }}>
                        <ResponsiveContainer width="100%" height={280}>
                          <BarChart
                            data={activeComparisonChartData}
                            margin={{ top: 12, right: 12, left: 0, bottom: 6 }}
                            barGap={4}
                            barCategoryGap="24%"
                          >
                            <CartesianGrid stroke="rgba(148, 163, 184, 0.12)" vertical={false} />
                            <XAxis
                              dataKey="category"
                              tickFormatter={(value) => truncateLabel(String(value), 12)}
                              tick={{ fill: "#8f98aa", fontSize: 11 }}
                              axisLine={false}
                              tickLine={false}
                              interval={0}
                            />
                            <YAxis
                              tick={{ fill: "#8f98aa", fontSize: 11 }}
                              axisLine={false}
                              tickLine={false}
                              width={52}
                              tickFormatter={(value) => formatCurrency(Number(value), 0)}
                            />
                            <Tooltip
                              formatter={(value, name) => [formatCurrency(Number(value)), name]}
                              labelFormatter={(label) => `Категория: ${label}`}
                              contentStyle={{
                                background: "var(--bg-surface)",
                                border: "1px solid var(--border-strong)",
                                borderRadius: 12,
                                color: "var(--text-primary)",
                                fontVariantNumeric: "tabular-nums",
                              }}
                            />
                            <Bar dataKey="current" name={comparisonLeftLabel} fill="var(--accent-primary)" radius={[5, 5, 0, 0]} maxBarSize={34} />
                            <Bar dataKey="previous" name={comparisonRightLabel} fill="var(--text-tertiary)" radius={[5, 5, 0, 0]} maxBarSize={34} />
                          </BarChart>
                        </ResponsiveContainer>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className={styles.dashboardMobileCompareTable}>
                    <table>
                      <thead>
                        <tr>
                          <th>Категория</th>
                          <th style={{ textAlign: "right" }}>{comparisonLeftLabel}</th>
                          <th style={{ textAlign: "right" }}>{comparisonRightLabel}</th>
                          <th style={{ textAlign: "right" }}>Δ</th>
                          <th style={{ textAlign: "right" }}>Δ%</th>
                        </tr>
                      </thead>
                      <tbody>
                        {activeComparisonTableRows.map((row) => {
                          const deltaClass =
                            row.delta > 0
                              ? styles.compareNegative
                              : row.delta < 0
                                ? styles.comparePositive
                                : styles.compareNeutral;

                          return (
                            <tr
                              key={`dashboard-mobile-compare-${row.category}`}
                              className={row.category === "Итого" ? styles.comparisonTotalRow : undefined}
                            >
                              <td>{row.category}</td>
                              <td style={{ textAlign: "right" }} data-label={comparisonLeftLabel}>{formatCurrency(row.currentTotal)}</td>
                              <td style={{ textAlign: "right" }} data-label={comparisonRightLabel}>{formatCurrency(row.previousTotal)}</td>
                              <td style={{ textAlign: "right" }} className={deltaClass}>
                                {row.delta > 0 ? "↑ " : row.delta < 0 ? "↓ " : ""}
                                {formatCurrency(Math.abs(row.delta))}
                              </td>
                              <td style={{ textAlign: "right" }} className={deltaClass}>
                                {row.percent === null ? "—" : `${row.percent > 0 ? "+" : ""}${row.percent.toFixed(1)}%`}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </>
            ) : (
              <div className={styles.dashboardMobileEmptyCard}>{comparisonEmptyMessage}</div>
            )}
          </div>
        </div>
      ) : null}
    </section>
  );
}
