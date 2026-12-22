"use client";

import { useEffect, useRef, useState } from "react";

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:3001";
const HEALTH_URL = `${API_URL.replace(/\/$/, "")}/health`;
const CHECK_TIMEOUT_MS = 8000;
const WAKE_TIMEOUT_MS = 120000;
const POLL_MS = 3000;

type Status = "checking" | "live" | "offline" | "starting";

async function checkHealth(timeoutMs: number): Promise<boolean> {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), timeoutMs);

  try {
    const response = await fetch(HEALTH_URL, {
      method: "GET",
      signal: controller.signal,
      cache: "no-store",
    });
    if (!response.ok) {
      return false;
    }

    const payload = (await response.json().catch(() => null)) as
      | { status?: string }
      | null;
    return payload?.status === "ok";
  } catch {
    return false;
  } finally {
    window.clearTimeout(timer);
  }
}

export function ServerStatus() {
  const [status, setStatus] = useState<Status>("checking");
  const wakeUntil = useRef(0);

  useEffect(() => {
    let cancelled = false;

    async function refresh() {
      const live = await checkHealth(CHECK_TIMEOUT_MS);
      if (!cancelled) {
        setStatus(live ? "live" : "offline");
      }
    }

    void refresh();
    return () => {
      cancelled = true;
    };
  }, []);

  async function startServer() {
    if (status === "starting") {
      return;
    }

    setStatus("starting");
    wakeUntil.current = Date.now() + WAKE_TIMEOUT_MS;

    while (Date.now() < wakeUntil.current) {
      const live = await checkHealth(CHECK_TIMEOUT_MS);
      if (live) {
        setStatus("live");
        return;
      }
      await new Promise((resolve) => window.setTimeout(resolve, POLL_MS));
    }

    setStatus("offline");
  }

  const live = status === "live";
  const busy = status === "checking" || status === "starting";
  const label =
    status === "live"
      ? "Live"
      : status === "starting"
        ? "Starting"
        : status === "checking"
          ? "Checking"
          : "Offline";

  return (
    <div className="group relative ml-auto flex items-center gap-2">
      <span
        className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium ${
          live
            ? "border-emerald-300/40 bg-emerald-400/15 text-emerald-100"
            : "border-white/15 bg-white/10 text-white/80"
        }`}
      >
        <span
          className={`h-2 w-2 rounded-full ${
            live
              ? "bg-emerald-400"
              : busy
                ? "animate-pulse bg-amber-300"
                : "bg-rose-300"
          }`}
        />
        {label}
      </span>

      {!live ? (
        <button
          type="button"
          onClick={() => void startServer()}
          disabled={busy}
          className="rounded-full border border-white/20 bg-white/10 px-2.5 py-1 text-xs font-medium text-white transition hover:bg-white/15 disabled:cursor-wait disabled:opacity-70"
        >
          {status === "starting" ? "Starting…" : "Start server"}
        </button>
      ) : null}

      {!live ? (
        <div className="pointer-events-none absolute right-0 top-full z-20 mt-2 hidden w-60 rounded-xl border border-white/10 bg-navy-deep px-3 py-2 text-xs leading-5 text-white/80 shadow-lg group-hover:block group-focus-within:block">
          This API runs on free Render and can take up to 2 minutes to start the
          container. Click Start server to wake it, then wait until this shows
          Live.
        </div>
      ) : null}
    </div>
  );
}
