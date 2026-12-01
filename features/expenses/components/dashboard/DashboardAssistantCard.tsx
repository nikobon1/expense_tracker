"use client";

import type { FormEvent } from "react";
import { DASHBOARD_ASSISTANT_SUGGESTIONS } from "./dashboard-helpers";
import styles from "./DashboardAssistantCard.module.css";
import type { DashboardAssistantMessage } from "./types";

interface DashboardAssistantCardProps {
  currentPeriodLabel: string;
  assistantQuestion: string;
  assistantMessages: DashboardAssistantMessage[];
  assistantError: string | null;
  isAssistantLoading: boolean;
  isReadOnly: boolean;
  hasExpenses: boolean;
  onQuestionChange: (value: string) => void;
  onSelectSuggestion: (suggestion: string) => void;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
}

export default function DashboardAssistantCard({
  currentPeriodLabel,
  assistantQuestion,
  assistantMessages,
  assistantError,
  isAssistantLoading,
  isReadOnly,
  hasExpenses,
  onQuestionChange,
  onSelectSuggestion,
  onSubmit,
}: DashboardAssistantCardProps) {
  const isDisabled = isAssistantLoading || isReadOnly || !hasExpenses;

  return (
    <section className={styles.dashboardAiCard}>
      <div className={styles.dashboardAiHead}>
        <div>
          <span className={styles.dashboardAiKicker}>AI помощник</span>
          <h3>Вопросы по динамике трат</h3>
        </div>
        <span className={styles.dashboardAiContext}>{currentPeriodLabel}</span>
      </div>

      <div className={styles.dashboardAiSuggestions} aria-label="Быстрые вопросы">
        {DASHBOARD_ASSISTANT_SUGGESTIONS.map((suggestion) => (
          <button
            key={`mobile-assistant-suggestion-${suggestion}`}
            type="button"
            onClick={() => onSelectSuggestion(suggestion)}
            disabled={isDisabled}
          >
            {suggestion}
          </button>
        ))}
      </div>

      <div className={styles.dashboardAiThread} aria-live="polite">
        {assistantMessages.length === 0 ? (
          <p className={styles.dashboardAiEmpty}>
            Спросите, где выросли расходы, какие категории лидируют или что изменилось относительно прошлого периода.
          </p>
        ) : (
          assistantMessages.map((message, index) => (
            <div
              key={`mobile-assistant-message-${index}`}
              className={`${styles.dashboardAiMessage} ${
                message.role === "user" ? styles.dashboardAiMessageUser : styles.dashboardAiMessageAssistant
              }`}
            >
              {message.content}
            </div>
          ))
        )}
        {isAssistantLoading ? (
          <div className={`${styles.dashboardAiMessage} ${styles.dashboardAiMessageAssistant}`}>
            Смотрю текущие данные...
          </div>
        ) : null}
      </div>

      {assistantError ? <div className={styles.dashboardAiError}>{assistantError}</div> : null}

      <form className={styles.dashboardAiForm} onSubmit={onSubmit}>
        <input
          type="text"
          value={assistantQuestion}
          onChange={(event) => onQuestionChange(event.target.value)}
          placeholder="Например: на что я трачу больше в этом месяце?"
          disabled={isDisabled}
        />
        <button type="submit" disabled={isDisabled || !assistantQuestion.trim()}>
          Спросить
        </button>
      </form>
    </section>
  );
}
