"use client";

import { useEffect, useRef, useState } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import type { ChatTurn } from "@/lib/types";

const SUGGESTIONS = [
  "Why can this client borrow more from Lender C?",
  "What if they paid off the car loan?",
  "How much would the limit change if the credit card limit dropped to $5,000?",
  "Which input is holding this client back the most?",
];

function AiIcon() {
  return (
    <span
      aria-hidden="true"
      className="mt-0.5 inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-teal text-white shadow-[0_8px_18px_rgba(15,143,130,0.28)]"
    >
      <svg viewBox="0 0 24 24" className="h-5 w-5">
        <path
          d="M12 3.2 13.3 8l4.8 1.3L13.3 10.6 12 15.4 10.7 10.6 5.9 9.3 10.7 8 12 3.2Z"
          fill="currentColor"
        />
        <path
          d="M18.2 13.4 18.9 16l2.6.7-2.6.7-.7 2.6-.7-2.6-2.6-.7 2.6-.7.7-2.6Z"
          fill="currentColor"
        />
        <path
          d="M6.4 14.6 6.9 16.5l1.9.5-1.9.5-.5 1.9-.5-1.9-1.9-.5 1.9-.5.5-1.9Z"
          fill="currentColor"
        />
      </svg>
    </span>
  );
}

type ChatPanelProps = {
  disabled: boolean;
  messages: ChatTurn[];
  sending: boolean;
  error: string | null;
  onSend: (message: string) => void;
  onClear: () => void;
};

export function ChatPanel({
  disabled,
  messages,
  sending,
  error,
  onSend,
  onClear,
}: ChatPanelProps) {
  const [draft, setDraft] = useState("");
  const listRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const list = listRef.current;
    if (!list) {
      return;
    }

    list.scrollTo({ top: list.scrollHeight, behavior: "smooth" });
  }, [messages, sending, error]);

  function submit(message: string) {
    const trimmed = message.trim();
    if (!trimmed || disabled || sending) {
      return;
    }

    onSend(trimmed);
    setDraft("");
  }

  function clearChat() {
    setDraft("");
    onClear();
  }

  return (
    <section className="min-w-0 rounded-[28px] border border-white/70 bg-white p-5 shadow-[0_20px_50px_rgba(12,35,64,0.06)]">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-start gap-3">
          <AiIcon />
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-teal">
              Ask about this scenario
            </p>
            <h2 className="mt-1 text-xl font-semibold tracking-tight text-navy">
              Broker questions, calculator answers
            </h2>
          </div>
        </div>
        {messages.length > 0 ? (
          <button
            type="button"
            onClick={clearChat}
            disabled={sending}
            className="inline-flex h-9 shrink-0 items-center rounded-full border border-line bg-white px-3 text-sm font-medium text-navy transition hover:border-navy/30 disabled:opacity-50"
          >
            Clear chat
          </button>
        ) : null}
      </div>
      <p className="mt-2 text-sm leading-6 text-muted">
        The assistant calls the smart calculator for every number. It will not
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

      <div
        ref={listRef}
        className="mt-4 max-h-[36rem] space-y-3 overflow-y-auto rounded-2xl bg-sand/50 p-3"
      >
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
                  : "bg-white text-ink"
              }`}
            >
              {message.role === "assistant" ? (
                <div className="chat-markdown">
                  <ReactMarkdown remarkPlugins={[remarkGfm]}>
                    {message.content}
                  </ReactMarkdown>
                </div>
              ) : (
                message.content
              )}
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
          className="h-11 min-w-0 flex-1 rounded-xl border border-line bg-white px-3 text-sm outline-none focus:border-teal focus:ring-4 focus:ring-teal/10 disabled:opacity-60"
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
