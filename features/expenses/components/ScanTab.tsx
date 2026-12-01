"use client";

import { useCallback, useEffect, useRef, type DragEvent, type RefObject } from "react";
import CategoryManager from "@/features/expenses/components/CategoryManager";
import ReceiptReviewPanel from "@/features/expenses/components/scan/ReceiptReviewPanel";
import RecurringExpensesCard from "@/features/expenses/components/scan/RecurringExpensesCard";
import type { AddCategoryResult, DeleteCategoryResult } from "@/features/expenses/hooks/useCategoryOptions";
import type {
  CreateRecurringExpensePayload,
  ReceiptData,
  ReceiptItem,
  RecurringExpensePlan,
} from "@/features/expenses/types";
import styles from "./ScanTab.module.css";

interface ScanTabProps {
  uploadedImage: string | null;
  receiptData: ReceiptData | null;
  editedItems: ReceiptItem[];
  storeName: string;
  purchaseDateManual: string;
  purchaseDateWarningText: string | null;
  purchaseDatePreviewText: string | null;
  manualStoreName: string;
  manualPurchaseDate: string;
  manualTotal: string;
  categoryOptions: string[];
  customCategories: string[];
  recurringPlans: RecurringExpensePlan[];
  isRecurringLoading: boolean;
  isRecurringSaving: boolean;
  deletingRecurringId: number | null;
  isAnalyzing: boolean;
  isSaving: boolean;
  fileInputRef: RefObject<HTMLInputElement | null>;
  onDrop: (e: DragEvent) => void;
  onFileSelect: (file: File) => void;
  onAnalyze: () => void;
  onReset: () => void;
  onSave: () => void;
  onManualSave: () => void;
  onCreateRecurring: (payload: CreateRecurringExpensePayload) => Promise<void>;
  onDeleteRecurring: (id: number) => Promise<void>;
  onAddCategory: (value: string) => Promise<AddCategoryResult>;
  onDeleteCategory: (value: string) => Promise<DeleteCategoryResult>;
  onStoreNameChange: (value: string) => void;
  onPurchaseDateChange: (value: string) => void;
  onPurchaseDateManualChange: (value: string) => void;
  onManualStoreNameChange: (value: string) => void;
  onManualPurchaseDateChange: (value: string) => void;
  onManualTotalChange: (value: string) => void;
  onManualTotalBlur: () => void;
  onItemUpdate: (index: number, field: keyof ReceiptItem, value: string | number) => void;
  onItemDelete: (index: number) => void;
  currentTotal: number;
  focusManualEntrySignal?: number;
  currencyCode?: string;
}

function getLocalTodayIso(): string {
  const now = new Date();
  const local = new Date(now.getTime() - now.getTimezoneOffset() * 60_000);
  return local.toISOString().slice(0, 10);
}

