"use client";

import { useState } from "react";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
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
    <section className="dashboard-mobile-panel dashboard-mobile-compare">
      <div className="dashboard-mobile-compare-head">
        <div className="dashboard-mobile-panel-head-main">
          <span className="dashboard-mobile-panel-kicker">Сравнение категорий</span>
          <h3>{comparisonTitle}</h3>
        </div>
        <button
          type="button"
          className="dashboard-mobile-link-btn dashboard-mobile-compare-toggle"
          onClick={() => setIsOpen((prev) => !prev)}
          aria-expanded={isOpen}
          aria-controls="dashboard-category-comparison-content"
        >
          {isOpen ? "Свернуть" : "Показать"}
        </button>
      </div>

      <p className="dashboard-mobile-compare-subtitle">{comparisonSubtitle}</p>

      {isOpen ? (
        <div id="dashboard-category-comparison-content">
          <div className="dashboard-mobile-compare-content">
            {activeComparisonRows.length > 0 ? (
              <>
                <div className="dashboard-mobile-segmented" aria-label="Формат сравнения категорий">
                  <button
                    type="button"
                    className={`dashboard-mobile-segmented-btn ${comparisonView === "bars" ? "active" : ""}`}
                    onClick={() => setComparisonView("bars")}
                    aria-pressed={comparisonView === "bars"}
                  >
                    Диаграмма
                  </button>
                  <button
                    type="button"
                    className={`dashboard-mobile-segmented-btn ${comparisonView === "table" ? "active" : ""}`}
                    onClick={() => setComparisonView("table")}
                    aria-pressed={comparisonView === "table"}
                  >
                    Таблица
                  </button>
                </div>

                {comparisonView === "bars" ? (
                  <div className="category-comparison-chart">
                    <div className="dashboard-mobile-compare-legend">
                      <span>
                        <i className="current" aria-hidden="true" />
                        {comparisonLeftLabel}
                      </span>
                      <span>
                        <i className="previous" aria-hidden="true" />
                        {comparisonRightLabel}
                      </span>
                    </div>
                    <div className="category-comparison-chart-scroll">
                      <div className="category-comparison-chart-canvas" style={{ minWidth: chartWidth }}>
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
                                background: "#12151f",
                                border: "1px solid rgba(148, 163, 184, 0.16)",
                                borderRadius: 12,
                                color: "#f8fafc",
                              }}
                            />
                            <Bar dataKey="current" name={comparisonLeftLabel} fill="#a855f7" radius={[5, 5, 0, 0]} maxBarSize={34} />
                            <Bar dataKey="previous" name={comparisonRightLabel} fill="#94a3b8" radius={[5, 5, 0, 0]} maxBarSize={34} />
                          </BarChart>
                        </ResponsiveContainer>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="dashboard-mobile-compare-table">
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
                        {activeComparisonTableRows.map((row) => (
                          <tr
                            key={`dashboard-mobile-compare-${row.category}`}
                            className={row.category === "Итого" ? "comparison-total-row" : undefined}
                          >
                            <td>{row.category}</td>
                            <td style={{ textAlign: "right" }}>{formatCurrency(row.currentTotal)}</td>
                            <td style={{ textAlign: "right" }}>{formatCurrency(row.previousTotal)}</td>
                            <td
                              style={{ textAlign: "right" }}
                              className={row.delta > 0 ? "compare-negative" : row.delta < 0 ? "compare-positive" : "compare-neutral"}
                            >
                              {row.delta > 0 ? "↑ " : row.delta < 0 ? "↓ " : ""}
                              {formatCurrency(Math.abs(row.delta))}
                            </td>
                            <td
                              style={{ textAlign: "right" }}
                              className={row.delta > 0 ? "compare-negative" : row.delta < 0 ? "compare-positive" : "compare-neutral"}
                            >
                              {row.percent === null ? "—" : `${row.percent > 0 ? "+" : ""}${row.percent.toFixed(1)}%`}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </>
            ) : (
              <div className="dashboard-mobile-empty-card">{comparisonEmptyMessage}</div>
            )}
          </div>
        </div>
      ) : null}
    </section>
  );
}
