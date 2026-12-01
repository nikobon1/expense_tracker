"use client";

import { useState } from "react";
import { Bar, BarChart, LabelList, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import type { CategoryPoint } from "@/features/expenses/utils";
import styles from "./Dashboard.module.css";
import { buildClippedBarPath, formatDashboardDate, getReceiptSegmentColor } from "./dashboard-helpers";
import type { DailyChartPoint, FormatCurrencyFn } from "./types";

type DailyBarShapeProps = {
  x?: number;
  y?: number;
  width?: number;
  height?: number;
  payload?: DailyChartPoint;
};

type DailyTooltipContentProps = {
  active?: boolean;
  label?: string | number;
  payload?: ReadonlyArray<{ value?: number; payload?: DailyChartPoint }>;
};

type DailyBarLabelProps = {
  x?: number | string;
  y?: number | string;
  width?: number | string;
  payload?: DailyChartPoint;
};

interface DailyActivityPanelProps {
  activityChartData: DailyChartPoint[];
  activityChartYAxisDomain: [number, number];
  activityChartYAxisTicks: number[];
  strongestDayDateLabel: string;
  topCategory: CategoryPoint | null;
  formatCurrency: FormatCurrencyFn;
}

export default function DailyActivityPanel({
  activityChartData,
  activityChartYAxisDomain,
  activityChartYAxisTicks,
  strongestDayDateLabel,
  topCategory,
  formatCurrency,
}: DailyActivityPanelProps) {
  const [activeBarDate, setActiveBarDate] = useState<string | null>(null);

  const renderDailyTooltip = ({ active, label, payload }: DailyTooltipContentProps) => {
    if (!active || !payload?.length) return null;

    const point = payload[0]?.payload;
    if (!point) return null;

    const count = point.receiptCount ?? 0;
    const receiptLabel = count === 1 ? "чек" : count >= 2 && count <= 4 ? "чека" : "чеков";
    const visibleSegments = point.receiptSegments;

    return (
      <div
        style={{
          background: "var(--bg-surface)",
          border: "1px solid var(--border-strong)",
          borderRadius: 12,
          padding: "10px 12px",
          minWidth: 210,
          maxWidth: 270,
          boxShadow: "var(--shadow-floating)",
          fontVariantNumeric: "tabular-nums",
        }}
      >
        <div style={{ color: "var(--text-primary)", fontWeight: 600, marginBottom: 4 }}>
          {formatDashboardDate(String(label ?? point.date))}
        </div>
        <div style={{ color: "var(--text-primary)", fontWeight: 700, marginBottom: 2 }}>{formatCurrency(point.amount)}</div>
        <div style={{ color: "var(--text-secondary)", fontSize: 12, marginBottom: point.receiptSegments.length ? 8 : 0 }}>
          {count} {receiptLabel}
        </div>

        {visibleSegments.length > 0 && (
          <div style={{ display: "grid", gap: 6 }}>
            {visibleSegments.map((segment, index) => (
              <div
                key={`tooltip-segment-${point.date}-${segment.receiptId}`}
                style={{ display: "grid", gridTemplateColumns: "10px 1fr auto", gap: 8, alignItems: "center" }}
              >
                <span
                  style={{
                    width: 10,
                    height: 10,
                    borderRadius: 999,
                    background: getReceiptSegmentColor(segment, index),
                    boxShadow: "0 0 0 1px rgba(255,255,255,0.12) inset",
                  }}
                />
                <span style={{ color: "var(--text-secondary)", fontSize: 12, lineHeight: 1.2 }}>
                  {segment.store || "Без магазина"} #{segment.receiptId}
                </span>
                <span style={{ color: "var(--text-primary)", fontSize: 12, fontWeight: 600 }}>{formatCurrency(segment.amount)}</span>
              </div>
            ))}
          </div>
        )}
      </div>
    );
  };

  const renderDailyBar = ({ x, y, width, height, payload }: DailyBarShapeProps) => {
    if (
      typeof x !== "number" ||
      typeof y !== "number" ||
      typeof width !== "number" ||
      typeof height !== "number" ||
      !payload
    ) {
      return null;
    }

    const isActive = payload.date === activeBarDate;
    const segments = payload.receiptSegments ?? [];
    const canSplit = isActive && segments.length > 1 && payload.amount > 0;
    const inset = Math.max(1, Math.min(2, width / 8));
    const clipId = `daily-bar-clip-${payload.date.replace(/[^a-zA-Z0-9_-]/g, "")}-${Math.round(x)}-${Math.round(y)}-${Math.round(width)}`;
    const clippedBarPath = payload.isClipped ? buildClippedBarPath(x, y, width, height) : null;

    let bottom = y + height;
    let cumulative = 0;

    return (
      <g>
        {clippedBarPath ? (
          <defs>
            <clipPath id={clipId}>
              <path d={clippedBarPath} />
            </clipPath>
          </defs>
        ) : null}

        {clippedBarPath ? (
          <path d={clippedBarPath} fill={isActive ? "var(--accent-primary-hover)" : "var(--accent-primary)"} />
        ) : (
          <rect x={x} y={y} width={width} height={height} rx={4} ry={4} fill={isActive ? "var(--accent-primary-hover)" : "var(--accent-primary)"} />
        )}

        {canSplit &&
          segments.map((segment, index) => {
            const segmentHeight = Math.max(1, (segment.amount / payload.amount) * height);
            const segmentBottom = bottom;
            const segmentTop = Math.max(y, segmentBottom - segmentHeight);
            bottom = segmentTop;

            return (
              <rect
                key={`segment-fill-${payload.date}-${index}`}
                x={x + inset}
                y={segmentTop}
                width={Math.max(0, width - inset * 2)}
                height={Math.max(0, segmentBottom - segmentTop)}
                fill={getReceiptSegmentColor(segment, index)}
                fillOpacity={0.9}
                clipPath={clippedBarPath ? `url(#${clipId})` : undefined}
              />
            );
          })}

        {canSplit &&
          segments.slice(0, -1).map((segment, index) => {
            cumulative += segment.amount;
            const boundaryY = y + height - (cumulative / payload.amount) * height;

            return (
              <line
                key={`segment-line-${payload.date}-${index}`}
                x1={x + inset}
                x2={x + width - inset}
                y1={boundaryY}
                y2={boundaryY}
                stroke="rgba(255,255,255,0.55)"
                strokeWidth={1.25}
                clipPath={clippedBarPath ? `url(#${clipId})` : undefined}
              />
            );
          })}
      </g>
    );
  };

  const formatDailyBarLabel = (value: unknown) => {
    const numericValue = typeof value === "number" ? value : Number(value);
    if (!Number.isFinite(numericValue) || numericValue <= 0) return "";
    return formatCurrency(numericValue, Number.isInteger(numericValue) ? 0 : 2);
  };

  const renderDailyBarLabel = ({ x, y, width, payload }: DailyBarLabelProps) => {
    if (
      typeof x !== "number" ||
      typeof y !== "number" ||
      typeof width !== "number" ||
      !payload ||
      payload.amount <= 0
    ) {
      return null;
    }

    return (
      <text
        x={x + width / 2}
        y={y - (payload.isClipped ? 12 : 8)}
        textAnchor="middle"
        fill={payload.isClipped ? "var(--text-primary)" : "var(--text-secondary)"}
        fontSize={payload.isClipped ? 12 : 11}
        fontWeight={payload.isClipped ? 700 : 500}
      >
        {formatDailyBarLabel(payload.amount)}
      </text>
    );
  };

  return (
    <article className={styles.dashboardMobilePanel}>
      <div className={styles.dashboardMobilePanelHead}>
        <div>
          <span className={styles.dashboardMobilePanelKicker}>Активность</span>
          <h3>Динамика по дням</h3>
        </div>
      </div>

      {activityChartData.some((point) => point.amount > 0) ? (
        <>
          <ResponsiveContainer width="100%" height={210}>
            <BarChart
              data={activityChartData}
              margin={{ top: 28, right: 0, left: 0, bottom: 0 }}
              onMouseMove={(state) => {
                const nextLabel = state && typeof state.activeLabel === "string" ? state.activeLabel : null;
                setActiveBarDate(nextLabel);
              }}
              onMouseLeave={() => setActiveBarDate(null)}
            >
              <XAxis
                dataKey="date"
                tickFormatter={(value) => formatDashboardDate(String(value)).slice(0, 5)}
                tick={{ fill: "#94a3b8", fontSize: 10 }}
                axisLine={false}
                tickLine={false}
              />
              <YAxis
                width={44}
                domain={activityChartYAxisDomain}
                ticks={activityChartYAxisTicks}
                tickFormatter={(value) => formatCurrency(Number(value), 0)}
                tick={{ fill: "#94a3b8", fontSize: 10 }}
                axisLine={false}
                tickLine={false}
              />
              <Tooltip content={(props) => renderDailyTooltip(props as DailyTooltipContentProps)} />
              <Bar dataKey="chartAmount" fill="var(--accent-primary)" radius={[8, 8, 0, 0]} shape={renderDailyBar}>
                <LabelList
                  dataKey="chartAmount"
                  position="top"
                  content={(props) => renderDailyBarLabel(props as DailyBarLabelProps)}
                />
              </Bar>
            </BarChart>
          </ResponsiveContainer>

          <div className={styles.dashboardMobileActivityMeta}>
            <div>
              <span>Пиковый день</span>
              <strong>{strongestDayDateLabel}</strong>
            </div>
            <div>
              <span>Лидер</span>
              <strong>{topCategory?.name ?? "Без данных"}</strong>
            </div>
          </div>
        </>
      ) : (
        <div className={styles.dashboardMobileEmptyCard}>За выбранный период активность пока не появилась.</div>
      )}
    </article>
  );
}