export default function ScanTab({
  uploadedImage,
  receiptData,
  editedItems,
  storeName,
  purchaseDateManual,
  purchaseDateWarningText,
  purchaseDatePreviewText,
  manualStoreName,
  manualPurchaseDate,
  manualTotal,
  categoryOptions,
  customCategories,
  recurringPlans,
  isRecurringLoading,
  isRecurringSaving,
  deletingRecurringId,
  isAnalyzing,
  isSaving,
  fileInputRef,
  onDrop,
  onFileSelect,
  onAnalyze,
  onReset,
  onSave,
  onManualSave,
  onCreateRecurring,
  onDeleteRecurring,
  onAddCategory,
  onDeleteCategory,
  onStoreNameChange,
  onPurchaseDateChange,
  onPurchaseDateManualChange,
  onManualStoreNameChange,
  onManualPurchaseDateChange,
  onManualTotalChange,
  onManualTotalBlur,
  onItemUpdate,
  onItemDelete,
  currentTotal,
  focusManualEntrySignal = 0,
  currencyCode = "EUR",
}: ScanTabProps) {
  const manualSectionRef = useRef<HTMLDivElement | null>(null);
  const manualStoreInputRef = useRef<HTMLInputElement | null>(null);

  const focusManualEntry = useCallback(() => {
    manualSectionRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    window.setTimeout(() => {
      manualStoreInputRef.current?.focus();
      manualStoreInputRef.current?.select();
    }, 150);
  }, []);

  useEffect(() => {
    if (!focusManualEntrySignal || uploadedImage) return;
    focusManualEntry();
  }, [focusManualEntry, focusManualEntrySignal, uploadedImage]);

  const handleUploadClick = () => {
    fileInputRef.current?.click();
  };

  if (uploadedImage) {
    return (
      <ReceiptReviewPanel
        uploadedImage={uploadedImage}
        receiptData={receiptData}
        editedItems={editedItems}
        storeName={storeName}
        purchaseDateManual={purchaseDateManual}
        purchaseDateWarningText={purchaseDateWarningText}
        purchaseDatePreviewText={purchaseDatePreviewText}
        categoryOptions={categoryOptions}
        customCategories={customCategories}
        isAnalyzing={isAnalyzing}
        isSaving={isSaving}
        currentTotal={currentTotal}
        currencyCode={currencyCode}
        onAnalyze={onAnalyze}
        onReset={onReset}
        onSave={onSave}
        onAddCategory={onAddCategory}
        onDeleteCategory={onDeleteCategory}
        onStoreNameChange={onStoreNameChange}
        onPurchaseDateToday={() => onPurchaseDateChange(getLocalTodayIso())}
        onPurchaseDateManualChange={onPurchaseDateManualChange}
        onItemUpdate={onItemUpdate}
        onItemDelete={onItemDelete}
      />
    );
  }

  return (
    <div className={styles.scanEmptyState}>
      <div className={`card ${styles.scanEmptyHero}`}>
        <div className={styles.scanEmptyHeroCopy}>
          <div className={styles.scanEmptyKicker}>Первые шаги</div>
          <h3>Добавьте первый чек за пару действий</h3>
          <p>
            Загрузите фото или введите сумму вручную. После сохранения данные сразу попадут в ваш дашборд и
            останутся привязанными только к вашему аккаунту.
          </p>
        </div>

        <div className={styles.scanEmptySteps}>
          <div className={styles.scanEmptyStep}>
            <strong>1</strong>
            <span>Загрузите фото или откройте быстрый ввод.</span>
          </div>
          <div className={styles.scanEmptyStep}>
            <strong>2</strong>
            <span>Проверьте магазин, дату, позиции и категории.</span>
          </div>
          <div className={styles.scanEmptyStep}>
            <strong>3</strong>
            <span>Сохраните чек и посмотрите аналитику в дашборде.</span>
          </div>
        </div>

        <div className={styles.scanEmptyActions}>
          <button type="button" className="btn btn-primary" onClick={handleUploadClick}>
            Загрузить фото
          </button>
          <button type="button" className="btn btn-secondary" onClick={focusManualEntry}>
            Ввести вручную
          </button>
        </div>
      </div>

      <div className={styles.scanEmptyPanels}>
        <div className={`card ${styles.scanPanelCard} ${styles.scanPanelCardUpload}`}>
          <h3>Загрузите фото чека</h3>
          <div
            className={styles.uploadArea}
            onDrop={onDrop}
            onDragOver={(e) => e.preventDefault()}
            onClick={handleUploadClick}
          >
            <div className={styles.uploadIcon}>Загрузить</div>
            <p>Перетащите изображение сюда или нажмите для выбора файла</p>
            <span>Поддерживаются JPG и PNG</span>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              className="visually-hidden"
              onChange={(e) => e.target.files?.[0] && onFileSelect(e.target.files[0])}
            />
          </div>
        </div>

        <div className={`card ${styles.scanPanelCard} ${styles.scanPanelCardManual}`} ref={manualSectionRef}>
          <div className={styles.scanPanelCardMain}>
            <h3>Быстрое добавление</h3>
            <p className="scan-field-hint">Сохраните общую сумму, если фото чека нет.</p>

            <div className={`scan-form-grid ${styles.scanManualGrid}`}>
              <div>
                <label className="scan-field-label">Магазин</label>
                <input
                  ref={manualStoreInputRef}
                  type="text"
                  value={manualStoreName}
                  onChange={(e) => onManualStoreNameChange(e.target.value)}
                  className="scan-field-input"
                  placeholder="Название магазина"
                />
              </div>

              <div>
                <div className="scan-date-label-row">
                  <label className="scan-field-label">Дата покупки</label>
                </div>
                <input
                  type="date"
                  value={manualPurchaseDate}
                  onChange={(e) => onManualPurchaseDateChange(e.target.value)}
                  className="scan-field-input"
                />
              </div>

              <div className={styles.scanManualTotalField}>
                <label className="scan-field-label">{`Общая сумма (${currencyCode})`}</label>
                <input
                  type="text"
                  inputMode="decimal"
                  value={manualTotal}
                  onChange={(e) => onManualTotalChange(e.target.value)}
                  onBlur={onManualTotalBlur}
                  className="scan-field-input"
                  placeholder="12,49 или 1 234,56"
                />
                <p className="scan-field-hint">Поддерживаются точка, запятая, пробелы и символ валюты.</p>
              </div>
            </div>
          </div>

          <button className="btn btn-primary btn-full" onClick={onManualSave} disabled={isSaving}>
            {isSaving ? (
              <>
                <div className="spinner"></div>
                Сохранение...
              </>
            ) : (
              <>Сохранить без чека</>
            )}
          </button>

          <div className={styles.scanPanelCardFooter}>
            <div className={styles.categoryManagerPanel}>
              <h4>Категории</h4>
              <CategoryManager
                customCategories={customCategories}
                onAddCategory={onAddCategory}
                onDeleteCategory={onDeleteCategory}
              />
            </div>
          </div>
        </div>

        <RecurringExpensesCard
          currencyCode={currencyCode}
          categoryOptions={categoryOptions}
          recurringPlans={recurringPlans}
          isRecurringLoading={isRecurringLoading}
          isRecurringSaving={isRecurringSaving}
          deletingRecurringId={deletingRecurringId}
          onCreateRecurring={onCreateRecurring}
          onDeleteRecurring={onDeleteRecurring}
        />
      </div>
    </div>
  );
}
