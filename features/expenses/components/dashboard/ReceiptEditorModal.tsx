"use client";

import Image from "next/image";
import { useRef } from "react";
import CategoryManager from "@/features/expenses/components/CategoryManager";
import type { AddCategoryResult, DeleteCategoryResult } from "@/features/expenses/hooks/useCategoryOptions";
import type { ReceiptItem } from "@/features/expenses/types";
import styles from "./ReceiptEditorModal.module.css";
import type { ComparisonSummary, EditableReceipt, FormatCurrencyFn } from "./types";

interface ReceiptEditorModalProps {
  isOpen: boolean;
  isLoading: boolean;
  isSaving: boolean;
  isDeleting: boolean;
  isComparing: boolean;
  error: string | null;
  receipt: EditableReceipt | null;
  comparisonImage: string | null;
  comparisonSummary: ComparisonSummary | null;
  currentTotal: number;
  currencyCode: string;
  categoryOptions: string[];
  customCategories: string[];
  onAddCategory: (value: string) => Promise<AddCategoryResult>;
  onDeleteCategory: (value: string) => Promise<DeleteCategoryResult>;
  onClose: () => void;
  onStoreNameChange: (value: string) => void;
  onPurchaseDateChange: (value: string) => void;
  onPurchaseDateToday: () => void;
  onCommentChange: (value: string) => void;
  onCompareFile: (file: File) => void;
  onApplyComparison: () => void;
  onAddItem: () => void;
  onUpdateItem: (index: number, field: keyof ReceiptItem, value: string | number) => void;
  onDeleteItem: (index: number) => void;
  onDeleteReceipt: (receiptId: number) => void;
  onSave: () => void;
  formatCurrency: FormatCurrencyFn;
}

