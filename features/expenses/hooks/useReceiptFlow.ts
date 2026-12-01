"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { DEFAULT_CATEGORY } from "@/features/expenses/constants";
import { optimizeImageForUpload } from "@/features/expenses/image-upload";
import type { AlertState, ReceiptData, ReceiptItem } from "@/features/expenses/types";
import { formatAmountForInput, parseFlexibleAmount } from "@/lib/amount";
import { analyzeReceipt, saveReceipt } from "@/lib/api";
import { DEFAULT_CURRENCY, normalizeCurrencyCode } from "@/lib/currency";
import { getReceiptDateWarning } from "@/lib/receipt-date-warning";

type ScanDraftState = {
  uploadedImage: string | null;
  receiptData: ReceiptData | null;
  editedItems: ReceiptItem[];
  storeName: string;
  purchaseDate: string;
  purchaseDateManual: string;
};

type ManualEntryState = {
  storeName: string;
  purchaseDate: string;
  total: string;
};

const INITIAL_SCAN_DRAFT: ScanDraftState = {
  uploadedImage: null,
  receiptData: null,
  editedItems: [],
  storeName: "",
  purchaseDate: "",
  purchaseDateManual: "",
};

function formatDdMmYyyy(isoDate: string): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(isoDate);
  if (!match) return isoDate;
  return `${match[3]}/${match[2]}/${match[1]}`;
}

function toIsoDateIfValid(year: number, month: number, day: number): string | null {
  const dt = new Date(Date.UTC(year, month - 1, day));
  if (dt.getUTCFullYear() !== year || dt.getUTCMonth() !== month - 1 || dt.getUTCDate() !== day) {
    return null;
  }
  return `${year.toString().padStart(4, "0")}-${month.toString().padStart(2, "0")}-${day.toString().padStart(2, "0")}`;
}

function parseManualDate(value: string): string | null {
  const raw = value.trim();
  if (!raw) return null;

  const normalized = raw.replace(/\./g, "/").replace(/-/g, "/");

  let match = /^(\d{2})\/(\d{2})\/(\d{2})$/.exec(normalized);
  if (match) {
    return toIsoDateIfValid(2000 + Number(match[3]), Number(match[2]), Number(match[1]));
  }

  match = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(normalized);
  if (match) {
    return toIsoDateIfValid(Number(match[3]), Number(match[2]), Number(match[1]));
  }

  match = /^(\d{4})\/(\d{2})\/(\d{2})$/.exec(normalized);
  if (match) {
    return toIsoDateIfValid(Number(match[1]), Number(match[2]), Number(match[3]));
  }

  return null;
}

function getLocalTodayIso(): string {
  const now = new Date();
  const local = new Date(now.getTime() - now.getTimezoneOffset() * 60_000);
  return local.toISOString().slice(0, 10);
}

function createInitialManualEntry(): ManualEntryState {
  return {
    storeName: "",
    purchaseDate: getLocalTodayIso(),
    total: "",
  };
}

function notifyExpensesChanged() {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new Event("expense-tracker:expenses-changed"));
}

function getDateWarningThresholdDays(): number {
  const raw = process.env.NEXT_PUBLIC_RECEIPT_DATE_WARNING_DAYS;
  const parsed = Number(raw);
  if (!Number.isFinite(parsed) || parsed < 0) return 1;
  return Math.floor(parsed);
}

function getDateWarningText(purchaseDate: string): string | null {
  const warning = getReceiptDateWarning(purchaseDate, getDateWarningThresholdDays());
  if (!warning?.shouldWarn) return null;

  if (warning.direction === "past") {
    return `Дата чека на ${warning.diffDays} дн. раньше сегодняшней. Проверьте дату перед сохранением.`;
  }

  if (warning.direction === "future") {
    return `Дата чека на ${warning.diffDays} дн. позже сегодняшней. Проверьте дату перед сохранением.`;
  }

  return null;
}

type ReceiptSavedPayload = {
  purchaseDate: string;
  currency: string;
};

type UseReceiptFlowOptions = {
  onSaved?: (payload: ReceiptSavedPayload) => void;
};

