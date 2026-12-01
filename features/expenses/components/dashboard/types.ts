import type { AddCategoryResult, DeleteCategoryResult } from "@/features/expenses/hooks/useCategoryOptions";
import type { CategoryPoint, DailyPoint } from "@/features/expenses/utils";
import type { Expense, PriceChangeAlert, ReceiptItem } from "@/features/expenses/types";
import type { AnalyzeUsage } from "@/lib/account-api";

export interface DashboardTabProps {
  startDate: string;
  endDate: string;
  selectedStore: string;
  selectedCurrency: string;
  stores: string[];
  currencies: string[];
  expenses: Expense[];
  priceChangeAlerts: PriceChangeAlert[];
  categoryOptions: string[];
  customCategories: string[];
  prevMonthTotal: number;
  prevPeriodCategoryTotals: Array<{ store_name?: string | null; category: string; baseCategory?: string; total: number }>;
  analyzeCost: {
    totalUsd: number;
    count: number;
    items: Array<{
      id: number;
      provider: string;
      model: string;
      inputTokens: number;
      outputTokens: number;
      totalTokens: number;
      estimatedCostUsd: number;
      storeName: string;
      createdAt: string;
    }>;
  };
  isLoading?: boolean;
  onAddCategory: (value: string) => Promise<AddCategoryResult>;
  onDeleteCategory: (value: string) => Promise<DeleteCategoryResult>;
  onStartDateChange: (value: string) => void;
  onEndDateChange: (value: string) => void;
  onStoreChange: (value: string) => void;
  onCurrencyChange: (value: string) => void;
  onRefresh?: () => void;
  onOpenScan?: () => void;
  currencyCode?: string;
  analyzeUsage?: AnalyzeUsage | null;
  isAnalyzeUsageLoading?: boolean;
  isReadOnly?: boolean;
  readOnlyNotice?: string;
}

export type LedgerSortField = "price" | "date";
export type LedgerSortDirection = "desc" | "asc";
export type DashboardRangePreset = "custom" | "today" | "yesterday" | "last7" | "last14" | "last30" | "previousMonth";

export type EditableReceipt = {
  id: number;
  store_name: string;
  purchase_date: string;
  items: ReceiptItem[];
  comment: string;
  source?: string | null;
};

export type ComparisonSummary = {
  changes: string[];
  currentTotal: number;
  analyzedTotal: number;
};

export type DashboardAssistantMessage = {
  role: "user" | "assistant";
  content: string;
};

export type DashboardAssistantSnapshot = {
  period: {
    current: { startDate: string; endDate: string; label: string };
    previous: { startDate: string; endDate: string; label: string };
    store: string;
    currency: string;
    categoryScope: string;
  };
  summary: {
    currentTotal: number;
    previousTotal: number;
    delta: number;
    percentChange: number | null;
    receiptsCount: number;
    itemsCount: number;
    averageReceipt: number;
    activeDays: number;
    strongestDay: { date: string; amount: number } | null;
  };
  categoryComparison: Array<{
    category: string;
    currentTotal: number;
    previousTotal: number;
    delta: number;
    percent: number | null;
  }>;
  currentCategories: Array<{
    category: string;
    total: number;
  }>;
  stores: Array<{
    store: string;
    total: number;
  }>;
  daily: Array<{
    date: string;
    total: number;
  }>;
  recentItems: Array<{
    date: string;
    store: string;
    item: string;
    category: string;
    amount: number;
    sourceType: NonNullable<Expense["sourceType"]>;
  }>;
};

export type LedgerReceiptGroup = {
  receiptId: number;
  date: string;
  store: string;
  items: Expense[];
  total: number;
  categories: string[];
  sourceType?: Expense["sourceType"];
};

export type DailyChartPoint = DailyPoint & {
  chartAmount: number;
  isClipped: boolean;
};

export type CategoryComparisonRow = {
  category: string;
  currentTotal: number;
  previousTotal: number;
  delta: number;
  percent: number | null;
  sortValue: number;
};

export type CategoryComparisonChartDatum = {
  category: string;
  current: number;
  previous: number;
};

export type CategoryListItem = CategoryPoint & {
  share: number;
};

export type CategoryBreadcrumbItem = {
  key: string;
  label: string;
  isCurrent: boolean;
  onClick?: () => void;
};

export type FormatCurrencyFn = (
  value: number,
  minimumFractionDigits?: number,
  maximumFractionDigits?: number
) => string;
