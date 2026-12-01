"use client";

import Image from "next/image";
import CategoryManager from "@/features/expenses/components/CategoryManager";
import type { AddCategoryResult, DeleteCategoryResult } from "@/features/expenses/hooks/useCategoryOptions";
import type { ReceiptData, ReceiptItem } from "@/features/expenses/types";
import { formatCurrencyAmount } from "@/lib/currency";
import styles from "./ReceiptReviewPanel.module.css";

interface ReceiptReviewPanelProps {
  uploadedImage: string;
  receiptData: ReceiptData | null;
  editedItems: ReceiptItem[];
  storeName: string;
  purchaseDateManual: string;
  purchaseDateWarningText: string | null;
  purchaseDatePreviewText: string | null;
  categoryOptions: string[];
  customCategories: string[];
  isAnalyzing: boolean;
  isSaving: boolean;
  currentTotal: number;
  currencyCode: string;
  onAnalyze: () => void;
  onReset: () => void;
  onSave: () => void;
  onAddCategory: (value: string) => Promise<AddCategoryResult>;
  onDeleteCategory: (value: string) => Promise<DeleteCategoryResult>;
  onStoreNameChange: (value: string) => void;
  onPurchaseDateToday: () => void;
  onPurchaseDateManualChange: (value: string) => void;
  onItemUpdate: (index: number, field: keyof ReceiptItem, value: string | number) => void;
  onItemDelete: (index: number) => void;
}

export default function ReceiptReviewPanel({
  uploadedImage,
  receiptData,
  editedItems,
  storeName,
  purchaseDateManual,
  purchaseDateWarningText,
  purchaseDatePreviewText,
  categoryOptions,
  customCategories,
  isAnalyzing,
  isSaving,
  currentTotal,
  currencyCode,
  onAnalyze,
  onReset,
  onSave,
  onAddCategory,
  onDeleteCategory,
  onStoreNameChange,
  onPurchaseDateToday,
  onPurchaseDateManualChange,
  onItemUpdate,
  onItemDelete,
}: ReceiptReviewPanelProps) {
  const formatCurrency = (value: number) =>
    formatCurrencyAmount(value, currencyCode, {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });

  return (
    <div className={styles.previewContainer}>
      <div className="card">
        <h3>Загруженный чек</h3>
        <div className={styles.previewImage}>
          <Image
            src={uploadedImage}
            alt="Чек"
            width={1200}
            height={1800}
            unoptimized
            className={styles.scanImage}
          />
        </div>
        <button className="btn btn-secondary btn-full mt-16" onClick={onReset}>
          Удалить
        </button>
      </div>

      <div>
        {!receiptData && (
          <div className="card">
            <h3>Анализ чека</h3>
            <button className="btn btn-primary btn-full" onClick={onAnalyze} disabled={isAnalyzing}>
              {isAnalyzing ? (
                <>
                  <div className="spinner"></div>
                  Анализируем...
                </>
              ) : (
                <>Распознать чек</>
              )}
            </button>
          </div>
        )}

        {receiptData && editedItems.length > 0 && (
          <div className="card">
            <h3>Проверьте данные</h3>

            <div className="scan-form-grid">
              <div>
                <label className="scan-field-label">Магазин</label>
                <input
                  type="text"
                  value={storeName}
                  onChange={(e) => onStoreNameChange(e.target.value)}
                  className="scan-field-input"
                />
              </div>

              <div>
                <div className="scan-date-label-row">
                  <label className="scan-field-label">Дата покупки</label>
                  <button
                    type="button"
                    className="scan-date-today-btn"
                    onClick={onPurchaseDateToday}
                  >
                    Сегодня
                  </button>
                </div>
                <p className="scan-field-hint">Можно исправить дату вручную и ввести её в формате ДД/ММ/ГГГГ.</p>
                <input
                  type="text"
                  value={purchaseDateManual}
                  onChange={(e) => onPurchaseDateManualChange(e.target.value)}
                  placeholder="Например: 14/02/2026"
                  inputMode="numeric"
                  className={`scan-field-input ${styles.scanDateManualInput}`}
                />
                {purchaseDatePreviewText ? (
                  <div className={styles.scanDatePreview} aria-live="polite">
                    {purchaseDatePreviewText}
                  </div>
                ) : null}
                {purchaseDateWarningText ? (
                  <div className={styles.scanDateWarning} role="alert">
                    {purchaseDateWarningText}
                  </div>
                ) : null}
              </div>
            </div>

            <div className={styles.itemsHead}>
              <h4>Категории и позиции</h4>
              <CategoryManager
                customCategories={customCategories}
                onAddCategory={onAddCategory}
                onDeleteCategory={onDeleteCategory}
              />
            </div>

            <div className="table-container">
              <table>
                <thead>
                  <tr>
                    <th>Название</th>
                    <th className="scan-col-price">{`Цена (${currencyCode})`}</th>
                    <th className="scan-col-category">Категория</th>
                    <th className="scan-col-delete"></th>
                  </tr>
                </thead>
                <tbody>
                  {editedItems.map((item, index) => (
                    <tr key={index}>
                      <td>
                        <input
                          type="text"
                          value={item.name}
                          onChange={(e) => onItemUpdate(index, "name", e.target.value)}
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
                          onChange={(e) => onItemUpdate(index, "price", parseFloat(e.target.value) || 0)}
                        />
                      </td>
                      <td>
                        <select value={item.category} onChange={(e) => onItemUpdate(index, "category", e.target.value)}>
                          {Array.from(new Set([...categoryOptions, item.category].filter(Boolean))).map((cat) => (
                            <option key={cat} value={cat}>
                              {cat}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td>
                        <button className="delete-btn" onClick={() => onItemDelete(index)}>
                          Удалить
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="total-row">
              <span className="total-label">Итого:</span>
              <span className="total-value">{formatCurrency(currentTotal)}</span>
            </div>

            <button className="btn btn-primary btn-full mt-16" onClick={onSave} disabled={isSaving}>
              {isSaving ? (
                <>
                  <div className="spinner"></div>
                  Сохранение...
                </>
              ) : (
                <>Сохранить в базу</>
              )}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
