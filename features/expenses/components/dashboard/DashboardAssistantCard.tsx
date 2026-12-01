"use client";

import type { FormEvent } from "react";
import { DASHBOARD_ASSISTANT_SUGGESTIONS } from "./dashboard-helpers";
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
    <section className="dashboard-ai-card dashboard-ai-card-mobile">
      <div className="dashboard-ai-head">
        <div>
          <span className="dashboard-ai-kicker">AI помощник</span>
          <h3>Вопросы по динамике трат</h3>
        </div>
        <span className="dashboard-ai-context">{currentPeriodLabel}</span>
      </div>

      <div className="dashboard-ai-suggestions" aria-label="Быстрые вопросы">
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

      <div className="dashboard-ai-thread" aria-live="polite">
        {assistantMessages.length === 0 ? (
          <p className="dashboard-ai-empty">
            Спросите, где выросли расходы, какие категории лидируют или что изменилось относительно прошлого периода.
          </p>
        ) : (
          assistantMessages.map((message, index) => (
            <div
              key={`mobile-assistant-message-${index}`}
              className={`dashboard-ai-message ${message.role}`}
            >
              {message.content}
            </div>
          ))
        )}
        {isAssistantLoading ? (
          <div className="dashboard-ai-message assistant">Смотрю текущие данные...</div>
        ) : null}
      </div>

      {assistantError ? <div className="dashboard-ai-error">{assistantError}</div> : null}

      <form className="dashboard-ai-form" onSubmit={onSubmit}>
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
