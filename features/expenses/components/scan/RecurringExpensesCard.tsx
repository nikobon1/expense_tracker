"use client";

import { useCallback, useMemo, useState } from "react";
import type {
  CreateRecurringExpensePayload,
  Expense,
  RecurringExpensePlan,
  RecurringFrequency,
} from "@/features/expenses/types";
import { getExpenses } from "@/lib/api";
import { formatCurrencyAmount } from "@/lib/currency";
import scanStyles from "../ScanTab.module.css";
import styles from "./RecurringExpensesCard.module.css";

interface RecurringExpensesCardProps {
  currencyCode: string;
  categoryOptions: string[];
  recurringPlans: RecurringExpensePlan[];
  isRecurringLoading: boolean;
  isRecurringSaving: boolean;
  deletingRecurringId: number | null;
  onCreateRecurring: (payload: CreateRecurringExpensePayload) => Promise<void>;
  onDeleteRecurring: (id: number) => Promise<void>;
}

type RecurringFormState = {
  title: string;
  storeName: string;
  amount: string;
  frequency: RecurringFrequency;
  startDate: string;
  category: string;
};

type FuturePreviewState = {
  currency: string;
  isOpen: boolean;
  isLoading: boolean;
  isLoaded: boolean;
  error: string | null;
  expenses: Expense[];
};

type FeedbackState = {
  type: "success" | "error";
  message: string;
} | null;

function getLocalTodayIsoFromDate(date: Date): string {
  const local = new Date(date.getTime() - date.getTimezoneOffset() * 60_000);
  return local.toISOString().slice(0, 10);
}

function getLocalTodayIso(): string {
  return getLocalTodayIsoFromDate(new Date());
}

function getLocalMonthRange() {
  const now = new Date();
  const start = new Date(now.getFullYear(), now.getMonth(), 1);
  const end = new Date(now.getFullYear(), now.getMonth() + 1, 0);

  return {
    start: getLocalTodayIsoFromDate(start),
    end: getLocalTodayIsoFromDate(end),
  };
}

function formatDisplayDate(isoDate: string): string {
  const [year, month, day] = isoDate.split("-");
  if (!year || !month || !day) return isoDate;
  return `${day}/${month}/${year}`;
}

function getFrequencyLabel(value: RecurringFrequency): string {
  switch (value) {
    case "daily":
      return "Каждый день";
    case "weekly":
      return "Каждую неделю";
    case "monthly":
    default:
      return "Каждый месяц";
  }
}

