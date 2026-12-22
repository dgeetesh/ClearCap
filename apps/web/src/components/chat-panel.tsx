"use client";

import { useState } from "react";
import type { ChatTurn } from "@/lib/types";

const SUGGESTIONS = [
  "Why can this client borrow more from Lender C?",
  "What if they paid off the car loan?",
  "How much would the limit change if the credit card limit dropped to $5,000?",
  "Which input is holding this client back the most?",
];

type ChatPanelProps = {
  disabled: boolean;
  messages: ChatTurn[];
  sending: boolean;
  error: string | null;
  onSend: (message: string) => void;
};

export function ChatPanel({
  disabled,
  messages,
  sending,
  error,
  onSend,
}: ChatPanelProps) {
  const [draft, setDraft] = useState("");

  function submit(message: string) {
    const trimmed = message.trim();
    if (!trimmed || disabled || sending) {
      return;
    }

    onSend(trimmed);
    setDraft("");
  }

  return (
    <section className="rounded-[28px] border border-white/70 bg-white p-5 shadow-[0_20px_50px_rgba(12,35,64,0.06)]">
      <p className="text-xs font-semibold uppercase tracking-[0.18em] text-teal">
        Ask about this scenario
      </p>
      <h2 className="mt-1 text-xl font-semibold tracking-tight text-navy">
        Broker questions, calculator answers
      </h2>
      <p className="mt-2 text-sm leading-6 text-muted">
        The assistant calls the NestJS calculator for every number. It will not
        give personal financial advice.
      </p>

      <div className="mt-4 flex flex-wrap gap-2">
        {SUGGESTIONS.map((suggestion) => (
          <button
            key={suggestion}
            type="button"
            disabled={disabled || sending}
            onClick={() => submit(suggestion)}
            className="rounded-full border border-line bg-sand/70 px-3 py-1.5 text-left text-xs text-ink disabled:opacity-50"
          >
            {suggestion}
          </button>
        ))}
      </div>

      <div className="mt-4 max-h-72 space-y-3 overflow-y-auto rounded-2xl bg-sand/50 p-3">
        {messages.length === 0 ? (
          <p className="text-sm text-muted">
            Calculate a scenario first, then ask a what-if question.
          </p>
        ) : (
          messages.map((message, index) => (
            <div
              key={`${message.role}-${index}`}
              className={`rounded-2xl px-3 py-2 text-sm leading-6 ${
                message.role === "user"
                  ? "ml-8 bg-navy text-white"
                  : "mr-8 bg-white text-ink"
              }`}
            >
              {message.content}
            </div>
          ))
        )}
      </div>

      {error ? (
        <p role="alert" className="mt-3 text-sm text-danger">
          {error}
        </p>
      ) : null}

      <form
        className="mt-3 flex gap-2"
        onSubmit={(event) => {
          event.preventDefault();
          submit(draft);
        }}
      >
        <input
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          disabled={disabled || sending}
          placeholder="Ask about this scenario"
          className="h-11 flex-1 rounded-xl border border-line bg-white px-3 text-sm outline-none focus:border-teal focus:ring-4 focus:ring-teal/10 disabled:opacity-60"
        />
        <button
          type="submit"
          disabled={disabled || sending}
          className="h-11 rounded-xl bg-teal px-4 text-sm font-semibold text-white disabled:opacity-60"
        >
          {sending ? "Asking…" : "Ask"}
        </button>
      </form>
    </section>
  );
}
