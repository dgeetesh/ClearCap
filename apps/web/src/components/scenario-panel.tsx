"use client";

import { useEffect, useState } from "react";
import { formatAud } from "@/lib/format";
import type { SavedScenario } from "@/lib/types";

type ScenarioPanelProps = {
  scenarios: SavedScenario[];
  loadError?: string | null;
  activeId: string | null;
  name: string;
  saving: boolean;
  deletingId: string | null;
  onNameChange: (value: string) => void;
  onSave: () => void;
  onSaveCopy: () => void;
  onOpen: (scenario: SavedScenario) => void;
  onNew: () => void;
  onDelete: (scenario: SavedScenario) => void;
};

function scenarioSummary(scenario: SavedScenario): string {
  const amounts = scenario.results?.lenders?.map(
    (lender) => lender.maximumBorrowing,
  );
  const highest = amounts?.length ? Math.max(...amounts, 0) : 0;
  const household =
    scenario.inputs.applicantType === "couple" ? "Couple" : "Single";
  const dependants = scenario.inputs.dependants;
  const dependantLabel = dependants === 1 ? "1 dep." : `${dependants} dep.`;

  return `Max ${formatAud(highest)} · ${household}, ${dependantLabel}`;
}

function PlusIcon() {
  return (
    <svg viewBox="0 0 20 20" className="h-4 w-4" aria-hidden="true">
      <path
        d="M10 4.5v11M4.5 10h11"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
    </svg>
  );
}

