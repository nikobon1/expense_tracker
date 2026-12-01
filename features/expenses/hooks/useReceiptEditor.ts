"use client";

import { useCallback, useMemo, useState } from "react";
import {
  buildComparisonSummary,
  getLocalTodayIso,
  optimizeImageForUpload,
  sanitizeItems,
} from "@/features/expenses/components/dashboard/dashboard-helpers";
import type { EditableReceipt } from "@/features/expenses/components/dashboard/types";
import type { ReceiptData, ReceiptItem } from "@/features/expenses/types";
import { analyzeReceipt, deleteReceipt, getReceipt, updateReceipt } from "@/lib/api";

interface UseReceiptEditorParams {
  currencyCode: string;
  isReadOnly: boolean;
  readOnlyNotice: string;
  onRefresh?: () => void;
}

export function useReceiptEditor({
  currencyCode,
  isReadOnly,
  readOnlyNotice,
  onRefresh,
}: UseReceiptEditorParams) {
  const [isEditorOpen, setIsEditorOpen] = useState(false);
  const [isEditorLoading, setIsEditorLoading] = useState(false);
  const [isEditorSaving, setIsEditorSaving] = useState(false);
  const [isEditorDeleting, setIsEditorDeleting] = useState(false);
  const [isComparing, setIsComparing] = useState(false);
  const [editorError, setEditorError] = useState<string | null>(null);
  const [editorReceipt, setEditorReceipt] = useState<EditableReceipt | null>(null);
  const [comparisonImage, setComparisonImage] = useState<string | null>(null);
  const [comparisonData, setComparisonData] = useState<ReceiptData | null>(null);

  const currentEditorTotal = useMemo(() => {
    if (!editorReceipt) return 0;
    return sanitizeItems(editorReceipt.items).reduce((sum, item) => sum + Number(item.price || 0), 0);
  }, [editorReceipt]);

  const comparisonSummary = useMemo(() => {
    if (!editorReceipt || !comparisonData) return null;
    return buildComparisonSummary(editorReceipt, comparisonData, currencyCode);
  }, [editorReceipt, comparisonData, currencyCode]);

  const openEditor = useCallback(
    async (receiptId: number) => {
      if (isReadOnly) {
        window.alert(readOnlyNotice);
        return;
      }

      setIsEditorOpen(true);
      setIsEditorLoading(true);
      setEditorError(null);
      setComparisonImage(null);
      setComparisonData(null);

      try {
        const receipt = await getReceipt(receiptId);
        setEditorReceipt({
          id: receipt.id,
          store_name: receipt.store_name,
          purchase_date: receipt.purchase_date,
          items: sanitizeItems(receipt.items),
          comment: receipt.comment ?? "",
          source: receipt.source ?? null,
        });
      } catch (error) {
        setEditorError(error instanceof Error ? error.message : "Не удалось загрузить чек");
        setEditorReceipt(null);
      } finally {
        setIsEditorLoading(false);
      }
    },
    [isReadOnly, readOnlyNotice]
  );

  const closeEditor = useCallback(() => {
    if (isEditorSaving || isEditorDeleting || isComparing) return;
    setIsEditorOpen(false);
    setIsEditorLoading(false);
    setIsEditorDeleting(false);
    setEditorError(null);
    setEditorReceipt(null);
    setComparisonImage(null);
    setComparisonData(null);
  }, [isComparing, isEditorDeleting, isEditorSaving]);

  const setStoreName = useCallback((value: string) => {
    setEditorReceipt((prev) => (prev ? { ...prev, store_name: value } : prev));
  }, []);

  const setPurchaseDate = useCallback((value: string) => {
    setEditorReceipt((prev) => (prev ? { ...prev, purchase_date: value } : prev));
  }, []);

  const setPurchaseDateToday = useCallback(() => {
    setEditorReceipt((prev) => (prev ? { ...prev, purchase_date: getLocalTodayIso() } : prev));
  }, []);

  const setComment = useCallback((value: string) => {
    setEditorReceipt((prev) => (prev ? { ...prev, comment: value } : prev));
  }, []);

  const updateEditorItem = useCallback((index: number, field: keyof ReceiptItem, value: string | number) => {
    setEditorReceipt((prev) => {
      if (!prev) return prev;
      const nextItems = [...prev.items];
      nextItems[index] = { ...nextItems[index], [field]: value };
      return { ...prev, items: nextItems };
    });
  }, []);

  const deleteEditorItem = useCallback((index: number) => {
    setEditorReceipt((prev) => {
      if (!prev) return prev;
      return { ...prev, items: prev.items.filter((_, i) => i !== index) };
    });
  }, []);

  const addEditorItem = useCallback(() => {
    setEditorReceipt((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        items: [...prev.items, { name: "", price: 0, category: "Другое" }],
      };
    });
  }, []);

  const handleCompareFile = useCallback(
    async (file: File) => {
      if (!editorReceipt) return;

      setEditorError(null);
      setIsComparing(true);

      try {
        const optimizedImage = await optimizeImageForUpload(file);
        setComparisonImage(optimizedImage);
        const analyzed = await analyzeReceipt(optimizedImage);
        setComparisonData(analyzed);
      } catch (error) {
        setEditorError(error instanceof Error ? error.message : "Не удалось сравнить с фото");
      } finally {
        setIsComparing(false);
      }
    },
    [editorReceipt]
  );

  const handleApplyComparison = useCallback(() => {
    if (!editorReceipt || !comparisonData) return;

    setEditorReceipt({
      ...editorReceipt,
      store_name: (comparisonData.store_name ?? "").trim(),
      purchase_date: comparisonData.purchase_date ?? "",
      items: sanitizeItems(comparisonData.items ?? []),
    });
  }, [comparisonData, editorReceipt]);

  const handleSaveEditor = useCallback(async () => {
    if (!editorReceipt) return;

    const preparedItems = sanitizeItems(editorReceipt.items);
    if (!editorReceipt.store_name.trim()) {
      setEditorError("Укажите магазин");
      return;
    }

    if (!editorReceipt.purchase_date) {
      setEditorError("Укажите дату покупки");
      return;
    }

    if (preparedItems.length === 0) {
      setEditorError("Добавьте хотя бы одну позицию");
      return;
    }

    setEditorError(null);
    setIsEditorSaving(true);

    try {
      await updateReceipt(editorReceipt.id, {
        store_name: editorReceipt.store_name.trim(),
        purchase_date: editorReceipt.purchase_date,
        items: preparedItems,
        comment: editorReceipt.comment.trim(),
      });

      setIsEditorOpen(false);
      setIsEditorLoading(false);
      setIsEditorDeleting(false);
      setEditorError(null);
      setEditorReceipt(null);
      setComparisonImage(null);
      setComparisonData(null);
      onRefresh?.();
    } catch (error) {
      setEditorError(error instanceof Error ? error.message : "Не удалось сохранить изменения");
    } finally {
      setIsEditorSaving(false);
    }
  }, [editorReceipt, onRefresh]);

  const handleDeleteReceipt = useCallback(
    async (receiptId: number, options?: { fromEditor?: boolean }) => {
      const fromEditor = options?.fromEditor ?? false;
      if (!window.confirm(`Удалить чек #${receiptId}? Это действие нельзя отменить.`)) {
        return;
      }

      if (fromEditor) {
        setEditorError(null);
        setIsEditorDeleting(true);
      }

      try {
        await deleteReceipt(receiptId);

        if (fromEditor) {
          setIsEditorOpen(false);
          setIsEditorLoading(false);
          setEditorReceipt(null);
          setComparisonImage(null);
          setComparisonData(null);
        }

        await onRefresh?.();
      } catch (error) {
        const message = error instanceof Error ? error.message : "Не удалось удалить чек";
        if (fromEditor) {
          setEditorError(message);
        } else {
          window.alert(message);
        }
      } finally {
        if (fromEditor) {
          setIsEditorDeleting(false);
        }
      }
    },
    [onRefresh]
  );

  return {
    isEditorOpen,
    isEditorLoading,
    isEditorSaving,
    isEditorDeleting,
    isComparing,
    editorError,
    editorReceipt,
    comparisonImage,
    comparisonSummary,
    currentEditorTotal,
    openEditor,
    closeEditor,
    setStoreName,
    setPurchaseDate,
    setPurchaseDateToday,
    setComment,
    updateEditorItem,
    deleteEditorItem,
    addEditorItem,
    handleCompareFile,
    handleApplyComparison,
    handleSaveEditor,
    handleDeleteReceipt,
  };
}
