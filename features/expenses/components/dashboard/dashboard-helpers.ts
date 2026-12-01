import { CHART_COLORS } from "@/features/expenses/constants";
import type { Expense, ReceiptData, ReceiptItem } from "@/features/expenses/types";
import type { DailyReceiptSegment } from "@/features/expenses/utils";
import { formatCurrencyAmount } from "@/lib/currency";
import type {
  ComparisonSummary,
  DashboardRangePreset,
  EditableReceipt,
} from "./types";

export const MAX_UPLOAD_DIMENSION = 1600;
export const MAX_ANALYZE_PAYLOAD_CHARS = 3_500_000;
export const DAILY_CHART_STEP = 20;
export const DAILY_CHART_CLIP_LIMIT = 120;

export const DASHBOARD_ASSISTANT_SUGGESTIONS = [
  "На что я трачу больше, чем в прошлом периоде?",
  "Какая категория сейчас самая дорогая?",
  "Какие магазины сильнее всего влияют на расходы?",
  "Что выбивается из обычной динамики?",
];

export const DASHBOARD_RANGE_PRESET_OPTIONS: Array<{ value: DashboardRangePreset; label: string }> = [
  { value: "custom", label: "Свой период" },
  { value: "today", label: "Сегодня" },
  { value: "yesterday", label: "Вчера" },
  { value: "last7", label: "Последние 7 дней" },
  { value: "last14", label: "Последние 14 дней" },
  { value: "last30", label: "Последние 30 дней" },
  { value: "previousMonth", label: "Прошлый месяц" },
];

export function getLocalTodayIso(): string {
  const now = new Date();
  const local = new Date(now.getTime() - now.getTimezoneOffset() * 60_000);
  return local.toISOString().slice(0, 10);
}

export function shiftIsoDateByDays(dateString: string, dayOffset: number): string {
  const base = new Date(`${dateString}T00:00:00.000Z`);
  if (Number.isNaN(base.getTime())) return dateString;

  base.setUTCDate(base.getUTCDate() + dayOffset);
  return base.toISOString().slice(0, 10);
}

export function shiftDateByMonths(dateString: string, monthOffset: number): string {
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

export function getDashboardPresetRange(preset: Exclude<DashboardRangePreset, "custom">, anchorDate: string) {
  switch (preset) {
    case "today":
      return { start: anchorDate, end: anchorDate };
    case "yesterday": {
      const yesterday = shiftIsoDateByDays(anchorDate, -1);
      return { start: yesterday, end: yesterday };
    }
    case "last7":
      return { start: shiftIsoDateByDays(anchorDate, -6), end: anchorDate };
    case "last14":
      return { start: shiftIsoDateByDays(anchorDate, -13), end: anchorDate };
    case "last30":
      return { start: shiftIsoDateByDays(anchorDate, -29), end: anchorDate };
    case "previousMonth": {
      const anchor = new Date(`${anchorDate}T00:00:00.000Z`);
      const startOfCurrentMonth = new Date(Date.UTC(anchor.getUTCFullYear(), anchor.getUTCMonth(), 1));
      const endOfPreviousMonth = new Date(startOfCurrentMonth.getTime() - 86_400_000);
      const startOfPreviousMonth = new Date(Date.UTC(endOfPreviousMonth.getUTCFullYear(), endOfPreviousMonth.getUTCMonth(), 1));
      return {
        start: startOfPreviousMonth.toISOString().slice(0, 10),
        end: endOfPreviousMonth.toISOString().slice(0, 10),
      };
    }
  }
}

export function formatPeriodLabel(value: string): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) return value;
  return `${match[3]}/${match[2]}/${match[1]}`;
}

export function formatDashboardDate(value: string): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (match) {
    return `${match[3]}/${match[2]}/${match[1].slice(-2)}`;
  }

  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return value;

  return new Intl.DateTimeFormat("en-GB", {
    day: "2-digit",
    month: "2-digit",
    year: "2-digit",
  }).format(parsed);
}

export function formatSeconds(value: number): string {
  if (!Number.isFinite(value) || value <= 0) return "0s";

  const minutes = Math.floor(value / 60);
  const seconds = value % 60;
  if (minutes <= 0) return `${seconds}s`;
  if (seconds === 0) return `${minutes}m`;
  return `${minutes}m ${seconds}s`;
}

