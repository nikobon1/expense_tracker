"use client";

import { Fragment } from "react";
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
    <section className="dashboard-mobile-ledger">
      <div className="dashboard-mobile-panel-head">
        <div className="dashboard-mobile-panel-head-main">
          <span className="dashboard-mobile-panel-kicker">Детализация расходов</span>
          <h3>Последние покупки</h3>
        </div>
        <span className="dashboard-mobile-panel-note">
          {visibleLedgerReceipts.length} {formatCountNoun(visibleLedgerReceipts.length, "чек", "чека", "чеков")}
        </span>
      </div>

      <div className="dashboard-mobile-ledger-actions">
        <div className="dashboard-mobile-ledger-filter">
          <select
            className="dashboard-mobile-select"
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
        <div className="dashboard-mobile-sort-group" aria-label="Параметры сортировки покупок">
          <button
            type="button"
            className={`dashboard-mobile-sort-mode ${ledgerSortField === "price" ? "active" : ""}`}
            aria-label="Сортировать по сумме"
            title="Сортировать по сумме"
            aria-pressed={ledgerSortField === "price"}
            onClick={() => onLedgerSortFieldChange("price")}
          >
            {currencyCode}
          </button>
          <button
            type="button"
            className={`dashboard-mobile-sort-mode ${ledgerSortField === "date" ? "active" : ""}`}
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
          className="dashboard-mobile-sort-btn"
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
            className={`dashboard-mobile-sort-arrow ${ledgerSortDirection === "desc" ? "active" : ""}`}
            aria-hidden="true"
          >
            ↓
          </span>
          <span
            className={`dashboard-mobile-sort-arrow ${ledgerSortDirection === "asc" ? "active" : ""}`}
            aria-hidden="true"
          >
            ↑
          </span>
        </button>
      </div>

      <div className="dashboard-mobile-ledger-table">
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
                    className={`dashboard-mobile-ledger-row ${isExpanded ? "is-expanded" : ""}`}
                    onClick={() => onToggleLedgerReceipt(receipt.receiptId)}
                  >
                    <td>{formatDashboardDate(receipt.date)}</td>
                    <td>
                      <div className="dashboard-mobile-ledger-store">
                        <span>{receipt.store}</span>
                        {!isReadOnly && receipt.sourceType !== "recurring" ? (
                          <button
                            type="button"
                            className="dashboard-mobile-receipt-link"
                            aria-label={`Редактировать чек #${receipt.receiptId}`}
                            onClick={(event) => {
                              event.stopPropagation();
                              onOpenEditor(receipt.receiptId);
                            }}
                          >
                            Редактировать чек #{receipt.receiptId}
                          </button>
                        ) : receipt.sourceType === "recurring" ? (
                          <span className="dashboard-mobile-ledger-chip">Автосписание</span>
                        ) : null}
                      </div>
                    </td>
                    <td>
                      <div className="dashboard-mobile-ledger-summary">
                        <strong className="dashboard-mobile-ledger-item-cell" title={leadItem}>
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
                    <tr className="dashboard-mobile-ledger-expanded-row">
                      <td colSpan={5}>
                        <div className="dashboard-mobile-ledger-expanded">
                          {receipt.items.map((item) => (
                            <div
                              key={`mobile-ledger-item-${receipt.receiptId}-${item.id}`}
                              className="dashboard-mobile-ledger-expanded-item"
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