export default function RecurringExpensesCard({
  currencyCode,
  categoryOptions,
  recurringPlans,
  isRecurringLoading,
  isRecurringSaving,
  deletingRecurringId,
  onCreateRecurring,
  onDeleteRecurring,
}: RecurringExpensesCardProps) {
  const recurringCategoryFallback = useMemo(
    () => categoryOptions.find((option) => option === "Подписки") ?? categoryOptions[0] ?? "Подписки",
    [categoryOptions]
  );

  const [form, setForm] = useState<RecurringFormState>(() => ({
    title: "",
    storeName: "",
    amount: "",
    frequency: "monthly",
    startDate: getLocalTodayIso(),
    category: recurringCategoryFallback,
  }));
  const [feedback, setFeedback] = useState<FeedbackState>(null);
  const [futurePreview, setFuturePreview] = useState<FuturePreviewState>({
    currency: currencyCode,
    isOpen: false,
    isLoading: false,
    isLoaded: false,
    error: null,
    expenses: [],
  });

  const resolvedRecurringCategory = categoryOptions.includes(form.category)
    ? form.category
    : recurringCategoryFallback;

  const isCurrentCurrencyPreview = futurePreview.currency === currencyCode;
  const showFutureRecurring = isCurrentCurrencyPreview && futurePreview.isOpen;
  const isFutureRecurringLoading = isCurrentCurrencyPreview && futurePreview.isLoading;
  const futureRecurringError = isCurrentCurrencyPreview ? futurePreview.error : null;
  const futureRecurringExpenses = useMemo(
    () => (isCurrentCurrencyPreview ? futurePreview.expenses : []),
    [futurePreview.expenses, isCurrentCurrencyPreview]
  );

  const formatCurrency = (value: number, maximumFractionDigits = 2) =>
    formatCurrencyAmount(value, currencyCode, {
      minimumFractionDigits: maximumFractionDigits,
      maximumFractionDigits,
    });

  const resetFuturePreview = useCallback(() => {
    setFuturePreview({
      currency: currencyCode,
      isOpen: false,
      isLoading: false,
      isLoaded: false,
      error: null,
      expenses: [],
    });
  }, [currencyCode]);

  const loadFutureRecurringExpenses = useCallback(async () => {
    const monthRange = getLocalMonthRange();
    const todayIso = getLocalTodayIso();
    const rangeStart = todayIso > monthRange.start ? todayIso : monthRange.start;

    setFuturePreview({
      currency: currencyCode,
      isOpen: true,
      isLoading: true,
      isLoaded: false,
      error: null,
      expenses: [],
    });

    try {
      const response = await getExpenses(rangeStart, monthRange.end, "all", currencyCode);
      const nextExpenses = response.expenses
        .filter((expense) => expense.sourceType === "recurring" && expense.date >= todayIso)
        .sort((a, b) => a.date.localeCompare(b.date) || a.id - b.id);

      setFuturePreview({
        currency: currencyCode,
        isOpen: true,
        isLoading: false,
        isLoaded: true,
        error: null,
        expenses: nextExpenses,
      });
    } catch (error) {
      setFuturePreview({
        currency: currencyCode,
        isOpen: true,
        isLoading: false,
        isLoaded: false,
        error: error instanceof Error ? error.message : "Не удалось загрузить будущие списания.",
        expenses: [],
      });
    }
  }, [currencyCode]);

  const toggleFutureRecurring = useCallback(() => {
    if (showFutureRecurring) {
      setFuturePreview((prev) => ({ ...prev, currency: currencyCode, isOpen: false }));
      return;
    }

    if (isCurrentCurrencyPreview && futurePreview.isLoaded) {
      setFuturePreview((prev) => ({ ...prev, isOpen: true }));
      return;
    }

    void loadFutureRecurringExpenses();
  }, [
    currencyCode,
    futurePreview.isLoaded,
    isCurrentCurrencyPreview,
    loadFutureRecurringExpenses,
    showFutureRecurring,
  ]);

  const handleRecurringSave = async () => {
    setFeedback(null);

    try {
      await onCreateRecurring({
        title: form.title,
        store_name: form.storeName,
        amount: Number(String(form.amount).replace(",", ".")),
        currency: currencyCode,
        category: resolvedRecurringCategory,
        frequency: form.frequency,
        start_date: form.startDate,
      });

      setForm({
        title: "",
        storeName: "",
        amount: "",
        frequency: "monthly",
        startDate: getLocalTodayIso(),
        category: recurringCategoryFallback,
      });
      resetFuturePreview();
      setFeedback({ type: "success", message: "Автосписание сохранено." });
    } catch (error) {
      setFeedback({
        type: "error",
        message: error instanceof Error ? error.message : "Не удалось сохранить автосписание.",
      });
    }
  };

  const handleRecurringDelete = async (id: number) => {
    try {
      await onDeleteRecurring(id);
      resetFuturePreview();
      setFeedback({ type: "success", message: "Автосписание остановлено." });
    } catch (error) {
      setFeedback({
        type: "error",
        message: error instanceof Error ? error.message : "Не удалось остановить автосписание.",
      });
    }
  };

  return (
    <div className={`card ${scanStyles.scanPanelCard} ${scanStyles.scanPanelCardRecurring}`}>
      <div className={scanStyles.scanPanelCardMain}>
        <h3>Автосписания</h3>
        <p className="scan-field-hint">
          Для подписок и других регулярных расходов. Они будут автоматически попадать в аналитику.
        </p>

        <div className={`scan-form-grid ${styles.recurringFormGrid}`}>
          <div>
            <label className="scan-field-label">Название</label>
            <input
              type="text"
              value={form.title}
              onChange={(e) => setForm((prev) => ({ ...prev, title: e.target.value }))}
              className="scan-field-input"
              placeholder="Netflix, Spotify, аренда"
            />
          </div>

          <div>
            <label className="scan-field-label">Сервис / магазин</label>
            <input
              type="text"
              value={form.storeName}
              onChange={(e) => setForm((prev) => ({ ...prev, storeName: e.target.value }))}
              className="scan-field-input"
              placeholder="Netflix"
            />
          </div>

          <div>
            <label className="scan-field-label">{`Сумма (${currencyCode})`}</label>
            <input
              type="text"
              inputMode="decimal"
              value={form.amount}
              onChange={(e) => setForm((prev) => ({ ...prev, amount: e.target.value }))}
              className="scan-field-input"
              placeholder="9.99"
            />
          </div>

          <div>
            <label className="scan-field-label">Частота</label>
            <select
              value={form.frequency}
              onChange={(e) => setForm((prev) => ({ ...prev, frequency: e.target.value as RecurringFrequency }))}
              className="scan-field-input"
            >
              <option value="monthly">Каждый месяц</option>
              <option value="weekly">Каждую неделю</option>
              <option value="daily">Каждый день</option>
            </select>
          </div>

          <div>
            <label className="scan-field-label">Дата начала</label>
            <input
              type="date"
              value={form.startDate}
              onChange={(e) => setForm((prev) => ({ ...prev, startDate: e.target.value }))}
              className="scan-field-input"
            />
          </div>

          <div>
            <label className="scan-field-label">Категория</label>
            <select
              value={resolvedRecurringCategory}
              onChange={(e) => setForm((prev) => ({ ...prev, category: e.target.value }))}
              className="scan-field-input"
            >
              {categoryOptions.map((cat) => (
                <option key={`recurring-category-${cat}`} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
            <p className={`scan-field-hint ${scanStyles.scanFieldHintGhost}`} aria-hidden="true">
              placeholder
            </p>
          </div>
        </div>
      </div>

      <button className="btn btn-primary btn-full" onClick={() => void handleRecurringSave()} disabled={isRecurringSaving}>
        {isRecurringSaving ? (
          <>
            <div className="spinner"></div>
            Сохранение...
          </>
        ) : (
          <>Создать автосписание</>
        )}
      </button>

      <div className={scanStyles.scanPanelCardFooter}>
        {feedback ? (
          <p
            className={`${styles.recurringFeedback} ${
              feedback.type === "error"
                ? styles.recurringFeedbackError
                : styles.recurringFeedbackSuccess
            }`}
          >
            {feedback.message}
          </p>
        ) : null}

        <div className={styles.recurringPlans}>
          <div className={styles.recurringPlansHead}>
            <div className={styles.recurringPlansHeadCopy}>
              <h4>{`Активные списания: ${recurringPlans.length}`}</h4>
            </div>
            <button
              type="button"
              className={`btn btn-secondary ${styles.recurringPreviewToggle}`}
              onClick={toggleFutureRecurring}
            >
              {showFutureRecurring ? "Скрыть будущие списания" : "Показать будущие списания"}
            </button>
          </div>

          {isRecurringLoading ? (
            <p className={styles.recurringEmpty}>{"Загрузка..."}</p>
          ) : recurringPlans.length === 0 ? (
            <div className={`${styles.recurringPlanList} ${styles.recurringPlanListEmpty}`}></div>
          ) : (
            <div className={styles.recurringPlanList}>
              {recurringPlans.map((plan) => (
                <div key={plan.id} className={styles.recurringPlanCard}>
                  <div>
                    <strong>{plan.title}</strong>
                    <span>{plan.store_name}</span>
                  </div>
                  <div>
                    <strong>{formatCurrency(plan.amount)}</strong>
                    <span>{plan.category}</span>
                    <span>
                      {getFrequencyLabel(plan.frequency)}
                      {plan.next_charge_date ? ` • следующее ${plan.next_charge_date}` : ""}
                    </span>
                  </div>
                  <button
                    type="button"
                    className={styles.deleteBtn}
                    onClick={() => void handleRecurringDelete(plan.id)}
                    disabled={deletingRecurringId === plan.id}
                  >
                    {deletingRecurringId === plan.id ? "Остановка..." : "Остановить"}
                  </button>
                </div>
              ))}
            </div>
          )}

          {showFutureRecurring ? (
            <div className={styles.recurringFuture}>
              <div className={styles.recurringFutureHead}>
                <h4>{"Будущие списания в текущем месяце"}</h4>
                <span>{futureRecurringExpenses.length}</span>
              </div>

              {isFutureRecurringLoading ? (
                <p className={styles.recurringEmpty}>{"Загрузка..."}</p>
              ) : futureRecurringError ? (
                <p className={styles.recurringEmpty}>{futureRecurringError}</p>
              ) : futureRecurringExpenses.length === 0 ? (
                <p className={styles.recurringEmpty}>{"Пока нет будущих списаний на этот месяц."}</p>
              ) : (
                <div className={styles.recurringFutureList}>
                  {futureRecurringExpenses.map((expense) => (
                    <div key={expense.id} className={styles.recurringFutureCard}>
                      <div>
                        <strong>{expense.item}</strong>
                        <span>{expense.store}</span>
                      </div>
                      <div>
                        <strong>{formatCurrency(expense.price)}</strong>
                        <span>{expense.category}</span>
                        <span>
                          {formatDisplayDate(expense.date)}
                          {expense.recurringFrequency ? ` • ${getFrequencyLabel(expense.recurringFrequency)}` : ""}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}