export function formatCountNoun(count: number, singular: string, paucal: string, plural: string): string {
  const abs = Math.abs(count) % 100;
  const lastDigit = abs % 10;

  if (abs >= 11 && abs <= 19) return plural;
  if (lastDigit === 1) return singular;
  if (lastDigit >= 2 && lastDigit <= 4) return paucal;
  return plural;
}

export function truncateLabel(value: string, maxLength: number): string {
  const normalized = String(value ?? "").trim();
  if (normalized.length <= maxLength) return normalized;

  return `${normalized.slice(0, Math.max(0, maxLength - 2)).trimEnd()}..`;
}

export function buildAxisTicks(maxValue: number, step: number): number[] {
  const upperBound = Math.max(step, Math.ceil(Math.max(0, maxValue) / step) * step);
  const ticks: number[] = [];

  for (let value = 0; value <= upperBound; value += step) {
    ticks.push(value);
  }

  return ticks;
}

export function sanitizeItems(items: ReceiptItem[]): ReceiptItem[] {
  return items
    .map((item) => ({
      name: String(item.name ?? "").trim(),
      price: Number(item.price ?? 0),
      category: String(item.category ?? "").trim() || "Другое",
    }))
    .filter((item) => item.name || item.price > 0);
}

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (e) => resolve(String(e.target?.result ?? ""));
    reader.onerror = () => reject(new Error("Не удалось прочитать файл"));
    reader.readAsDataURL(file);
  });
}

function loadImage(dataUrl: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new window.Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("Не удалось загрузить изображение"));
    img.src = dataUrl;
  });
}

export async function optimizeImageForUpload(file: File): Promise<string> {
  const original = await readFileAsDataUrl(file);
  const image = await loadImage(original);

  let width = image.naturalWidth || image.width;
  let height = image.naturalHeight || image.height;

  const maxSide = Math.max(width, height);
  if (maxSide > MAX_UPLOAD_DIMENSION) {
    const ratio = MAX_UPLOAD_DIMENSION / maxSide;
    width = Math.max(1, Math.round(width * ratio));
    height = Math.max(1, Math.round(height * ratio));
  }

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;

  const ctx = canvas.getContext("2d");
  if (!ctx) {
    throw new Error("Не удалось подготовить изображение");
  }

  ctx.drawImage(image, 0, 0, width, height);

  let quality = 0.9;
  let dataUrl = canvas.toDataURL("image/jpeg", quality);

  while (dataUrl.length > MAX_ANALYZE_PAYLOAD_CHARS && quality > 0.45) {
    quality -= 0.1;
    dataUrl = canvas.toDataURL("image/jpeg", quality);
  }

  if (dataUrl.length > MAX_ANALYZE_PAYLOAD_CHARS) {
    throw new Error("Фото слишком большое. Обрежьте изображение чека или сделайте фото ближе.");
  }

  return dataUrl;
}

function normalizeItemName(value: string): string {
  return value.trim().toLowerCase().replace(/\s+/g, " ");
}

function escapeExcelXml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

export function buildExpensesExcelXml(params: {
  startDate: string;
  endDate: string;
  selectedStore: string;
  expenses: Expense[];
  currencyCode: string;
}): string {
  const { startDate, endDate, selectedStore, expenses, currencyCode } = params;
  const storeLabel = selectedStore === "all" ? "Все магазины" : selectedStore;
  const generatedAt = new Date().toISOString();

  const headerRows = [
    ["Отчет", "Расходы"],
    ["Период", `${startDate} - ${endDate}`],
    ["Магазин", storeLabel],
    ["Сгенерировано", generatedAt],
    ["", ""],
    ["Дата", "Магазин", "Товар", "Категория", `Цена (${currencyCode})`, "Чек ID"],
  ];

  const dataRows = expenses.map((expense) => [
    expense.date,
    expense.store,
    expense.item,
    expense.category,
    expense.price.toFixed(2),
    String(expense.receiptId),
  ]);

  const allRows = [...headerRows, ...dataRows];

  const toCell = (value: string) =>
    `<Cell><Data ss:Type="String">${escapeExcelXml(String(value ?? ""))}</Data></Cell>`;

  const xmlRows = allRows
    .map((row) => `<Row>${row.map((cell) => toCell(String(cell))).join("")}</Row>`)
    .join("");

  return `<?xml version="1.0" encoding="UTF-8"?>
<Workbook xmlns="urn:schemas-microsoft-com:office:spreadsheet"
  xmlns:o="urn:schemas-microsoft-com:office:office"
  xmlns:x="urn:schemas-microsoft-com:office:excel"
  xmlns:ss="urn:schemas-microsoft-com:office:spreadsheet"
  xmlns:html="http://www.w3.org/TR/REC-html40">
  <Worksheet ss:Name="Расходы">
    <Table>${xmlRows}</Table>
  </Worksheet>
</Workbook>`;
}