export default function ReceiptEditorModal({
  isOpen,
  isLoading,
  isSaving,
  isDeleting,
  isComparing,
  error,
  receipt,
  comparisonImage,
  comparisonSummary,
  currentTotal,
  currencyCode,
  categoryOptions,
  customCategories,
  onAddCategory,
  onDeleteCategory,
  onClose,
  onStoreNameChange,
  onPurchaseDateChange,
  onPurchaseDateToday,
  onCommentChange,
  onCompareFile,
  onApplyComparison,
  onAddItem,
  onUpdateItem,
  onDeleteItem,
  onDeleteReceipt,
  onSave,
  formatCurrency,
}: ReceiptEditorModalProps) {
  const compareFileInputRef = useRef<HTMLInputElement | null>(null);

  if (!isOpen) return null;

  const isBusy = isSaving || isDeleting || isComparing;
  const priceColumnLabel = `Цена (${currencyCode})`;

  return (
    <div className={styles.receiptEditorOverlay} onClick={onClose}>
      <div className={styles.receiptEditorModal} onClick={(e) => e.stopPropagation()}>
        <div className={styles.receiptEditorHeader}>
          <h3>✏️ Редактирование чека{receipt ? ` #${receipt.id}` : ""}</h3>
          <button
            type="button"
            className="btn btn-secondary"
            onClick={onClose}
            disabled={isBusy}
          >
            Закрыть
          </button>
        </div>

        {isLoading && (
          <div className={styles.receiptEditorLoading}>
            <div className="spinner"></div>
            <span>Загружаем чек...</span>
          </div>
        )}

        {!isLoading && error && (
          <div className="alert error" style={{ marginTop: 0 }}>
            {error}
          </div>
        )}

        {!isLoading && receipt && (
          <>
            <div className="scan-form-grid" style={{ marginBottom: "1rem" }}>
              <div>
                <label className="scan-field-label">🏪 Магазин</label>
                <input
                  type="text"
                  className="scan-field-input"
                  value={receipt.store_name}
                  onChange={(e) => onStoreNameChange(e.target.value)}
                />
              </div>
              <div>
                <div className="scan-date-label-row">
                  <label className="scan-field-label">📅 Дата покупки</label>
                  <button
                    type="button"
                    className="scan-date-today-btn"
                    onClick={onPurchaseDateToday}
                  >
                    Сегодня
                  </button>
                </div>
                <input
                  type="date"
                  className="scan-field-input"
                  value={receipt.purchase_date}
                  onChange={(e) => onPurchaseDateChange(e.target.value)}
                />
              </div>
              <div className={styles.receiptEditorCommentField}>
                <label className="scan-field-label">💬 Комментарий к чеку</label>
                <textarea
                  className={`scan-field-input ${styles.receiptEditorCommentInput}`}
                  value={receipt.comment}
                  onChange={(e) => onCommentChange(e.target.value)}
                  placeholder="Например: покупка на неделю, скидка по карте, товары для дома"
                  maxLength={500}
                  rows={4}
                />
              </div>
            </div>

            <div className={styles.receiptEditorCompare}>
              <div className={styles.receiptEditorCompareHead}>
                <h4>📸 Сверка с фото</h4>
                <div style={{ display: "flex", gap: "0.5rem", alignItems: "center" }}>
                  <input
                    ref={compareFileInputRef}
                    type="file"
                    accept="image/*"
                    className="visually-hidden"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) {
                        onCompareFile(file);
                      }
                      e.currentTarget.value = "";
                    }}
                  />
                  <button
                    type="button"
                    className="btn btn-secondary"
                    onClick={() => compareFileInputRef.current?.click()}
                    disabled={isComparing}
                  >
                    {isComparing ? "Сравниваем..." : "Загрузить фото для сравнения"}
                  </button>
                </div>
              </div>

              {comparisonImage && (
                <div className={styles.receiptEditorImageWrap}>
                  <Image
                    src={comparisonImage}
                    alt="Фото чека для сравнения"
                    width={600}
                    height={900}
                    unoptimized
                    className={styles.receiptEditorImage}
                  />
                </div>
              )}

              {comparisonSummary && (
                <div className={styles.receiptEditorSummary}>
                  {comparisonSummary.changes.length > 0 ? (
                    <ul>
                      {comparisonSummary.changes.map((change) => (
                        <li key={change}>{change}</li>
                      ))}
                    </ul>
                  ) : (
                    <p>Расхождений не найдено. Данные совпадают с фото.</p>
                  )}

                  <div className={styles.receiptEditorSummaryTotals}>
                    <span>В дашборде: {formatCurrency(comparisonSummary.currentTotal)}</span>
                    <span>По фото: {formatCurrency(comparisonSummary.analyzedTotal)}</span>
                  </div>

                  <button type="button" className="btn btn-secondary" onClick={onApplyComparison}>
                    Применить данные с фото
                  </button>
                </div>
              )}
            </div>

            <div className={styles.receiptEditorItemsHead}>
              <h4>🧾 Позиции</h4>
              <div className={styles.receiptEditorHeadActions}>
                <CategoryManager
                  customCategories={customCategories}
                  onAddCategory={onAddCategory}
                  onDeleteCategory={onDeleteCategory}
                />
                <button type="button" className="btn btn-secondary" onClick={onAddItem}>
                  + Добавить позицию
                </button>
              </div>
            </div>

            <div className="table-container">
              <table>
                <thead>
                  <tr>
                    <th>Название</th>
                    <th className="scan-col-price">{priceColumnLabel}</th>
                    <th className="scan-col-category">Категория</th>
                    <th className="scan-col-delete"></th>
                  </tr>
                </thead>
                <tbody>
                  {receipt.items.map((item, index) => (
                    <tr key={index}>
                      <td>
                        <input
                          type="text"
                          value={item.name}
                          onChange={(e) => onUpdateItem(index, "name", e.target.value)}
                        />
                      </td>
                      <td className="scan-col-price">
                        <input
                          type="number"
                          step="0.01"
                          inputMode="decimal"
                          placeholder="0.00"
                          className="scan-price-input"
                          value={item.price}
                          onChange={(e) => onUpdateItem(index, "price", parseFloat(e.target.value) || 0)}
                        />
                      </td>
                      <td>
                        <select
                          value={item.category}
                          onChange={(e) => onUpdateItem(index, "category", e.target.value)}
                        >
                          {Array.from(new Set([...categoryOptions, item.category].filter(Boolean))).map((cat) => (
                            <option key={cat} value={cat}>
                              {cat}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td>
                        <button className="delete-btn" type="button" onClick={() => onDeleteItem(index)}>
                          🗑️
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="total-row">
              <span className="total-label">💰 Итого:</span>
              <span className="total-value">{formatCurrency(currentTotal)}</span>
            </div>

            <div className={styles.receiptEditorActions}>
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => onDeleteReceipt(receipt.id)}
                disabled={isBusy}
                style={{ color: "var(--error)" }}
              >
                {isDeleting ? "Удаляем..." : "Удалить чек"}
              </button>
              <button
                type="button"
                className="btn btn-secondary"
                onClick={onClose}
                disabled={isBusy}
              >
                Отмена
              </button>
              <button
                type="button"
                className="btn btn-primary"
                onClick={onSave}
                disabled={isBusy}
              >
                {isSaving ? "Сохраняем..." : "Сохранить изменения"}
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
