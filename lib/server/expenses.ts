import type { Expense, PriceChangeAlert } from "@/features/expenses/types";
import { normalizeCalendarDate } from "@/lib/calendar-date";
import { DEFAULT_CURRENCY, normalizeCurrencyCode } from "@/lib/currency";
import { normalizeFoodSubcategory, normalizeReceiptCategory } from "@/lib/food-category-normalization";
import {
  getDatabaseSchemaMissingMessage,
  getDb,
  isDatabaseSchemaMissingError,
} from "@/lib/server/receipts";
import {
  generateRecurringExpensesForRange,
  getRecurringExpenseCurrenciesInDb,
  getRecurringExpensePlansInDb,
} from "@/lib/server/recurring-expenses";
import { normalizeStoreName } from "@/lib/store-normalization";

export interface ExpensesQueryResult {
  expenses: Expense[];
  activeCurrency: string;
  currencies: string[];
  prevMonthTotal: number;
  prevPeriodCategoryTotals: Array<{
    store_name?: string | null;
    category: string;
    baseCategory?: string;
    total: number;
  }>;
  priceChangeAlerts: PriceChangeAlert[];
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
  stores: string[];
}

export function getEmptyExpensesResult(activeCurrency: string = DEFAULT_CURRENCY): ExpensesQueryResult {
  return {
    expenses: [],
    activeCurrency,
    currencies: [activeCurrency],
    prevMonthTotal: 0,
    prevPeriodCategoryTotals: [],
    priceChangeAlerts: [],
    analyzeCost: {
      totalUsd: 0,
      count: 0,
      items: [],
    },
    stores: [],
  };
}

function shiftDateByMonths(dateString: string, monthOffset: number): string {
  const [yearPart, monthPart, dayPart] = dateString.split("-").map(Number);
  const year = Number.isFinite(yearPart) ? yearPart : 0;
  const month = Number.isFinite(monthPart) ? monthPart : 0;
  const day = Number.isFinite(dayPart) ? dayPart : 0;

  const targetMonthIndex = month - 1 + monthOffset;
  const targetYear = year + Math.floor(targetMonthIndex / 12);
  const normalizedMonthIndex = ((targetMonthIndex % 12) + 12) % 12;
  const lastDayOfTargetMonth = new Date(Date.UTC(targetYear, normalizedMonthIndex + 1, 0)).getUTCDate();
  const normalizedDay = Math.min(day, lastDayOfTargetMonth);

  return new Date(Date.UTC(targetYear, normalizedMonthIndex, normalizedDay)).toISOString().split("T")[0];
}