export function downloadExpensesExcel(params: {
  startDate: string;
  endDate: string;
  selectedStore: string;
  expenses: Expense[];
  currencyCode: string;
}): void {
  const { startDate, endDate, selectedStore } = params;
  const xml = buildExpensesExcelXml(params);

  const blob = new Blob([`\uFEFF${xml}`], {
    type: "application/vnd.ms-excel;charset=utf-8;",
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  const storePart = selectedStore === "all" ? "all-stores" : selectedStore.replace(/[^\w\-]+/g, "_");
  link.href = url;
  link.download = `expenses_${startDate}_${endDate}_${storePart}.xls`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function buildComparisonSummary(
  current: EditableReceipt,
  analyzed: ReceiptData,
  currencyCode: string
): ComparisonSummary {
  const currentItems = sanitizeItems(current.items);
  const analyzedItems = sanitizeItems(analyzed.items ?? []);
  const formatAmount = (value: number) => formatCurrencyAmount(value, currencyCode);

  const changes: string[] = [];

  if (current.store_name.trim() !== (analyzed.store_name ?? "").trim()) {
    changes.push(`Магазин: "${current.store_name || "не указан"}" -> "${analyzed.store_name || "не указан"}"`);
  }

  if (current.purchase_date !== (analyzed.purchase_date ?? "")) {
    changes.push(`Дата: ${current.purchase_date || "не указана"} -> ${analyzed.purchase_date || "не указана"}`);
  }

  if (currentItems.length !== analyzedItems.length) {
    changes.push(`Количество позиций: ${currentItems.length} -> ${analyzedItems.length}`);
  }

  const currentNames = new Set(currentItems.map((item) => normalizeItemName(item.name)).filter(Boolean));
  const analyzedNames = new Set(analyzedItems.map((item) => normalizeItemName(item.name)).filter(Boolean));

  const missingInDashboard = [...analyzedNames].filter((name) => !currentNames.has(name));
  const extraInDashboard = [...currentNames].filter((name) => !analyzedNames.has(name));

  if (missingInDashboard.length > 0) {
    changes.push(`Не хватает в данных дашборда: ${missingInDashboard.slice(0, 3).join(", ")}${missingInDashboard.length > 3 ? "..." : ""}`);
  }

  if (extraInDashboard.length > 0) {
    changes.push(`Лишние в данных дашборда: ${extraInDashboard.slice(0, 3).join(", ")}${extraInDashboard.length > 3 ? "..." : ""}`);
  }

  const currentTotal = currentItems.reduce((sum, item) => sum + Number(item.price || 0), 0);
  const analyzedTotal = analyzedItems.reduce((sum, item) => sum + Number(item.price || 0), 0);
  if (Math.abs(currentTotal - analyzedTotal) >= 0.01) {
    changes.push(`Сумма: ${formatAmount(currentTotal)} -> ${formatAmount(analyzedTotal)}`);
  }

  return {
    changes,
    currentTotal,
    analyzedTotal,
  };
}

export function buildClippedBarPath(x: number, y: number, width: number, height: number): string {
  const bottom = y + height;
  const waveDepth = Math.max(6, Math.min(10, height * 0.16));
  const crestCount = 4;
  const step = width / crestCount;
  let path = `M ${x} ${bottom} L ${x} ${y + waveDepth}`;

  for (let index = 0; index < crestCount; index += 1) {
    const peakX = x + step * index + step / 2;
    const endX = x + step * (index + 1);
    const peakY = index % 2 === 0 ? y : y + waveDepth;
    const endY = index % 2 === 0 ? y + waveDepth : y;
    path += ` L ${peakX} ${peakY} L ${endX} ${endY}`;
  }

  path += ` L ${x + width} ${bottom} Z`;
  return path;
}

export function getReceiptSegmentColor(segment: DailyReceiptSegment, index: number): string {
  return CHART_COLORS[(segment.receiptId + index) % CHART_COLORS.length];
}
