"use client";

import { type SetStateAction, useCallback, useMemo, useState } from "react";
import {
  buildAxisTicks,
  DAILY_CHART_CLIP_LIMIT,
  DAILY_CHART_STEP,
  DASHBOARD_RANGE_PRESET_OPTIONS,
  formatDashboardDate,
  formatPeriodLabel,
  getDashboardPresetRange,
  getLocalTodayIso,
  shiftDateByMonths,
} from "@/features/expenses/components/dashboard/dashboard-helpers";
import type {
  CategoryBreadcrumbItem,
  CategoryComparisonChartDatum,
  CategoryComparisonRow,
  CategoryListItem,
  DailyChartPoint,
  DashboardAssistantSnapshot,
  DashboardRangePreset,
  FormatCurrencyFn,
  LedgerReceiptGroup,
  LedgerSortDirection,
  LedgerSortField,
} from "@/features/expenses/components/dashboard/types";
import type { Expense } from "@/features/expenses/types";
import { buildCategoryData, buildDailyData, buildSubcategoryData } from "@/features/expenses/utils";
import { formatCurrencyAmount } from "@/lib/currency";

interface UseDashboardAnalyticsParams {
  startDate: string;
  endDate: string;
  selectedStore: string;
  selectedCurrency: string;
  stores: string[];
  currencies: string[];
  expenses: Expense[];
  prevMonthTotal: number;
  prevPeriodCategoryTotals: Array<{ store_name?: string | null; category: string; baseCategory?: string; total: number }>;
  currencyCode: string;
  onStartDateChange: (value: string) => void;
  onEndDateChange: (value: string) => void;
}

