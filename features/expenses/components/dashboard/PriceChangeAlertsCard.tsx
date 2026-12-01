"use client";

import type { PriceChangeAlert } from "@/features/expenses/types";
import type { FormatCurrencyFn } from "./types";

interface PriceChangeAlertsCardProps {
  priceChangeAlerts: PriceChangeAlert[];
  formatCurrency: FormatCurrencyFn;
}

export default function PriceChangeAlertsCard({
  priceChangeAlerts,
  formatCurrency,
}: PriceChangeAlertsCardProps) {
  if (priceChangeAlerts.length === 0) return null;

  return (
    <section className="price-alerts-card price-alerts-card-mobile" aria-label="Уведомления об изменении цен">
      <div className="price-alerts-head">
        <div>
          <span className="price-alerts-kicker">Изменения цен</span>
          <h3>Регулярные покупки</h3>
        </div>
        <span>{priceChangeAlerts.length}</span>
      </div>

      <div className="price-alerts-list">
        {priceChangeAlerts.map((alert) => {
          const isUp = alert.direction === "up";
          return (
            <article key={alert.key} className={`price-alert-item ${isUp ? "up" : "down"}`}>
              <div>
                <strong>{alert.itemName}</strong>
                <span>{alert.store} · {alert.category} · {alert.purchaseCount} покупки</span>
              </div>
              <div className="price-alert-values">
                <strong>
                  {isUp ? "↑" : "↓"} {formatCurrency(Math.abs(alert.absoluteChange))}
                </strong>
                <span>
                  {formatCurrency(alert.previousPrice)} → {formatCurrency(alert.currentPrice)}
                </span>
                <small>{alert.percentChange > 0 ? "+" : ""}{alert.percentChange.toFixed(1)}%</small>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
