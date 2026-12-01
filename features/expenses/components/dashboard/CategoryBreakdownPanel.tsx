"use client";

import { Fragment } from "react";
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from "recharts";
import { CHART_COLORS } from "@/features/expenses/constants";
import type { CategoryPoint } from "@/features/expenses/utils";
import type { CategoryBreadcrumbItem, CategoryListItem, FormatCurrencyFn } from "./types";

interface CategoryBreakdownPanelProps {
  showFoodBackButton: boolean;
  foodBackButtonLabel: string;
  onFoodBackClick: () => void;
  categoryListItems: CategoryListItem[];
  visibleCategoryItems: CategoryListItem[];
  showAllCategories: boolean;
  onToggleShowAllCategories: () => void;
  breadcrumbItems: CategoryBreadcrumbItem[];
  categoryFilter: string;
  categoryFilterOptions: string[];
  excludedCategories: string[];
  isCategoryExcludeOpen: boolean;
  onToggleCategoryExcludeOpen: () => void;
  onToggleExcludedCategory: (category: string) => void;
  onClearExcludedCategories: () => void;
  categoryChartData: CategoryPoint[];
  activeCategoryLabel: string;
  activeCategoryChartValue: string;
  filteredCategoryTotal: number;
  onToggleCategoryFilter: (category: string) => void;
  formatCurrency: FormatCurrencyFn;
}

export default function CategoryBreakdownPanel({
  showFoodBackButton,
  foodBackButtonLabel,
  onFoodBackClick,
  categoryListItems,
  visibleCategoryItems,
  showAllCategories,
  onToggleShowAllCategories,
  breadcrumbItems,
  categoryFilter,
  categoryFilterOptions,
  excludedCategories,
  isCategoryExcludeOpen,
  onToggleCategoryExcludeOpen,
  onToggleExcludedCategory,
  onClearExcludedCategories,
  categoryChartData,
  activeCategoryLabel,
  activeCategoryChartValue,
  filteredCategoryTotal,
  onToggleCategoryFilter,
  formatCurrency,
}: CategoryBreakdownPanelProps) {
  return (
    <article className="dashboard-mobile-panel">
      <div className="dashboard-mobile-panel-head">
        <div className="dashboard-mobile-panel-head-main">
          <span className="dashboard-mobile-panel-kicker">Категории</span>
          <h3>Структура трат</h3>
        </div>
        <div className="dashboard-mobile-panel-actions">
          {showFoodBackButton ? (
            <button type="button" className="dashboard-drilldown-btn" onClick={onFoodBackClick}>
              {foodBackButtonLabel}
            </button>
          ) : null}
          {categoryListItems.length > 4 && (
            <button type="button" className="dashboard-mobile-link-btn" onClick={onToggleShowAllCategories}>
              {showAllCategories ? "Свернуть" : "Показать все"}
            </button>
          )}
        </div>
      </div>

      <nav className="category-breadcrumb category-breadcrumb-mobile" aria-label="Навигация по категориям">
        {breadcrumbItems.map((item, index) => (
          <Fragment key={item.key}>
            {index > 0 ? <span className="category-breadcrumb-separator">/</span> : null}
            {item.onClick ? (
              <button type="button" className="category-breadcrumb-item" onClick={item.onClick}>
                {item.label}
              </button>
            ) : (
              <span className="category-breadcrumb-current" aria-current="page">
                {item.label}
              </span>
            )}
          </Fragment>
        ))}
      </nav>

      {categoryFilter === "all" && categoryFilterOptions.length > 0 ? (
        <div className="dashboard-category-exclude-box">
          <button
            type="button"
            className={`dashboard-category-exclude-toggle ${
              isCategoryExcludeOpen || excludedCategories.length > 0 ? "active" : ""
            }`}
            onClick={onToggleCategoryExcludeOpen}
            aria-expanded={isCategoryExcludeOpen}
          >
            {excludedCategories.length > 0 ? `Все, кроме: ${excludedCategories.length}` : "Все, кроме"}
          </button>
          {(isCategoryExcludeOpen || excludedCategories.length > 0) && (
            <>
              <div className="dashboard-category-exclude-chips">
                {categoryFilterOptions.map((category) => {
                  const isExcluded = excludedCategories.includes(category);
                  return (
                    <button
                      key={`mobile-exclude-category-${category}`}
                      type="button"
                      className={`dashboard-category-exclude-chip ${isExcluded ? "active" : ""}`}
                      onClick={() => onToggleExcludedCategory(category)}
                      aria-pressed={isExcluded}
                    >
                      {category}
                    </button>
                  );
                })}
              </div>
              {excludedCategories.length > 0 ? (
                <button
                  type="button"
                  className="dashboard-category-exclude-clear"
                  onClick={onClearExcludedCategories}
                >
                  Сбросить исключения
                </button>
              ) : null}
            </>
          )}
        </div>
      ) : null}

      {categoryChartData.length > 0 ? (
        <>
          <div className="dashboard-mobile-donut-wrap">
            <ResponsiveContainer width="100%" height={220}>
              <PieChart>
                <Pie
                  data={categoryChartData}
                  cx="50%"
                  cy="50%"
                  innerRadius={54}
                  outerRadius={84}
                  paddingAngle={3}
                  dataKey="value"
                  label={false}
                  labelLine={false}
                >
                  {categoryChartData.map((entry, index) => (
                    <Cell
                      key={`mobile-cell-${entry.name}`}
                      fill={CHART_COLORS[index % CHART_COLORS.length]}
                      onClick={() => onToggleCategoryFilter(entry.name)}
                      style={{ cursor: "pointer" }}
                    />
                  ))}
                </Pie>
                <Tooltip formatter={(value) => formatCurrency(Number(value))} />
              </PieChart>
            </ResponsiveContainer>
            <div className="dashboard-mobile-donut-center">
              <span>{activeCategoryLabel}</span>
              <strong>{formatCurrency(filteredCategoryTotal, 0)}</strong>
            </div>
          </div>

          <div className={`dashboard-mobile-category-list ${showAllCategories ? "is-scrollable" : ""}`}>
            {visibleCategoryItems.map((entry, index) => {
              const isActiveCategory = activeCategoryChartValue === entry.name;

              return (
                <button
                  key={`mobile-top-${entry.name}`}
                  type="button"
                  className={`dashboard-mobile-category-btn ${isActiveCategory ? "active" : ""}`}
                  onClick={() => onToggleCategoryFilter(entry.name)}
                >
                  <span
                    className="dashboard-mobile-category-dot"
                    style={{ background: CHART_COLORS[index % CHART_COLORS.length] }}
                  />
                  <div>
                    <strong>{entry.name}</strong>
                    <span>{entry.share.toFixed(0)}%</span>
                  </div>
                  <b>{formatCurrency(entry.value)}</b>
                </button>
              );
            })}
          </div>
        </>
      ) : (
        <div className="dashboard-mobile-empty-card">
          {excludedCategories.length > 0 && categoryFilter === "all"
            ? "Нет расходов после исключения выбранных категорий."
            : "Нет расходов по выбранной категории."}
        </div>
      )}
    </article>
  );
}
