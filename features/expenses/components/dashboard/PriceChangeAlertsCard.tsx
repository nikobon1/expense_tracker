"use client";

import type { PriceChangeAlert } from "@/features/expenses/types";
import styles from "./PriceChangeAlertsCard.module.css";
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
    <section className={styles.priceAlertsCard} aria-label="Уведомления об изменении цен">
      <div className={styles.priceAlertsHead}>
        <div>
          <span className={styles.priceAlertsKicker}>Изменения цен</span>
          <h3>Регулярные покупки</h3>
        </div>
        <span>{priceChangeAlerts.length}</span>
      </div>

      <div className={styles.priceAlertsList}>
        {priceChangeAlerts.map((alert) => {
          const isUp = alert.direction === "up";
          return (
            <article
              key={alert.key}
              className={`${styles.priceAlertItem} ${isUp ? styles.priceAlertItemUp : styles.priceAlertItemDown}`}
            >
              <div>
                <strong>{alert.itemName}</strong>
                <span>{alert.store} · {alert.category} · {alert.purchaseCount} покупки</span>
              </div>
              <div className={styles.priceAlertValues}>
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
