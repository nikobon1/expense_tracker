"use client";

import { type FormEvent, useCallback, useState } from "react";
import type {
  DashboardAssistantMessage,
  DashboardAssistantSnapshot,
} from "@/features/expenses/components/dashboard/types";

interface UseDashboardAssistantParams {
  snapshot: DashboardAssistantSnapshot;
  isReadOnly: boolean;
}

export function useDashboardAssistant({ snapshot, isReadOnly }: UseDashboardAssistantParams) {
  const [assistantQuestion, setAssistantQuestion] = useState("");
  const [assistantMessages, setAssistantMessages] = useState<DashboardAssistantMessage[]>([]);
  const [assistantError, setAssistantError] = useState<string | null>(null);
  const [isAssistantLoading, setIsAssistantLoading] = useState(false);

  const submitQuestion = useCallback(
    async (questionText: string) => {
      const question = questionText.trim();
      if (!question || isAssistantLoading) return;

      if (isReadOnly) {
        setAssistantError("В демо-режиме помощник по реальным тратам недоступен. Войдите в полную версию.");
        return;
      }

      const nextMessages: DashboardAssistantMessage[] = [
        ...assistantMessages,
        { role: "user", content: question },
      ];

      setAssistantMessages(nextMessages);
      setAssistantQuestion("");
      setAssistantError(null);
      setIsAssistantLoading(true);

      try {
        const response = await fetch("/api/dashboard-chat", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            question,
            snapshot,
            messages: assistantMessages.slice(-6),
          }),
        });

        const payload = (await response.json().catch(() => null)) as { answer?: unknown; error?: unknown } | null;

        if (!response.ok) {
          const message =
            typeof payload?.error === "string" && payload.error.trim()
              ? payload.error
              : "Не удалось получить ответ помощника.";
          throw new Error(message);
        }

        const answer =
          typeof payload?.answer === "string" && payload.answer.trim()
            ? payload.answer.trim()
            : "Не удалось сформировать ответ по текущим данным.";

        setAssistantMessages([...nextMessages, { role: "assistant", content: answer }]);
      } catch (error) {
        setAssistantError(error instanceof Error ? error.message : "Не удалось получить ответ помощника.");
        setAssistantMessages(assistantMessages);
      } finally {
        setIsAssistantLoading(false);
      }
    },
    [assistantMessages, isAssistantLoading, isReadOnly, snapshot]
  );

  const handleSubmit = useCallback(
    (event: FormEvent<HTMLFormElement>) => {
      event.preventDefault();
      void submitQuestion(assistantQuestion);
    },
    [assistantQuestion, submitQuestion]
  );

  return {
    assistantQuestion,
    setAssistantQuestion,
    assistantMessages,
    assistantError,
    isAssistantLoading,
    submitQuestion,
    handleSubmit,
  };
}