function normalizePriceAlertItemKey(value: string | null | undefined): string {
  return String(value ?? "")
    .toLocaleLowerCase("ru")
    .replace(/[^\p{L}\p{N}\s]+/gu, " ")
    .replace(/\b\d+(?:[.,]\d+)?\s*(?:g|gr|kg|ml|l|lt|un|uni|pcs)\b/giu, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function buildPriceChangeAlerts(params: {
  rows: Array<{
    id: number | string;
    receipt_id: number | string;
    date: string | Date | null;
    store: string | null;
    item: string | null;
    price: number | string | null;
    category: string | null;
  }>;
  startDate: string;
  endDate: string;
  matchesStoreFilter: (rawStore: unknown) => boolean;
}): PriceChangeAlert[] {
  const groups = new Map<
    string,
    Array<{
      id: number;
      receiptId: number;
      date: string;
      store: string;
      item: string;
      price: number;
      category: string;
    }>
  >();

  for (const row of params.rows) {
    if (!params.matchesStoreFilter(row.store)) continue;

    const item = String(row.item ?? "").trim();
    const store = normalizeStoreName(String(row.store ?? ""));
    const keyItem = normalizePriceAlertItemKey(item);
    const price = Number(row.price ?? 0);
    const date = normalizeCalendarDate(row.date);

    if (!store || !item || keyItem.length < 3 || !date || !Number.isFinite(price) || price <= 0) {
      continue;
    }

    const key = `${store}::${keyItem}`;
    const entries = groups.get(key) ?? [];
    entries.push({
      id: Number(row.id),
      receiptId: Number(row.receipt_id),
      date,
      store,
      item,
      price,
      category: normalizeReceiptCategory(store, String(row.category ?? "")),
    });
    groups.set(key, entries);
  }

  return [...groups.entries()]
    .flatMap(([key, entries]) => {
      const sorted = [...entries].sort(
        (a, b) => a.date.localeCompare(b.date) || a.receiptId - b.receiptId || a.id - b.id
      );
      if (sorted.length < 3) return [];

      const latestIndex = [...sorted]
        .map((entry, index) => ({ entry, index }))
        .reverse()
        .find(({ entry }) => entry.date >= params.startDate && entry.date <= params.endDate)?.index;

      if (latestIndex == null || latestIndex <= 0) return [];

      const latest = sorted[latestIndex];
      const previous = sorted[latestIndex - 1];
      if (!previous || previous.price <= 0) return [];

      const absoluteChange = latest.price - previous.price;
      const percentChange = (absoluteChange / previous.price) * 100;

      if (Math.abs(absoluteChange) < 0.2 || Math.abs(percentChange) < 10) {
        return [];
      }

      return [
        {
          key,
          itemName: latest.item,
          store: latest.store,
          category: latest.category,
          latestDate: latest.date,
          previousDate: previous.date,
          currentPrice: Number(latest.price.toFixed(2)),
          previousPrice: Number(previous.price.toFixed(2)),
          absoluteChange: Number(absoluteChange.toFixed(2)),
          percentChange: Number(percentChange.toFixed(1)),
          direction: absoluteChange > 0 ? ("up" as const) : ("down" as const),
          purchaseCount: sorted.length,
        },
      ];
    })
    .sort((a, b) => Math.abs(b.percentChange) - Math.abs(a.percentChange))
    .slice(0, 8);
}

export async function getExpensesForUser(params: {
  userId: number;
  startDate: string;
  endDate: string;
  store?: string;
  currency?: string | null;
  defaultCurrency?: string;
}): Promise<ExpensesQueryResult> {
  const { userId, startDate, endDate } = params;
  const store = (params.store ?? "").trim();
  const activeCurrency = normalizeCurrencyCode(
    params.currency ?? params.defaultCurrency ?? DEFAULT_CURRENCY
  );
  const hasStoreFilter = store.length > 0 && store.toLowerCase() !== "all";
  const normalizedStoreFilter = hasStoreFilter ? normalizeStoreName(store) : "";

  const prevPeriodStart = shiftDateByMonths(startDate, -1);
  const prevPeriodEnd = shiftDateByMonths(endDate, -1);
  const priceHistoryStart = shiftDateByMonths(endDate, -6);
  const rangeFloor = prevPeriodStart < startDate ? prevPeriodStart : startDate;
  const rangeCeiling = prevPeriodEnd > endDate ? prevPeriodEnd : endDate;

  const sql = getDb();

  const [
    rawExpensesRows,
    rawPrevMonthRows,
    rawPrevPeriodItemRows,
    rawPriceHistoryRows,
    rawStores,
    rawReceiptCurrencyRows,
    rawAnalyzeCostRows,
    recurringPlans,
    recurringCurrencies,
  ] = await Promise.all([
    sql`
      SELECT
        i.id,
        r.id as receipt_id,
        r.purchase_date as date,
        r.store_name as store,
        i.name as item,
        i.price,
        i.category,
        r.currency
      FROM receipts r
      JOIN items i ON r.id = i.receipt_id
      WHERE r.purchase_date BETWEEN ${startDate} AND ${endDate}
        AND r.user_id = ${userId}
        AND COALESCE(r.currency, ${DEFAULT_CURRENCY}) = ${activeCurrency}
      ORDER BY r.purchase_date DESC
    `,
    sql`
      SELECT store_name, COALESCE(SUM(total_amount), 0) as total
      FROM receipts
      WHERE purchase_date BETWEEN ${prevPeriodStart} AND ${prevPeriodEnd}
        AND user_id = ${userId}
        AND COALESCE(currency, ${DEFAULT_CURRENCY}) = ${activeCurrency}
      GROUP BY store_name
    `,
    sql`
      SELECT r.store_name, i.name as item, i.category, i.price
      FROM receipts r
      JOIN items i ON r.id = i.receipt_id
      WHERE r.purchase_date BETWEEN ${prevPeriodStart} AND ${prevPeriodEnd}
        AND r.user_id = ${userId}
        AND COALESCE(r.currency, ${DEFAULT_CURRENCY}) = ${activeCurrency}
    `,
    sql`
      SELECT
        i.id,
        r.id as receipt_id,
        r.purchase_date as date,
        r.store_name as store,
        i.name as item,
        i.price,
        i.category
      FROM receipts r
      JOIN items i ON r.id = i.receipt_id
      WHERE r.purchase_date BETWEEN ${priceHistoryStart} AND ${endDate}
        AND r.user_id = ${userId}
        AND COALESCE(r.currency, ${DEFAULT_CURRENCY}) = ${activeCurrency}
      ORDER BY r.purchase_date ASC, r.id ASC, i.id ASC
    `,
    sql`
      SELECT DISTINCT TRIM(store_name) as store
      FROM receipts
      WHERE purchase_date BETWEEN ${startDate} AND ${endDate}
        AND user_id = ${userId}
        AND COALESCE(currency, ${DEFAULT_CURRENCY}) = ${activeCurrency}
        AND store_name IS NOT NULL
        AND TRIM(store_name) <> ''
      ORDER BY store
    `,
    sql`
      SELECT DISTINCT COALESCE(currency, ${DEFAULT_CURRENCY}) AS currency
      FROM receipts
      WHERE user_id = ${userId}
      ORDER BY currency
    `,
    sql`
      SELECT
        id,
        provider,
        model,
        input_tokens,
        output_tokens,
        total_tokens,
        estimated_cost_usd,
        store_name,
        created_at
      FROM receipt_analyze_logs
      WHERE created_at::date BETWEEN ${startDate} AND ${endDate}
        AND user_id = ${userId}
      ORDER BY created_at DESC
      LIMIT 20
    `,
    getRecurringExpensePlansInDb({
      fromDate: rangeFloor,
      toDate: rangeCeiling,
      userId,
      currency: activeCurrency,
    }),
    getRecurringExpenseCurrenciesInDb(userId),
  ]);

  const expensesRows = rawExpensesRows as Array<{
    id: number | string;
    receipt_id: number | string;
    date: string | Date | null;
    store: string | null;
    item: string | null;
    price: number | string | null;
    category: string | null;
    currency: string | null;
  }>;
  const prevMonthRows = rawPrevMonthRows as Array<{
    store_name: string | null;
    total: number | string | null;
  }>;
  const prevPeriodItemRows = rawPrevPeriodItemRows as Array<{
    store_name: string | null;
    item: string | null;
    category: string | null;
    price: number | string | null;
  }>;
  const priceHistoryRows = rawPriceHistoryRows as Array<{
    id: number | string;
    receipt_id: number | string;
    date: string | Date | null;
    store: string | null;
    item: string | null;
    price: number | string | null;
    category: string | null;
  }>;
  const stores = rawStores as Array<{ store: string | null }>;
  const receiptCurrencyRows = rawReceiptCurrencyRows as Array<{ currency: string | null }>;
  const analyzeCostRows = rawAnalyzeCostRows as Array<{
    id: number | string | null;
    provider: string | null;
    model: string | null;
    input_tokens: number | string | null;
    output_tokens: number | string | null;
    total_tokens: number | string | null;
    estimated_cost_usd: number | string | null;
    store_name: string | null;
    created_at: string;
  }>;

  const normalizeRecurringExpenseCategory = <
    T extends { store?: string; category: string; baseCategory?: string },
  >(
    entry: T
  ): T => ({
    ...entry,
    category: normalizeReceiptCategory(String(entry.store ?? ""), String(entry.category ?? "")),
    baseCategory: entry.baseCategory ?? entry.category,
  });

  const recurringExpenses = generateRecurringExpensesForRange(recurringPlans, startDate, endDate).map(
    normalizeRecurringExpenseCategory
  );
  const prevRecurringExpenses = generateRecurringExpensesForRange(
    recurringPlans,
    prevPeriodStart,
    prevPeriodEnd
  ).map(normalizeRecurringExpenseCategory);

  const matchesStoreFilter = (rawStore: unknown) => {
    if (!hasStoreFilter) return true;
    return normalizeStoreName(String(rawStore ?? "")) === normalizedStoreFilter;
  };

  const receiptExpenses: Expense[] = expensesRows.map((entry) => ({
    id: Number(entry.id),
    receiptId: Number(entry.receipt_id),
    date: normalizeCalendarDate(entry.date),
    store: normalizeStoreName(String(entry.store ?? "")),
    item: String(entry.item ?? ""),
    price: Number(entry.price ?? 0),
    category: normalizeReceiptCategory(String(entry.store ?? ""), String(entry.category ?? "")),
    baseCategory: normalizeFoodSubcategory(
      String(entry.store ?? ""),
      String(entry.item ?? ""),
      String(entry.category ?? "")
    ),
    currency: normalizeCurrencyCode(entry.currency ?? DEFAULT_CURRENCY),
    sourceType: "receipt" as const,
    recurringId: null,
    recurringFrequency: null,
    canEdit: true,
  }));

  const expenses = [...receiptExpenses, ...recurringExpenses]
    .filter((entry) => matchesStoreFilter(entry.store))
    .sort((a, b) => b.date.localeCompare(a.date) || b.receiptId - a.receiptId || b.id - a.id);

  const priceChangeAlerts = buildPriceChangeAlerts({
    rows: priceHistoryRows,
    startDate,
    endDate,
    matchesStoreFilter,
  });

  const prevMonthTotal =
    prevMonthRows.reduce((sum, row) => {
      if (!matchesStoreFilter(row.store_name)) return sum;
      return sum + Number(row.total ?? 0);
    }, 0) +
    prevRecurringExpenses.reduce((sum, row) => {
      if (!matchesStoreFilter(row.store)) return sum;
      return sum + Number(row.price ?? 0);
    }, 0);

  const prevPeriodCategoryTotals = prevPeriodItemRows
    .filter((row) => matchesStoreFilter(row.store_name))
    .map((row) => ({
      store_name: row.store_name,
      category: normalizeReceiptCategory(String(row.store_name ?? ""), String(row.category ?? "")),
      baseCategory: normalizeFoodSubcategory(
        String(row.store_name ?? ""),
        String(row.item ?? ""),
        String(row.category ?? "")
      ),
      total: Number(row.price ?? 0),
    }))
    .filter((row) => Number.isFinite(row.total) && row.total > 0)
    .concat(
      prevRecurringExpenses
        .filter((row) => matchesStoreFilter(row.store))
        .map((row) => ({
          store_name: row.store,
          category: normalizeReceiptCategory(String(row.store ?? ""), String(row.category ?? "")),
          baseCategory: row.category,
          total: Number(row.price ?? 0),
        }))
        .filter((row) => Number.isFinite(row.total) && row.total > 0)
    );

  const filteredAnalyzeCostRows = analyzeCostRows.filter((row) => matchesStoreFilter(row.store_name));
  const analyzeCostTotal = filteredAnalyzeCostRows.reduce(
    (sum, row) => sum + Number(row.estimated_cost_usd ?? 0),
    0
  );

  const normalizedStores = Array.from(
    new Set(
      stores
        .map((row) => normalizeStoreName(String(row.store ?? "")))
        .filter(Boolean)
        .concat(recurringExpenses.map((row) => normalizeStoreName(String(row.store ?? ""))).filter(Boolean))
    )
  ).sort((a, b) => a.localeCompare(b));

  const currencies = Array.from(
    new Set(
      receiptCurrencyRows
        .map((row) => normalizeCurrencyCode(row.currency ?? DEFAULT_CURRENCY))
        .concat(recurringCurrencies.map((value) => normalizeCurrencyCode(value)))
    )
  ).sort((a, b) => a.localeCompare(b));

  return {
    expenses,
    activeCurrency,
    currencies,
    prevMonthTotal: Number(prevMonthTotal || 0),
    prevPeriodCategoryTotals,
    priceChangeAlerts,
    analyzeCost: {
      totalUsd: Number(analyzeCostTotal.toFixed(8)),
      count: filteredAnalyzeCostRows.length,
      items: filteredAnalyzeCostRows.map((row) => ({
        id: Number(row.id ?? 0),
        provider: String(row.provider ?? ""),
        model: String(row.model ?? ""),
        inputTokens: Number(row.input_tokens ?? 0),
        outputTokens: Number(row.output_tokens ?? 0),
        totalTokens: Number(row.total_tokens ?? 0),
        estimatedCostUsd: Number(row.estimated_cost_usd ?? 0),
        storeName: normalizeStoreName(String(row.store_name ?? "")),
        createdAt: row.created_at,
      })),
    },
    stores: normalizedStores,
  };
}

export { getDatabaseSchemaMissingMessage, isDatabaseSchemaMissingError };