export function useReceiptFlow(defaultCurrency: string = DEFAULT_CURRENCY, options?: UseReceiptFlowOptions) {
  const [scanDraft, setScanDraft] = useState<ScanDraftState>(INITIAL_SCAN_DRAFT);
  const [manualEntry, setManualEntry] = useState<ManualEntryState>(createInitialManualEntry);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [alert, setAlert] = useState<AlertState | null>(null);

  const onSaved = options?.onSaved;
  const fileInputRef = useRef<HTMLInputElement>(null);

  const purchaseDateWarningText = useMemo(
    () => getDateWarningText(scanDraft.purchaseDate),
    [scanDraft.purchaseDate]
  );

  const purchaseDatePreviewText = useMemo(() => {
    const parsed = parseManualDate(scanDraft.purchaseDateManual);
    if (!parsed) return null;
    return `Сохранится как: ${formatDdMmYyyy(parsed)}`;
  }, [scanDraft.purchaseDateManual]);

  useEffect(() => {
    if (!alert) return;
    const timer = setTimeout(() => setAlert(null), 3000);
    return () => clearTimeout(timer);
  }, [alert]);

  const handleFile = useCallback(async (file: File) => {
    try {
      const optimizedImage = await optimizeImageForUpload(file);
      setScanDraft({
        ...INITIAL_SCAN_DRAFT,
        uploadedImage: optimizedImage,
      });
      setAlert(null);
    } catch (error) {
      setAlert({
        type: "error",
        message: error instanceof Error ? error.message : "Ошибка подготовки изображения",
      });
    }
  }, []);

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      const file = e.dataTransfer.files[0];
      if (file && file.type.startsWith("image/")) {
        void handleFile(file);
      }
    },
    [handleFile]
  );

  const handleAnalyzeReceipt = useCallback(async () => {
    if (!scanDraft.uploadedImage) return;

    setIsAnalyzing(true);
    try {
      const data = await analyzeReceipt(scanDraft.uploadedImage);
      const normalizedData: ReceiptData = {
        ...data,
        currency: normalizeCurrencyCode(defaultCurrency),
      };
      setScanDraft((prev) => ({
        ...prev,
        receiptData: normalizedData,
        editedItems: normalizedData.items,
        storeName: normalizedData.store_name,
        purchaseDate: normalizedData.purchase_date,
        purchaseDateManual: formatDdMmYyyy(normalizedData.purchase_date),
      }));
      setAlert({ type: "success", message: 'Чек распознан. Проверьте дату и нажмите "Сохранить в базу".' });
    } catch (error) {
      setAlert({
        type: "error",
        message: error instanceof Error ? error.message : "Ошибка анализа",
      });
    } finally {
      setIsAnalyzing(false);
    }
  }, [defaultCurrency, scanDraft.uploadedImage]);

  const setStoreName = useCallback((value: string) => {
    setScanDraft((prev) => ({ ...prev, storeName: value }));
  }, []);

  const handlePurchaseDateChange = useCallback((value: string) => {
    setScanDraft((prev) => ({
      ...prev,
      purchaseDate: value,
      purchaseDateManual: formatDdMmYyyy(value),
    }));
  }, []);

  const handlePurchaseDateManualChange = useCallback((value: string) => {
    const parsed = parseManualDate(value);
    setScanDraft((prev) => ({
      ...prev,
      purchaseDateManual: value,
      purchaseDate: parsed ?? prev.purchaseDate,
    }));
  }, []);

  const setManualStoreName = useCallback((value: string) => {
    setManualEntry((prev) => ({ ...prev, storeName: value }));
  }, []);

  const setManualPurchaseDate = useCallback((value: string) => {
    setManualEntry((prev) => ({ ...prev, purchaseDate: value }));
  }, []);

  const setManualTotal = useCallback((value: string) => {
    setManualEntry((prev) => ({ ...prev, total: value }));
  }, []);

  const handleSaveReceipt = useCallback(async () => {
    if (scanDraft.editedItems.length === 0) return;

    const warning = getReceiptDateWarning(scanDraft.purchaseDate, getDateWarningThresholdDays());
    if (warning?.shouldWarn && typeof window !== "undefined") {
      const directionText = warning.direction === "past" ? "раньше" : "позже";
      const confirmed = window.confirm(
        `Дата чека на ${warning.diffDays} дн. ${directionText} сегодняшней. Сохранить всё равно?`
      );
      if (!confirmed) return;
    }

    const currency = normalizeCurrencyCode(defaultCurrency);
    setIsSaving(true);
    try {
      await saveReceipt({
        store_name: scanDraft.storeName,
        purchase_date: scanDraft.purchaseDate,
        items: scanDraft.editedItems,
        currency,
      });

      setAlert({ type: "success", message: "Чек сохранен в базу данных" });
      setScanDraft(INITIAL_SCAN_DRAFT);
      notifyExpensesChanged();
      onSaved?.({
        purchaseDate: scanDraft.purchaseDate,
        currency,
      });
    } catch (error) {
      setAlert({
        type: "error",
        message: error instanceof Error && error.message ? error.message : "Ошибка сохранения в БД",
      });
    } finally {
      setIsSaving(false);
    }
  }, [defaultCurrency, onSaved, scanDraft.editedItems, scanDraft.purchaseDate, scanDraft.storeName]);

  const handleManualSave = useCallback(async () => {
    const normalizedStoreName = manualEntry.storeName.trim();
    const totalAmount = parseFlexibleAmount(manualEntry.total);

    if (!normalizedStoreName) {
      setAlert({ type: "error", message: "Укажите магазин перед сохранением." });
      return;
    }

    if (!manualEntry.purchaseDate) {
      setAlert({ type: "error", message: "Выберите дату покупки." });
      return;
    }

    if (totalAmount === null || totalAmount <= 0) {
      setAlert({
        type: "error",
        message: "Введите сумму больше нуля. Поддерживаются форматы: 12.49, 12,49, 1 234,56, €12.49.",
      });
      return;
    }

    const currency = normalizeCurrencyCode(defaultCurrency);
    const savedPurchaseDate = manualEntry.purchaseDate;

    setIsSaving(true);
    try {
      await saveReceipt({
        store_name: normalizedStoreName,
        purchase_date: savedPurchaseDate,
        currency,
        items: [
          {
            name: "Покупка без чека",
            price: totalAmount,
            category: DEFAULT_CATEGORY,
          },
        ],
      });

      setAlert({ type: "success", message: "Покупка без чека сохранена." });
      setManualEntry(createInitialManualEntry());
      notifyExpensesChanged();
      onSaved?.({
        purchaseDate: savedPurchaseDate,
        currency,
      });
    } catch (error) {
      setAlert({
        type: "error",
        message: error instanceof Error && error.message ? error.message : "Не удалось сохранить покупку.",
      });
    } finally {
      setIsSaving(false);
    }
  }, [defaultCurrency, manualEntry.purchaseDate, manualEntry.storeName, manualEntry.total, onSaved]);

  const normalizeManualTotal = useCallback(() => {
    const parsed = parseFlexibleAmount(manualEntry.total);
    if (parsed === null) return;
    setManualEntry((prev) => ({ ...prev, total: formatAmountForInput(parsed) }));
  }, [manualEntry.total]);

  const updateItem = useCallback((index: number, field: keyof ReceiptItem, value: string | number) => {
    setScanDraft((prev) => {
      const nextItems = [...prev.editedItems];
      nextItems[index] = { ...nextItems[index], [field]: value };
      return { ...prev, editedItems: nextItems };
    });
  }, []);

  const deleteItem = useCallback((index: number) => {
    setScanDraft((prev) => ({
      ...prev,
      editedItems: prev.editedItems.filter((_, i) => i !== index),
    }));
  }, []);

  const resetScanner = useCallback(() => {
    setScanDraft(INITIAL_SCAN_DRAFT);
  }, []);

  const currentTotal = useMemo(
    () => scanDraft.editedItems.reduce((sum, item) => sum + Number(item.price), 0),
    [scanDraft.editedItems]
  );

  return {
    uploadedImage: scanDraft.uploadedImage,
    isAnalyzing,
    receiptData: scanDraft.receiptData,
    editedItems: scanDraft.editedItems,
    storeName: scanDraft.storeName,
    purchaseDate: scanDraft.purchaseDate,
    purchaseDateManual: scanDraft.purchaseDateManual,
    purchaseDateWarningText,
    purchaseDatePreviewText,
    manualStoreName: manualEntry.storeName,
    manualPurchaseDate: manualEntry.purchaseDate,
    manualTotal: manualEntry.total,
    isSaving,
    alert,
    fileInputRef,
    handleDrop,
    handleFile,
    handleAnalyzeReceipt,
    handleSaveReceipt,
    handleManualSave,
    setStoreName,
    setPurchaseDate: handlePurchaseDateChange,
    setPurchaseDateManual: handlePurchaseDateManualChange,
    setManualStoreName,
    setManualPurchaseDate,
    setManualTotal,
    normalizeManualTotal,
    updateItem,
    deleteItem,
    resetScanner,
    currentTotal,
  };
}
