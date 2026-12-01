"use client";

import { Fragment } from "react";
import styles from "./Dashboard.module.css";
import { formatCountNoun, formatDashboardDate, truncateLabel } from "./dashboard-helpers";
import type { FormatCurrencyFn, LedgerReceiptGroup, LedgerSortDirection, LedgerSortField } from "./types";

interface ExpenseLedgerSectionProps {
  visibleLedgerReceipts: LedgerReceiptGroup[];
  ledgerStoreFilter: string;
  ledgerStoreOptions: string[];
  onLedgerStoreFilterChange: (value: string) => void;
  ledgerSortField: LedgerSortField;
  onLedgerSortFieldChange: (field: LedgerSortField) => void;
  ledgerSortDirection: LedgerSortDirection;
  onToggleLedgerSortDirection: () => void;
  currencyCode: string;
  expandedLedgerReceipts: number[];
  onToggleLedgerReceipt: (receiptId: number) => void;
  isReadOnly: boolean;
  onOpenEditor: (receiptId: number) => void;
  formatCurrency: FormatCurrencyFn;
}

export default function ExpenseLedgerSection({
  visibleLedgerReceipts,
  ledgerStoreFilter,
  ledgerStoreOptions,
  onLedgerStoreFilterChange,
  ledgerSortField,
  onLedgerSortFieldChange,
  ledgerSortDirection,
  onToggleLedgerSortDirection,
  currencyCode,
  expandedLedgerReceipts,
  onToggleLedgerReceipt,
  isReadOnly,
  onOpenEditor,
  formatCurrency,
}: ExpenseLedgerSectionProps) {
  return (
    <section className={styles.dashboardMobileLedger}>
      <div className={styles.dashboardMobilePanelHead}>
        <div className={styles.dashboardMobilePanelHeadMain}>
          <span className={styles.dashboardMobilePanelKicker}>Детализация расходов</span>
          <h3>Последние покупки</h3>
        </div>
        <span className={styles.dashboardMobilePanelNote}>
          {visibleLedgerReceipts.length} {formatCountNoun(visibleLedgerReceipts.length, "чек", "чека", "чеков")}
        </span>
      </div>

      <div className={styles.dashboardMobileLedgerActions}>
        <div className={styles.dashboardMobileLedgerFilter}>
          <select
            className={styles.dashboardMobileSelect}
            aria-label="Фильтр детализации по магазину"
            value={ledgerStoreFilter}
            onChange={(e) => onLedgerStoreFilterChange(e.target.value)}
          >
            <option value="all">Все магазины</option>
            {ledgerStoreOptions.map((store) => (
              <option key={`ledger-store-${store}`} value={store}>
                {store}
              </option>
            ))}
          </select>
        </div>
        <div className={styles.dashboardMobileSortGroup} aria-label="Параметры сортировки покупок">
          <button
            type="button"
            className={`${styles.dashboardMobileSortMode} ${
              ledgerSortField === "price" ? styles.dashboardMobileSortModeActive : ""
            }`}
            aria-label="Сортировать по сумме"
            title="Сортировать по сумме"
            aria-pressed={ledgerSortField === "price"}
            onClick={() => onLedgerSortFieldChange("price")}
          >
            {currencyCode}
          </button>
          <button
            type="button"
            className={`${styles.dashboardMobileSortMode} ${
              ledgerSortField === "date" ? styles.dashboardMobileSortModeActive : ""
            }`}
            aria-label="Сортировать по дате"
            title="Сортировать по дате"
            aria-pressed={ledgerSortField === "date"}
            onClick={() => onLedgerSortFieldChange("date")}
          >
            📅
          </button>
        </div>
        <button
          type="button"
          className={styles.dashboardMobileSortBtn}
          aria-label={
            ledgerSortField === "price"
              ? ledgerSortDirection === "desc"
                ? "Сейчас по сумме: сначала дорогие. Нажмите, чтобы показать сначала дешёвые"
                : "Сейчас по сумме: сначала дешёвые. Нажмите, чтобы показать сначала дорогие"
              : ledgerSortDirection === "desc"
                ? "Сейчас по дате: сначала новые. Нажмите, чтобы показать сначала старые"
                : "Сейчас по дате: сначала старые. Нажмите, чтобы показать сначала новые"
          }
          title={
            ledgerSortField === "price"
              ? ledgerSortDirection === "desc"
                ? "Сначала дорогие"
                : "Сначала дешёвые"
              : ledgerSortDirection === "desc"
                ? "Сначала новые"
                : "Сначала старые"
          }
          onClick={onToggleLedgerSortDirection}
        >
          <span
            className={`${styles.dashboardMobileSortArrow} ${
              ledgerSortDirection === "desc" ? styles.dashboardMobileSortArrowActive : ""
            }`}
            aria-hidden="true"
          >
            ↓
          </span>
          <span
            className={`${styles.dashboardMobileSortArrow} ${
              ledgerSortDirection === "asc" ? styles.dashboardMobileSortArrowActive : ""
            }`}
            aria-hidden="true"
          >
            ↑
          </span>
        </button>
      </div>

      <div className={styles.dashboardMobileLedgerTable}>
        <table>
          <thead>
            <tr>
              <th>Дата</th>
              <th>Магазин</th>
              <th>Товар</th>
              <th>Категория</th>
              <th style={{ textAlign: "right" }}>Цена</th>
            </tr>
          </thead>
          <tbody>
            {visibleLedgerReceipts.map((receipt) => {
              const isExpanded = expandedLedgerReceipts.includes(receipt.receiptId);
              const itemCount = receipt.items.length;
              const categoryCount = receipt.categories.length;
              const leadItem = receipt.items[0]?.item ?? "Без товаров";
              const itemSummary =
                itemCount <= 1
                  ? truncateLabel(leadItem, 28)
                  : `${truncateLabel(leadItem, 18)} +${itemCount - 1}`;
              const categorySummary =
                categoryCount <= 1
                  ? receipt.categories[0] ?? "Без категории"
                  : `${categoryCount} ${formatCountNoun(categoryCount, "категория", "категории", "категорий")}`;

              return (
                <Fragment key={`mobile-ledger-receipt-${receipt.receiptId}`}>
                  <tr
                    className={`${styles.dashboardMobileLedgerRow} ${
                      isExpanded ? styles.dashboardMobileLedgerRowExpanded : ""
                    }`}
                    onClick={() => onToggleLedgerReceipt(receipt.receiptId)}
                  >
                    <td>{formatDashboardDate(receipt.date)}</td>
                    <td>
                      <div className={styles.dashboardMobileLedgerStore}>
                        <span>{receipt.store}</span>
                        {!isReadOnly && receipt.sourceType !== "recurring" ? (
                          <button
                            type="button"
                            className={styles.dashboardMobileReceiptLink}
                            aria-label={`Редактировать чек #${receipt.receiptId}`}
                            onClick={(event) => {
                              event.stopPropagation();
                              onOpenEditor(receipt.receiptId);
                            }}
                          >
                            Редактировать чек #{receipt.receiptId}
                          </button>
                        ) : receipt.sourceType === "recurring" ? (
                          <span className={styles.dashboardMobileLedgerChip}>Автосписание</span>
                        ) : null}
                      </div>
                    </td>
                    <td>
                      <div className={styles.dashboardMobileLedgerSummary}>
                        <strong className={styles.dashboardMobileLedgerItemCell} title={leadItem}>
                          {itemSummary}
                        </strong>
                        <span>
                          {itemCount} {formatCountNoun(itemCount, "товар", "товара", "товаров")}
                        </span>
                      </div>
                    </td>
                    <td>{categorySummary}</td>
                    <td style={{ textAlign: "right" }}>{formatCurrency(receipt.total)}</td>
                  </tr>
                  {isExpanded ? (
                    <tr className={styles.dashboardMobileLedgerExpandedRow}>
                      <td colSpan={5}>
                        <div className={styles.dashboardMobileLedgerExpanded}>
                          {receipt.items.map((item) => (
                            <div
                              key={`mobile-ledger-item-${receipt.receiptId}-${item.id}`}
                              className={styles.dashboardMobileLedgerExpandedItem}
                            >
                              <div>
                                <strong>{item.item}</strong>
                                <span>{item.category}</span>
                              </div>
                              <strong>{formatCurrency(item.price)}</strong>
                            </div>
                          ))}
                        </div>
                      </td>
                    </tr>
                  ) : null}
                </Fragment>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
}