function TrashIcon() {
  return (
    <svg viewBox="0 0 20 20" className="h-4 w-4" aria-hidden="true">
      <path
        d="M7.5 4.5h5M4.5 6.5h11M8 6.5v8.2M12 6.5v8.2M6.2 6.5l.6 9.2a1 1 0 0 0 1 .9h4.4a1 1 0 0 0 1-.9l.6-9.2"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function FolderIcon() {
  return (
    <svg viewBox="0 0 20 20" className="h-4 w-4" aria-hidden="true">
      <path
        d="M3.5 6.2A1.7 1.7 0 0 1 5.2 4.5h2.4l1.3 1.6h6a1.7 1.7 0 0 1 1.7 1.7v6.5a1.7 1.7 0 0 1-1.7 1.7H5.2a1.7 1.7 0 0 1-1.7-1.7V6.2Z"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function ScenarioPanel({
  scenarios,
  loadError = null,
  activeId,
  name,
  saving,
  deletingId,
  onNameChange,
  onSave,
  onSaveCopy,
  onOpen,
  onNew,
  onDelete,
}: ScenarioPanelProps) {
  const [pendingDelete, setPendingDelete] = useState<SavedScenario | null>(null);
  const pendingDeleteScenario =
    pendingDelete &&
    scenarios.some((scenario) => scenario.id === pendingDelete.id)
      ? pendingDelete
      : null;
  const deleting =
    pendingDeleteScenario !== null && deletingId === pendingDeleteScenario.id;

  useEffect(() => {
    if (!pendingDeleteScenario) {
      return;
    }

    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape" && !deleting) {
        setPendingDelete(null);
      }
    }

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [pendingDeleteScenario, deleting]);

  return (
    <section className="min-w-0 rounded-[28px] border border-white/70 bg-paper/90 p-5 shadow-[0_20px_50px_rgba(12,35,64,0.08)]">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <span className="text-navy">
            <FolderIcon />
          </span>
          <h2 className="text-xl font-semibold tracking-tight text-navy">
            Saved Scenarios
          </h2>
        </div>
        <button
          type="button"
          onClick={onNew}
          className="inline-flex h-9 items-center gap-1.5 rounded-full border border-line bg-white px-3 text-sm font-medium text-navy transition hover:border-navy/30"
        >
          <PlusIcon />
          New
        </button>
      </div>

      <div className="mt-4 space-y-2">
        <input
          value={name}
          onChange={(event) => onNameChange(event.target.value)}
          placeholder="e.g. Smith Couple – Investment Loan"
          className="h-12 w-full rounded-2xl border border-line bg-white px-3 text-sm outline-none focus:border-teal focus:ring-4 focus:ring-teal/10"
        />
        <button
          type="button"
          onClick={onSave}
          disabled={saving}
          className="flex h-12 w-full items-center justify-center whitespace-nowrap rounded-2xl bg-teal px-4 text-sm font-semibold text-white shadow-[0_10px_24px_rgba(15,143,130,0.28)] transition hover:bg-[#0d7d72] disabled:cursor-wait disabled:opacity-70"
        >
          {saving
            ? "Saving…"
            : activeId
              ? "Update & Recalculate"
              : "Save scenario"}
        </button>
        {activeId ? (
          <button
            type="button"
            onClick={onSaveCopy}
            disabled={saving}
            className="flex h-12 w-full items-center justify-center whitespace-nowrap rounded-2xl border border-line bg-white px-4 text-sm font-semibold text-navy transition hover:border-navy/30 disabled:cursor-wait disabled:opacity-70"
          >
            Save Copy
          </button>
        ) : null}
      </div>

      <div className="mt-4 max-h-72 space-y-2 overflow-y-auto pr-1">
        {loadError ? (
          <p role="alert" className="text-sm text-danger">
            {loadError}
          </p>
        ) : null}
        {scenarios.length === 0 && !loadError ? (
          <p className="text-sm text-muted">No saved scenarios yet.</p>
        ) : (
          scenarios.map((scenario) => {
            const active = activeId === scenario.id;

            return (
              <div
                key={scenario.id}
                className={`flex items-center gap-2 rounded-2xl border px-3 py-2.5 transition ${
                  active
                    ? "border-navy bg-navy text-white"
                    : "border-line bg-white text-ink hover:border-navy/30"
                }`}
              >
                <button
                  type="button"
                  onClick={() => onOpen(scenario)}
                  className="flex min-w-0 flex-1 items-start gap-2.5 text-left"
                >
                  <span className={`mt-0.5 ${active ? "text-white/80" : "text-muted"}`}>
                    <FolderIcon />
                  </span>
                  <span className="min-w-0">
                    <span className="block truncate text-sm font-medium">
                      {scenario.name}
                    </span>
                    <span
                      className={`mt-0.5 block truncate text-xs ${
                        active ? "text-white/70" : "text-muted"
                      }`}
                    >
                      {scenarioSummary(scenario)}
                    </span>
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => setPendingDelete(scenario)}
                  disabled={deletingId === scenario.id}
                  aria-label={`Delete ${scenario.name}`}
                  className={`inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full transition disabled:cursor-wait disabled:opacity-60 ${
                    active
                      ? "text-white/80 hover:bg-white/10"
                      : "text-muted hover:bg-sand hover:text-danger"
                  }`}
                >
                  <TrashIcon />
                </button>
              </div>
            );
          })
        )}
      </div>

      {pendingDeleteScenario ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-navy/40 px-4"
          onClick={() => {
            if (!deleting) {
              setPendingDelete(null);
            }
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="delete-scenario-title"
            className="w-full max-w-sm rounded-3xl border border-white/70 bg-white p-5 shadow-[0_24px_60px_rgba(12,35,64,0.22)]"
            onClick={(event) => event.stopPropagation()}
          >
            <h3
              id="delete-scenario-title"
              className="text-lg font-semibold tracking-tight text-navy"
            >
              Delete scenario
            </h3>
            <p className="mt-2 text-sm leading-6 text-muted">
              Delete “{pendingDeleteScenario.name}”? This removes it from the saved list.
            </p>
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setPendingDelete(null)}
                disabled={deleting}
                className="h-10 rounded-full border border-line bg-white px-4 text-sm font-medium text-navy transition hover:border-navy/30 disabled:cursor-wait disabled:opacity-70"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => onDelete(pendingDeleteScenario)}
                disabled={deleting}
                className="h-10 rounded-full bg-danger px-4 text-sm font-semibold text-white transition hover:bg-[#9d1e15] disabled:cursor-wait disabled:opacity-70"
              >
                {deleting ? "Deleting…" : "Delete"}
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </section>
  );
}