export function useDashboardAnalytics({
  startDate,
  endDate,
  selectedStore,
  selectedCurrency,
  stores,
  currencies,
  expenses,
  prevMonthTotal,
  prevPeriodCategoryTotals,
  currencyCode,
  onStartDateChange,
  onEndDateChange,
}: UseDashboardAnalyticsParams) {
  const [rawCategoryFilter, setRawCategoryFilter] = useState<string>("all");
  const [rawFoodSubcategoryFilter, setRawFoodSubcategoryFilter] = useState<string>("all");
  const [rawExcludedCategories, setRawExcludedCategories] = useState<string[]>([]);
  const [rawIsCategoryExcludeOpen, setRawIsCategoryExcludeOpen] = useState(false);
  const [showAllCategoriesState, setShowAllCategoriesState] = useState<{ scopeKey: string; value: boolean }>({
    scopeKey: "",
    value: false,
  });
  const [rawLedgerStoreFilter, setRawLedgerStoreFilter] = useState<string>("all");
  const [ledgerSortField, setLedgerSortField] = useState<LedgerSortField>("date");
  const [ledgerSortDirection, setLedgerSortDirection] = useState<LedgerSortDirection>("desc");
  const [expandedLedgerState, setExpandedLedgerState] = useState<{ scopeKey: string; ids: number[] }>({
    scopeKey: "",
    ids: [],
  });

  const formatCurrency = useCallback<FormatCurrencyFn>(
    (value, minimumFractionDigits = 2, maximumFractionDigits = minimumFractionDigits) =>
      formatCurrencyAmount(value, currencyCode, {
        minimumFractionDigits,
        maximumFractionDigits,
      }),
    [currencyCode]
  );

  const formatCurrencyChange = useCallback(
    (value: number) => `${value >= 0 ? "+" : "-"}${formatCurrency(Math.abs(value))}`,
    [formatCurrency]
  );

  const expensesTotal = useMemo(
    () => expenses.reduce((sum, exp) => sum + exp.price, 0),
    [expenses]
  );

  const amountChange = expensesTotal - prevMonthTotal;
  const percentChange = prevMonthTotal > 0 ? (amountChange / prevMonthTotal) * 100 : 0;
  const prevPeriodStart = shiftDateByMonths(startDate, -1);
  const prevPeriodEnd = shiftDateByMonths(endDate, -1);
  const currentPeriodLabel = `${formatPeriodLabel(startDate)} - ${formatPeriodLabel(endDate)}`;
  const previousPeriodLabel = `${formatPeriodLabel(prevPeriodStart)} - ${formatPeriodLabel(prevPeriodEnd)}`;
  const periodCompareMax = Math.max(expensesTotal, prevMonthTotal, 0);
  const currentPeriodWidth = periodCompareMax > 0 ? (expensesTotal / periodCompareMax) * 100 : 0;
  const previousPeriodWidth = periodCompareMax > 0 ? (prevMonthTotal / periodCompareMax) * 100 : 0;
  const currentPeriodLineWidth = expensesTotal > 0 ? Math.max(currentPeriodWidth, 8) : 0;
  const previousPeriodLineWidth = prevMonthTotal > 0 ? Math.max(previousPeriodWidth, 8) : 0;

  const allCategoryData = useMemo(
    () => buildCategoryData(expenses).sort((a, b) => b.value - a.value),
    [expenses]
  );

  const categoryFilterOptions = useMemo(
    () => [...allCategoryData.map((point) => point.name)].sort((a, b) => a.localeCompare(b, "ru")),
    [allCategoryData]
  );

  const categoryFilter = useMemo(() => {
    if (rawCategoryFilter !== "all" && categoryFilterOptions.includes(rawCategoryFilter)) {
      return rawCategoryFilter;
    }
    return "all";
  }, [categoryFilterOptions, rawCategoryFilter]);

  const foodBreakdownMode: "combined" | "breakdown" = categoryFilter === "Еда" ? "breakdown" : "combined";

  const foodExpenses = useMemo(
    () => expenses.filter((expense) => expense.category === "Еда"),
    [expenses]
  );

  const foodSubcategoryOptions = useMemo(
    () =>
      [...new Set(foodExpenses.map((expense) => String(expense.baseCategory ?? expense.category ?? "").trim()).filter(Boolean))].sort((a, b) =>
        a.localeCompare(b, "ru")
      ),
    [foodExpenses]
  );

  const foodSubcategoryFilter = useMemo(() => {
    if (categoryFilter !== "Еда" || foodBreakdownMode !== "breakdown") return "all";
    if (rawFoodSubcategoryFilter !== "all" && foodSubcategoryOptions.includes(rawFoodSubcategoryFilter)) {
      return rawFoodSubcategoryFilter;
    }
    return "all";
  }, [categoryFilter, foodBreakdownMode, foodSubcategoryOptions, rawFoodSubcategoryFilter]);

  const excludedCategories = useMemo(
    () => rawExcludedCategories.filter((category) => categoryFilterOptions.includes(category)),
    [categoryFilterOptions, rawExcludedCategories]
  );

  const isCategoryExcludeOpen = categoryFilter === "all" && rawIsCategoryExcludeOpen;

  const categoryScopeKey = `${categoryFilter}|${selectedStore}|${startDate}|${endDate}`;
  const showAllCategories =
    showAllCategoriesState.scopeKey === categoryScopeKey ? showAllCategoriesState.value : false;

  const setShowAllCategories = useCallback(
    (updater: SetStateAction<boolean>) => {
      setShowAllCategoriesState((prev) => {
        const currentValue = prev.scopeKey === categoryScopeKey ? prev.value : false;
        const nextValue = typeof updater === "function" ? updater(currentValue) : updater;
        return { scopeKey: categoryScopeKey, value: nextValue };
      });
    },
    [categoryScopeKey]
  );

  const categoryData = useMemo(() => {
    const scopedExpenses =
      categoryFilter === "all"
        ? expenses
        : categoryFilter === "Еда"
          ? foodExpenses
          : expenses.filter((expense) => expense.category === categoryFilter);

    const grouped =
      categoryFilter === "Еда" && foodBreakdownMode === "breakdown"
        ? buildSubcategoryData(scopedExpenses)
        : buildCategoryData(scopedExpenses);

    return grouped.sort((a, b) => b.value - a.value);
  }, [categoryFilter, expenses, foodBreakdownMode, foodExpenses]);

  const categoryChartSource = useMemo(() => {
    if (categoryFilter !== "all") return categoryData;
    if (excludedCategories.length === 0) return categoryData;

    const excludedSet = new Set(excludedCategories);
    return categoryData.filter((point) => !excludedSet.has(point.name));
  }, [categoryFilter, categoryData, excludedCategories]);

  const categoryChartData = useMemo(
    () => [...categoryChartSource].sort((a, b) => b.value - a.value || a.name.localeCompare(b.name, "ru")),
    [categoryChartSource]
  );

  const categoryFilteredExpenses = useMemo(() => {
    if (categoryFilter === "all") return expenses;
    if (categoryFilter !== "Еда") return expenses.filter((expense) => expense.category === categoryFilter);
    if (foodBreakdownMode === "breakdown" && foodSubcategoryFilter !== "all") {
      return foodExpenses.filter((expense) => String(expense.baseCategory ?? expense.category ?? "").trim() === foodSubcategoryFilter);
    }
    return foodExpenses;
  }, [categoryFilter, expenses, foodBreakdownMode, foodExpenses, foodSubcategoryFilter]);

  const todayIso = getLocalTodayIso();
  const activeRangePreset = useMemo<DashboardRangePreset>(() => {
    for (const option of DASHBOARD_RANGE_PRESET_OPTIONS) {
      if (option.value === "custom") continue;
      const range = getDashboardPresetRange(option.value, todayIso);
      if (range.start === startDate && range.end === endDate) {
        return option.value;
      }
    }

    return "custom";
  }, [endDate, startDate, todayIso]);

  const isFoodBreakdownActive = categoryFilter === "Еда" && foodBreakdownMode === "breakdown";
  const activeCategoryChartValue = isFoodBreakdownActive ? foodSubcategoryFilter : categoryFilter;

  const toggleCategoryFilter = useCallback(
    (category: string) => {
      if (isFoodBreakdownActive) {
        setRawFoodSubcategoryFilter((prev) => (prev === category ? "all" : category));
        return;
      }

      const nextCategory = categoryFilter === category ? "all" : category;
      setRawFoodSubcategoryFilter("all");
      setRawCategoryFilter(nextCategory);
      if (nextCategory !== "all") {
        setRawIsCategoryExcludeOpen(false);
      }
    },
    [categoryFilter, isFoodBreakdownActive]
  );

  const toggleExcludedCategory = useCallback(
    (category: string) => {
      setRawExcludedCategories((prev) => {
        const current = prev.filter((entry) => categoryFilterOptions.includes(entry));
        return current.includes(category)
          ? current.filter((entry) => entry !== category)
          : [...current, category].sort((a, b) => a.localeCompare(b, "ru"));
      });
    },
    [categoryFilterOptions]
  );

  const setExcludedCategories = useCallback((categories: string[]) => {
    setRawExcludedCategories(categories);
  }, []);

  const setIsCategoryExcludeOpen = useCallback((updater: SetStateAction<boolean>) => {
    setRawIsCategoryExcludeOpen(updater);
  }, []);

  const handleDashboardStartDateChange = useCallback(
    (value: string) => {
      if (!value) {
        onStartDateChange(value);
        return;
      }

      if (endDate && value > endDate) {
        onEndDateChange(value);
      }

      onStartDateChange(value);
    },
    [endDate, onEndDateChange, onStartDateChange]
  );

  const handleDashboardEndDateChange = useCallback(
    (value: string) => {
      if (!value) {
        onEndDateChange(value);
        return;
      }

      if (startDate && value < startDate) {
        onStartDateChange(value);
      }

      onEndDateChange(value);
    },
    [onEndDateChange, onStartDateChange, startDate]
  );

  const handleDashboardPresetChange = useCallback(
    (value: DashboardRangePreset) => {
      if (value === "custom") return;

      const range = getDashboardPresetRange(value, todayIso);
      onStartDateChange(range.start);
      onEndDateChange(range.end);
    },
    [onEndDateChange, onStartDateChange, todayIso]
  );

  const filteredCategoryTotal = useMemo(
    () => categoryChartData.reduce((sum, point) => sum + point.value, 0),
    [categoryChartData]
  );

  const prevCategoryTotalMap = useMemo(() => {
    const totals = new Map<string, number>();
    for (const point of prevPeriodCategoryTotals) {
      const category =
        categoryFilter === "Еда" && foodBreakdownMode === "breakdown"
          ? String(point.baseCategory ?? point.category ?? "").trim()
          : String(point.category ?? "").trim();
      const total = Number(point.total ?? 0);
      if (!category || !Number.isFinite(total)) continue;
      totals.set(category, (totals.get(category) ?? 0) + total);
    }
    return totals;
  }, [categoryFilter, foodBreakdownMode, prevPeriodCategoryTotals]);

  const categoryComparisonRows = useMemo<CategoryComparisonRow[]>(() => {
    const currentTotals = new Map<string, number>();
    const comparisonCategoryData =
      categoryFilter === "Еда" && foodBreakdownMode === "breakdown"
        ? buildSubcategoryData(foodExpenses)
        : categoryData;

    for (const point of comparisonCategoryData) {
      if (categoryFilter !== "all" && categoryFilter !== "Еда" && point.name !== categoryFilter) continue;
      currentTotals.set(point.name, point.value);
    }

    const allCategories =
      categoryFilter === "all" || (categoryFilter === "Еда" && foodBreakdownMode === "breakdown")
        ? new Set<string>([...currentTotals.keys(), ...prevCategoryTotalMap.keys()])
        : new Set<string>([categoryFilter]);

    return Array.from(allCategories)
      .map((category) => {
        const currentTotal = currentTotals.get(category) ?? 0;
        const previousTotal = prevCategoryTotalMap.get(category) ?? 0;
        const delta = currentTotal - previousTotal;
        const percent = previousTotal > 0 ? (delta / previousTotal) * 100 : null;

        return {
          category,
          currentTotal,
          previousTotal,
          delta,
          percent,
          sortValue: currentTotal + previousTotal,
        };
      })
      .filter((row) => row.currentTotal > 0 || row.previousTotal > 0)
      .sort((a, b) => b.sortValue - a.sortValue);
  }, [categoryData, categoryFilter, foodBreakdownMode, foodExpenses, prevCategoryTotalMap]);

  const comparisonTotalRow = useMemo<CategoryComparisonRow>(() => {
    const currentTotal = categoryComparisonRows.reduce((sum, row) => sum + row.currentTotal, 0);
    const previousTotal = categoryComparisonRows.reduce((sum, row) => sum + row.previousTotal, 0);
    const delta = currentTotal - previousTotal;
    const percent = previousTotal > 0 ? (delta / previousTotal) * 100 : null;

    return {
      category: "Итого",
      currentTotal,
      previousTotal,
      delta,
      percent,
      sortValue: currentTotal + previousTotal,
    };
  }, [categoryComparisonRows]);

  const comparisonScopeLabel = useMemo(() => {
    const scope: string[] = [];

    if (selectedStore !== "all") {
      scope.push(`Магазин: ${selectedStore}`);
    }

    if (categoryFilter !== "all") {
      scope.push(`Категория: ${categoryFilter}`);
    }

    return scope.join(" • ");
  }, [categoryFilter, selectedStore]);

  const activeComparisonRows = categoryComparisonRows;
  const activeComparisonTableRows = useMemo(
    () => (activeComparisonRows.length > 0 ? [comparisonTotalRow, ...activeComparisonRows] : []),
    [activeComparisonRows, comparisonTotalRow]
  );
  const comparisonLeftLabel = currentPeriodLabel;
  const comparisonRightLabel = previousPeriodLabel;
  const comparisonTitle = "Сравнение категорий по периодам";
  const comparisonSubtitle = useMemo(
    () => `${currentPeriodLabel} по сравнению с ${previousPeriodLabel}${comparisonScopeLabel ? ` • ${comparisonScopeLabel}` : ""}`,
    [comparisonScopeLabel, currentPeriodLabel, previousPeriodLabel]
  );
  const comparisonEmptyMessage = "Нет данных для сравнения категорий за выбранные периоды.";
  const activeComparisonChartData = useMemo<CategoryComparisonChartDatum[]>(
    () =>
      activeComparisonRows.map((row) => ({
        category: row.category,
        current: Number(row.currentTotal.toFixed(2)),
        previous: Number(row.previousTotal.toFixed(2)),
      })),
    [activeComparisonRows]
  );

  const dailyData = useMemo(
    () => buildDailyData(categoryFilteredExpenses, startDate, endDate),
    [categoryFilteredExpenses, endDate, startDate]
  );

  const dailyChartData = useMemo<DailyChartPoint[]>(
    () =>
      dailyData.map((point) => ({
        ...point,
        chartAmount: Math.min(point.amount, DAILY_CHART_CLIP_LIMIT),
        isClipped: point.amount > DAILY_CHART_CLIP_LIMIT,
      })),
    [dailyData]
  );

  const storeOptions = useMemo(() => {
    const baseStores = [...new Set(stores.map((store) => String(store ?? "").trim()).filter(Boolean))].sort((a, b) =>
      a.localeCompare(b, "ru")
    );

    if (selectedStore !== "all" && !baseStores.includes(selectedStore)) {
      return [...baseStores, selectedStore].sort((a, b) => a.localeCompare(b, "ru"));
    }

    return baseStores;
  }, [selectedStore, stores]);

  const currencyOptions = useMemo(() => {
    const normalized = [...new Set(currencies.map((currency) => String(currency ?? "").trim()).filter(Boolean))].sort((a, b) =>
      a.localeCompare(b, "en")
    );

    if (selectedCurrency && !normalized.includes(selectedCurrency)) {
      return [...normalized, selectedCurrency].sort((a, b) => a.localeCompare(b, "en"));
    }

    return normalized;
  }, [currencies, selectedCurrency]);

  const ledgerStoreOptions = useMemo(
    () =>
      [...new Set(categoryFilteredExpenses.map((expense) => String(expense.store ?? "").trim()).filter(Boolean))].sort((a, b) =>
        a.localeCompare(b, "ru")
      ),
    [categoryFilteredExpenses]
  );

  const ledgerStoreFilter = useMemo(() => {
    if (rawLedgerStoreFilter !== "all" && ledgerStoreOptions.includes(rawLedgerStoreFilter)) {
      return rawLedgerStoreFilter;
    }
    return "all";
  }, [ledgerStoreOptions, rawLedgerStoreFilter]);

  const setLedgerStoreFilter = useCallback((value: string) => {
    setRawLedgerStoreFilter(value);
  }, []);

  const ledgerScopeKey = `${categoryFilter}|${endDate}|${ledgerSortDirection}|${ledgerSortField}|${ledgerStoreFilter}|${selectedStore}|${startDate}`;
  const expandedLedgerReceipts = useMemo(
    () => (expandedLedgerState.scopeKey === ledgerScopeKey ? expandedLedgerState.ids : []),
    [expandedLedgerState, ledgerScopeKey]
  );

  const activeStore = selectedStore === "all" ? "all" : selectedStore;
  const transactionCount = useMemo(
    () => new Set(expenses.map((expense) => expense.receiptId)).size,
    [expenses]
  );
  const averageTransactionValue = transactionCount > 0 ? expensesTotal / transactionCount : 0;
  const activeDays = dailyChartData.filter((point) => point.amount > 0).length;
  const strongestDay = dailyChartData.reduce<DailyChartPoint | null>(
    (best, point) => (point.amount > (best?.amount ?? 0) ? point : best),
    null
  );
  const topCategory = categoryData[0] ?? null;

  const categoryListItems = useMemo<CategoryListItem[]>(() => {
    if (filteredCategoryTotal <= 0) {
      return categoryChartData.map((entry) => ({ ...entry, share: 0 }));
    }

    return categoryChartData.map((entry) => ({
      ...entry,
      share: (entry.value / filteredCategoryTotal) * 100,
    }));
  }, [categoryChartData, filteredCategoryTotal]);

  const ledgerDetailExpenses = useMemo(() => {
    if (ledgerStoreFilter === "all") return categoryFilteredExpenses;
    return categoryFilteredExpenses.filter((expense) => expense.store === ledgerStoreFilter);
  }, [categoryFilteredExpenses, ledgerStoreFilter]);

  const sortLedgerExpenses = useCallback(
    (items: Expense[]) => {
      return [...items].sort((a, b) => {
        if (ledgerSortField === "date") {
          if (ledgerSortDirection === "asc") {
            return a.date.localeCompare(b.date) || a.price - b.price || a.id - b.id;
          }

          return b.date.localeCompare(a.date) || b.price - a.price || b.id - b.id;
        }

        if (ledgerSortDirection === "asc") {
          return a.price - b.price || b.date.localeCompare(a.date) || b.id - b.id;
        }

        return b.price - a.price || b.date.localeCompare(a.date) || b.id - b.id;
      });
    },
    [ledgerSortDirection, ledgerSortField]
  );

  const sortedLedgerExpenses = useMemo(
    () => sortLedgerExpenses(ledgerDetailExpenses),
    [ledgerDetailExpenses, sortLedgerExpenses]
  );

  const ledgerReceiptGroups = useMemo(() => {
    const groups = new Map<number, LedgerReceiptGroup>();

    for (const expense of ledgerDetailExpenses) {
      const existing = groups.get(expense.receiptId);
      if (existing) {
        existing.items.push(expense);
        existing.total += expense.price;
        continue;
      }

      groups.set(expense.receiptId, {
        receiptId: expense.receiptId,
        date: expense.date,
        store: expense.store,
        items: [expense],
        total: expense.price,
        categories: [],
        sourceType: expense.sourceType,
      });
    }

    return Array.from(groups.values()).map((group) => ({
      ...group,
      items: [...group.items].sort((a, b) => b.price - a.price || a.item.localeCompare(b.item, "ru") || a.id - b.id),
      categories: [...new Set(group.items.map((item) => String(item.category ?? "").trim()).filter(Boolean))].sort((a, b) =>
        a.localeCompare(b, "ru")
      ),
      total: Number(group.total.toFixed(2)),
    }));
  }, [ledgerDetailExpenses]);

  const sortLedgerReceipts = useCallback(
    (items: LedgerReceiptGroup[]) => {
      return [...items].sort((a, b) => {
        if (ledgerSortField === "date") {
          if (ledgerSortDirection === "asc") {
            return a.date.localeCompare(b.date) || a.total - b.total || a.receiptId - b.receiptId;
          }

          return b.date.localeCompare(a.date) || b.total - a.total || b.receiptId - b.receiptId;
        }

        if (ledgerSortDirection === "asc") {
          return a.total - b.total || b.date.localeCompare(a.date) || a.receiptId - b.receiptId;
        }

        return b.total - a.total || b.date.localeCompare(a.date) || b.receiptId - b.receiptId;
      });
    },
    [ledgerSortDirection, ledgerSortField]
  );

  const visibleLedgerReceipts = useMemo(
    () => sortLedgerReceipts(ledgerReceiptGroups),
    [ledgerReceiptGroups, sortLedgerReceipts]
  );

  const strongestDayDateLabel = strongestDay ? formatDashboardDate(strongestDay.date) : "Нет данных";
  const strongestDayAmountLabel = strongestDay ? formatCurrency(strongestDay.amount) : "Ждем данные";
  const deltaLabel =
    prevMonthTotal > 0
      ? formatCurrencyChange(amountChange)
      : "Нет данных за прошлый период";

  const dashboardMonthLabel = useMemo(() => {
    const parsed = new Date(`${endDate}T00:00:00`);
    if (Number.isNaN(parsed.getTime())) return currentPeriodLabel;

    const formatted = new Intl.DateTimeFormat("ru-RU", {
      month: "long",
      year: "numeric",
    }).format(parsed);

    return formatted.charAt(0).toUpperCase() + formatted.slice(1);
  }, [currentPeriodLabel, endDate]);

  const activityChartData = dailyChartData;
  const activityChartYAxisTicks = useMemo(
    () => buildAxisTicks(Math.max(...activityChartData.map((point) => point.chartAmount), 0), DAILY_CHART_STEP),
    [activityChartData]
  );
  const activityChartYAxisDomain: [number, number] = [
    0,
    activityChartYAxisTicks[activityChartYAxisTicks.length - 1] ?? DAILY_CHART_STEP,
  ];

  const activeStoreLabel = activeStore === "all" ? "Все магазины" : activeStore;
  const activeCurrencyLabel = selectedCurrency || currencyCode;

  const activeCategoryLabel = useMemo(() => {
    if (isFoodBreakdownActive && foodSubcategoryFilter !== "all") {
      return foodSubcategoryFilter;
    }
    if (isFoodBreakdownActive) return "Еда";
    if (categoryFilter !== "all") return categoryFilter;
    if (excludedCategories.length === 0) return "Все категории";
    if (excludedCategories.length === 1) return `Все, кроме ${excludedCategories[0]}`;
    return `Все, кроме ${excludedCategories.length}`;
  }, [categoryFilter, excludedCategories, foodSubcategoryFilter, isFoodBreakdownActive]);

  const isFoodBreakdownAvailable = categoryFilter === "Еда";
  const isFoodSubcategorySelected = isFoodBreakdownActive && foodSubcategoryFilter !== "all";

  const returnToFoodCategory = useCallback(() => {
    setRawFoodSubcategoryFilter("all");
  }, []);

  const returnToMainCategoryMenu = useCallback(() => {
    setRawFoodSubcategoryFilter("all");
    setRawCategoryFilter("all");
  }, []);

  const showFoodBackButton = categoryFilter === "Еда";
  const foodBackButtonLabel = isFoodSubcategorySelected ? "Назад к Еде" : "Назад к категориям";
  const handleFoodBackButtonClick = useCallback(() => {
    if (isFoodSubcategorySelected) {
      returnToFoodCategory();
      return;
    }

    returnToMainCategoryMenu();
  }, [isFoodSubcategorySelected, returnToFoodCategory, returnToMainCategoryMenu]);

  const categoryBreadcrumbItems = useMemo<CategoryBreadcrumbItem[]>(() => {
    const items: CategoryBreadcrumbItem[] = [
      {
        key: "all",
        label: "Все категории",
        isCurrent: categoryFilter === "all",
        onClick: categoryFilter !== "all" ? returnToMainCategoryMenu : undefined,
      },
    ];

    if (categoryFilter === "all") {
      return items;
    }

    if (isFoodBreakdownAvailable) {
      items.push({
        key: "food",
        label: "Еда",
        isCurrent: !isFoodSubcategorySelected,
        onClick: isFoodSubcategorySelected ? returnToFoodCategory : undefined,
      });

      if (isFoodSubcategorySelected) {
        items.push({
          key: `food-${foodSubcategoryFilter}`,
          label: foodSubcategoryFilter,
          isCurrent: true,
        });
      }

      return items;
    }

    items.push({
      key: `category-${categoryFilter}`,
      label: categoryFilter,
      isCurrent: true,
    });

    return items;
  }, [
    categoryFilter,
    foodSubcategoryFilter,
    isFoodBreakdownAvailable,
    isFoodSubcategorySelected,
    returnToFoodCategory,
    returnToMainCategoryMenu,
  ]);

  const visibleCategoryItems = showAllCategories ? categoryListItems : categoryListItems.slice(0, 4);

  const dashboardAssistantSnapshot = useMemo<DashboardAssistantSnapshot>(() => {
    const storeTotals = new Map<string, number>();
    for (const expense of expenses) {
      const store = String(expense.store ?? "").trim() || "Без магазина";
      storeTotals.set(store, (storeTotals.get(store) ?? 0) + Number(expense.price || 0));
    }

    return {
      period: {
        current: { startDate, endDate, label: currentPeriodLabel },
        previous: { startDate: prevPeriodStart, endDate: prevPeriodEnd, label: previousPeriodLabel },
        store: activeStoreLabel,
        currency: activeCurrencyLabel,
        categoryScope: activeCategoryLabel,
      },
      summary: {
        currentTotal: Number(expensesTotal.toFixed(2)),
        previousTotal: Number(prevMonthTotal.toFixed(2)),
        delta: Number(amountChange.toFixed(2)),
        percentChange: prevMonthTotal > 0 ? Number(percentChange.toFixed(2)) : null,
        receiptsCount: transactionCount,
        itemsCount: expenses.length,
        averageReceipt: Number(averageTransactionValue.toFixed(2)),
        activeDays,
        strongestDay: strongestDay
          ? { date: strongestDay.date, amount: Number(strongestDay.amount.toFixed(2)) }
          : null,
      },
      categoryComparison: categoryComparisonRows.slice(0, 24).map((row) => ({
        category: row.category,
        currentTotal: Number(row.currentTotal.toFixed(2)),
        previousTotal: Number(row.previousTotal.toFixed(2)),
        delta: Number(row.delta.toFixed(2)),
        percent: row.percent === null ? null : Number(row.percent.toFixed(2)),
      })),
      currentCategories: categoryData.slice(0, 24).map((entry) => ({
        category: entry.name,
        total: Number(entry.value.toFixed(2)),
      })),
      stores: [...storeTotals.entries()]
        .map(([store, total]) => ({ store, total: Number(total.toFixed(2)) }))
        .sort((a, b) => b.total - a.total)
        .slice(0, 12),
      daily: dailyChartData.map((point) => ({
        date: point.date,
        total: Number(point.amount.toFixed(2)),
      })),
      recentItems: sortedLedgerExpenses.slice(0, 50).map((expense) => ({
        date: expense.date,
        store: expense.store,
        item: expense.item,
        category: expense.category,
        amount: Number(expense.price.toFixed(2)),
        sourceType: expense.sourceType ?? "receipt",
      })),
    };
  }, [
    activeCategoryLabel,
    activeCurrencyLabel,
    activeDays,
    activeStoreLabel,
    amountChange,
    averageTransactionValue,
    categoryComparisonRows,
    categoryData,
    currentPeriodLabel,
    dailyChartData,
    endDate,
    expenses,
    expensesTotal,
    percentChange,
    prevMonthTotal,
    prevPeriodEnd,
    prevPeriodStart,
    previousPeriodLabel,
    sortedLedgerExpenses,
    startDate,
    strongestDay,
    transactionCount,
  ]);

  const toggleLedgerReceipt = useCallback(
    (receiptId: number) => {
      setExpandedLedgerState((prev) => {
        const currentIds = prev.scopeKey === ledgerScopeKey ? prev.ids : [];
        const nextIds = currentIds.includes(receiptId)
          ? currentIds.filter((id) => id !== receiptId)
          : [...currentIds, receiptId];
        return { scopeKey: ledgerScopeKey, ids: nextIds };
      });
    },
    [ledgerScopeKey]
  );

  const toggleLedgerSortDirection = useCallback(() => {
    setLedgerSortDirection((prev) => (prev === "desc" ? "asc" : "desc"));
  }, []);

  return {
    formatCurrency,
    dashboardMonthLabel,
    activeStore,
    activeStoreLabel,
    activeCurrencyLabel,
    activeRangePreset,
    storeOptions,
    currencyOptions,
    handleDashboardStartDateChange,
    handleDashboardEndDateChange,
    handleDashboardPresetChange,
    expensesTotal,
    transactionCount,
    averageTransactionValue,
    activeDays,
    currentPeriodLabel,
    currentPeriodLineWidth,
    previousPeriodLineWidth,
    deltaLabel,
    strongestDay,
    strongestDayDateLabel,
    strongestDayAmountLabel,
    categoryFilter,
    categoryFilterOptions,
    excludedCategories,
    setExcludedCategories,
    isCategoryExcludeOpen,
    setIsCategoryExcludeOpen,
    toggleExcludedCategory,
    showAllCategories,
    setShowAllCategories,
    showFoodBackButton,
    foodBackButtonLabel,
    handleFoodBackButtonClick,
    categoryBreadcrumbItems,
    categoryChartData,
    activeCategoryChartValue,
    activeCategoryLabel,
    filteredCategoryTotal,
    categoryListItems,
    visibleCategoryItems,
    toggleCategoryFilter,
    activityChartData,
    activityChartYAxisDomain,
    activityChartYAxisTicks,
    topCategory,
    comparisonTitle,
    comparisonSubtitle,
    comparisonEmptyMessage,
    comparisonLeftLabel,
    comparisonRightLabel,
    activeComparisonRows,
    activeComparisonTableRows,
    activeComparisonChartData,
    ledgerStoreFilter,
    setLedgerStoreFilter,
    ledgerStoreOptions,
    ledgerSortField,
    setLedgerSortField,
    ledgerSortDirection,
    toggleLedgerSortDirection,
    visibleLedgerReceipts,
    expandedLedgerReceipts,
    toggleLedgerReceipt,
    dashboardAssistantSnapshot,
  };
}
