"use client";

import type { SavedScenario } from "@/lib/types";

type ScenarioPanelProps = {
  scenarios: SavedScenario[];
  activeId: string | null;
  name: string;
  saving: boolean;
  onNameChange: (value: string) => void;
  onSave: () => void;
  onOpen: (scenario: SavedScenario) => void;
};

export function ScenarioPanel({
  scenarios,
  activeId,
  name,
  saving,
  onNameChange,
  onSave,
  onOpen,
}: ScenarioPanelProps) {
  return (
    <section className="rounded-[28px] border border-white/70 bg-paper/90 p-5 shadow-[0_20px_50px_rgba(12,35,64,0.08)]">
      <p className="text-xs font-semibold uppercase tracking-[0.18em] text-teal">
        Saved scenarios
      </p>
      <h2 className="mt-1 text-xl font-semibold tracking-tight text-navy">
        Reopen a client later
      </h2>

      <div className="mt-4 flex flex-col gap-2 sm:flex-row sm:items-center">
        <input
          value={name}
          onChange={(event) => onNameChange(event.target.value)}
          placeholder="Scenario name"
          className="h-12 min-w-0 flex-1 rounded-2xl border border-line bg-white px-3 text-sm outline-none focus:border-teal focus:ring-4 focus:ring-teal/10"
        />
        <button
          type="button"
          onClick={onSave}
          disabled={saving}
          className="flex h-12 shrink-0 items-center justify-center whitespace-nowrap rounded-2xl bg-teal px-4 text-sm font-semibold text-white shadow-[0_10px_24px_rgba(15,143,130,0.28)] transition hover:bg-[#0d7d72] disabled:cursor-wait disabled:opacity-70"
        >
          {saving ? "Saving…" : activeId ? "Update scenario" : "Save scenario"}
        </button>
      </div>

      <div className="mt-4 max-h-56 space-y-2 overflow-y-auto pr-1">
        {scenarios.length === 0 ? (
          <p className="text-sm text-muted">No saved scenarios yet.</p>
        ) : (
          scenarios.map((scenario) => (
            <button
              key={scenario.id}
              type="button"
              onClick={() => onOpen(scenario)}
              className={`flex w-full items-center justify-between rounded-2xl border px-4 py-3 text-left text-sm transition ${
                activeId === scenario.id
                  ? "border-navy bg-navy text-white"
                  : "border-line bg-white text-ink hover:border-navy/30"
              }`}
            >
              <span className="font-medium">{scenario.name}</span>
              <span className="text-xs opacity-70">Open</span>
            </button>
          ))
        )}
      </div>
    </section>
  );
}
