"use client";

import { useEffect, useState } from "react";
import { ChatPanel } from "@/components/chat-panel";
import { ClientForm } from "@/components/client-form";
import { ResultsPanel } from "@/components/results-panel";
import { ScenarioPanel } from "@/components/scenario-panel";
import { ServerStatus } from "@/components/server-status";
import {
  ApiError,
  askAboutScenario,
  calculateBorrowingPower,
  deleteScenario,
  listScenarios,
  saveScenario,
  updateScenario,
} from "@/lib/api";
import { formFromInputs, validateForm } from "@/lib/form";
import { SAMPLE_CASES } from "@/lib/sample-cases";
import type {
  CalculationResult,
  ChatTurn,
  FormState,
  SavedScenario,
} from "@/lib/types";

const DEFAULT_CASE = SAMPLE_CASES[0];

export function CalculatorApp() {
  const [values, setValues] = useState<FormState>(DEFAULT_CASE.values);
  const [errors, setErrors] = useState<Partial<Record<keyof FormState, string>>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [result, setResult] = useState<CalculationResult | null>(null);
  const [calculatedValues, setCalculatedValues] = useState<FormState | null>(
    null,
  );
  const [resultsStale, setResultsStale] = useState(false);
  const [scenarioLoadError, setScenarioLoadError] = useState<string | null>(
    null,
  );
  const [submitting, setSubmitting] = useState(false);
  const [activeCase, setActiveCase] = useState<string | null>(DEFAULT_CASE.id);
  const [scenarios, setScenarios] = useState<SavedScenario[]>([]);
  const [scenarioName, setScenarioName] = useState(DEFAULT_CASE.label);
  const [activeScenarioId, setActiveScenarioId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [chatMessages, setChatMessages] = useState<ChatTurn[]>([]);
  const [chatError, setChatError] = useState<string | null>(null);
  const [asking, setAsking] = useState(false);

  const summary = (() => {
    if (!result) {
      return resultsStale
        ? "Inputs changed. Calculate again to update the comparison."
        : "Enter a client scenario to compare Lender A, B, and C.";
    }

    const winners = result.lenders.filter((lender) =>
      result.bestLenderIds.includes(lender.lenderId),
    );

    if (winners.length === 0) {
      return noLoanMessage(result);
    }

    return `${winners.map((lender) => lender.lenderName).join(" and ")} ${
      winners.length > 1 ? "offer" : "offers"
    } the highest borrowing power.`;
  })();

  useEffect(() => {
    let active = true;

    async function start() {
      try {
        const saved = await listScenarios();
        if (active) {
          setScenarios(saved);
          setScenarioLoadError(null);
        }
      } catch (error) {
        if (active) {
          setScenarioLoadError(
            error instanceof ApiError
              ? error.details.join(" ") || error.message
              : "Could not load saved scenarios.",
          );
        }
      }

      if (!active) {
        return;
      }

      setValues(DEFAULT_CASE.values);
      setActiveCase(DEFAULT_CASE.id);
      setActiveScenarioId(null);
      setScenarioName(DEFAULT_CASE.label);
      setErrors({});
      setSubmitting(true);
      setFormError(null);

      try {
        const validation = validateForm(DEFAULT_CASE.values);
        if (!validation.input) {
          return;
        }

        const nextResult = await calculateBorrowingPower(validation.input);
        if (active) {
          setResult(nextResult);
          setCalculatedValues(DEFAULT_CASE.values);
          setResultsStale(false);
          setChatMessages([]);
          setChatError(null);
        }
      } catch (error) {
        if (!active) {
          return;
        }

        setResult(null);
        if (error instanceof ApiError) {
          setFormError(error.details.join(" ") || error.message);
        } else {
          setFormError("Something went wrong while calculating this scenario.");
        }
      } finally {
        if (active) {
          setSubmitting(false);
        }
      }
    }

    void start();
    return () => {
      active = false;
    };
  }, []);

  async function refreshScenarios() {
    try {
      setScenarios(await listScenarios());
      setScenarioLoadError(null);
    } catch (error) {
      setScenarioLoadError(
        error instanceof ApiError
          ? error.details.join(" ") || error.message
          : "Could not load saved scenarios.",
      );
    }
  }

  function updateField(field: keyof FormState, value: string) {
    const nextValues = { ...values, [field]: value };
    setValues(nextValues);
    setErrors((current) => ({ ...current, [field]: undefined }));
    setFormError(null);
    setActiveCase(null);

    if (!validateForm(nextValues).input) {
      setResult(null);
      setResultsStale(false);
      setChatMessages([]);
      setChatError(null);
      return;
    }

    if (calculatedValues && !sameForm(calculatedValues, nextValues)) {
      setResult(null);
      setResultsStale(true);
      setChatMessages([]);
      setChatError(null);
    }
  }

  async function runCalculation(nextValues = values) {
    const validation = validateForm(nextValues);
    setErrors(validation.errors);

    if (!validation.input) {
      setFormError("Please fix the highlighted fields before calculating.");
      setResult(null);
      return null;
    }

    setSubmitting(true);
    setFormError(null);

    try {
      const nextResult = await calculateBorrowingPower(validation.input);
      setResult(nextResult);
      setCalculatedValues(nextValues);
      setResultsStale(false);
      setChatMessages([]);
      setChatError(null);
      return validation.input;
    } catch (error) {
      setResult(null);
      if (error instanceof ApiError) {
        setFormError(error.details.join(" ") || error.message);
      } else {
        setFormError("Something went wrong while calculating this scenario.");
      }
      return null;
    } finally {
      setSubmitting(false);
    }
  }

  async function loadCase(caseId: string) {
    const sample = SAMPLE_CASES.find((item) => item.id === caseId);
    if (!sample) {
      return;
    }

    setValues(sample.values);
    setActiveCase(caseId);
    setActiveScenarioId(null);
    setScenarioName(sample.label);
    setErrors({});
    await runCalculation(sample.values);
  }

  async function handleSave() {
    const validation = validateForm(values);
    setErrors(validation.errors);

    if (!validation.input) {
      setFormError("Calculate a valid scenario before saving.");
      setResult(null);
      setChatMessages([]);
      setChatError(null);
      return;
    }

    if (!scenarioName.trim()) {
      setFormError("Give this scenario a name before saving.");
      return;
    }

    setSaving(true);
    setFormError(null);

    try {
      const saved = activeScenarioId
        ? await updateScenario(activeScenarioId, scenarioName.trim(), validation.input)
        : await saveScenario(scenarioName.trim(), validation.input);
      setActiveScenarioId(saved.id);
      setResult(saved.results);
      setCalculatedValues(values);
      setResultsStale(false);
      await refreshScenarios();
    } catch (error) {
      setFormError(
        error instanceof ApiError
          ? error.details.join(" ") || error.message
          : "Could not save this scenario.",
      );
    } finally {
      setSaving(false);
    }
  }

  async function handleSaveCopy() {
    const validation = validateForm(values);
    setErrors(validation.errors);

    if (!validation.input) {
      setFormError("Calculate a valid scenario before saving.");
      setResult(null);
      setChatMessages([]);
      setChatError(null);
      return;
    }

    if (!scenarioName.trim()) {
      setFormError("Give this scenario a name before saving.");
      return;
    }

    setSaving(true);
    setFormError(null);

    try {
      const copyName = scenarioName.trim().endsWith(" copy")
        ? scenarioName.trim()
        : `${scenarioName.trim()} copy`;
      const saved = await saveScenario(copyName, validation.input);
      setActiveScenarioId(saved.id);
      setScenarioName(saved.name);
      setResult(saved.results);
      setCalculatedValues(values);
      setResultsStale(false);
      await refreshScenarios();
    } catch (error) {
      setFormError(
        error instanceof ApiError
          ? error.details.join(" ") || error.message
          : "Could not save a copy of this scenario.",
      );
    } finally {
      setSaving(false);
    }
  }

  async function handleOpen(scenario: SavedScenario) {
    const nextValues = formFromInputs(scenario.inputs);
    setValues(nextValues);
    setScenarioName(scenario.name);
    setActiveScenarioId(scenario.id);
    setActiveCase(null);
    setErrors({});
    setResult(scenario.results);
    setCalculatedValues(nextValues);
    setResultsStale(false);
    setChatMessages([]);
    setChatError(null);
    await runCalculation(nextValues);
  }

  function handleNewScenario() {
    setActiveScenarioId(null);
    setScenarioName("");
    setFormError(null);
  }

  async function handleDelete(scenario: SavedScenario) {
    setDeletingId(scenario.id);
    setFormError(null);

    try {
      await deleteScenario(scenario.id);
      if (activeScenarioId === scenario.id) {
        setActiveScenarioId(null);
        setScenarioName("");
      }
      await refreshScenarios();
    } catch (error) {
      setFormError(
        error instanceof ApiError
          ? error.details.join(" ") || error.message
          : "Could not delete this scenario.",
      );
    } finally {
      setDeletingId(null);
    }
  }

  function handleClearChat() {
    setChatMessages([]);
    setChatError(null);
  }

  async function handleAsk(message: string) {
    const validation = validateForm(values);
    if (!validation.input || !result) {
      setChatError("Calculate a scenario before asking a question.");
      return;
    }

    setAsking(true);
    setChatError(null);
    setChatMessages((current) => [...current, { role: "user", content: message }]);

    try {
      const response = await askAboutScenario(
        message,
        validation.input,
        chatMessages,
      );
      setChatMessages((current) => [
        ...current,
        { role: "assistant", content: response.answer },
      ]);
    } catch (error) {
      setChatError(
        error instanceof ApiError
          ? error.details.join(" ") || error.message
          : "The AI assistant is unavailable right now. The calculator still works.",
      );
    } finally {
      setAsking(false);
    }
  }

  return (
    <div className="min-h-screen">
      <header className="border-b border-white/10 bg-navy text-white">
        <div className="mx-auto max-w-[1440px] px-4 py-5 sm:px-6">
          <div className="flex items-start justify-between gap-4">
            <div className="flex min-w-0 items-center gap-3">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-teal text-lg font-semibold">
                C
              </div>
              <div className="min-w-0">
                <p className="text-lg font-semibold tracking-tight">ClearCap</p>
                <p className="truncate text-sm text-white/65">
                  Borrowing power calculator
                </p>
              </div>
            </div>
            <ServerStatus />
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-[1440px] px-4 py-6 sm:px-6 sm:py-8">
        <section className="mb-6 flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-teal">
              Scenario workspace
            </p>
            <h1 className="mt-2 text-3xl font-semibold tracking-tight text-navy sm:text-4xl">
              How much can this client borrow?
            </h1>
            <p className="mt-2 max-w-2xl text-sm leading-6 text-muted">{summary}</p>
          </div>
          <div className="flex flex-wrap gap-2">
            {SAMPLE_CASES.map((sample) => (
              <button
                key={sample.id}
                type="button"
                onClick={() => void loadCase(sample.id)}
                className={`rounded-full border px-4 py-2 text-left text-sm transition ${
                  activeCase === sample.id
                    ? "border-navy bg-navy text-white"
                    : "border-line bg-white text-ink hover:border-navy/30"
                }`}
              >
                <span className="font-medium">{sample.label}</span>
                <span className="ml-2 text-xs opacity-70">{sample.hint}</span>
              </button>
            ))}
          </div>
        </section>

        {formError ? (
          <div
            role="alert"
            className="mb-5 rounded-2xl border border-danger/20 bg-danger-soft px-4 py-3 text-sm text-danger"
          >
            {formError}
          </div>
        ) : null}

        <div className="grid items-start gap-5 lg:grid-cols-[minmax(420px,500px)_minmax(0,1fr)]">
          <div className="min-w-0 space-y-5">
            <ClientForm
              values={values}
              errors={errors}
              submitting={submitting}
              onChange={updateField}
              onSubmit={() => void runCalculation()}
              onReset={() => void loadCase(DEFAULT_CASE.id)}
            />
            <ScenarioPanel
              scenarios={scenarios}
              loadError={scenarioLoadError}
              activeId={activeScenarioId}
              name={scenarioName}
              saving={saving}
              deletingId={deletingId}
              onNameChange={setScenarioName}
              onSave={() => void handleSave()}
              onSaveCopy={() => void handleSaveCopy()}
              onOpen={(scenario) => void handleOpen(scenario)}
              onNew={handleNewScenario}
              onDelete={(scenario) => void handleDelete(scenario)}
            />
          </div>
          <div className="min-w-0 space-y-5">
            <ResultsPanel
              result={result}
              scenarioName={scenarioName}
              blocked={!result && !validateForm(values).input}
              stale={resultsStale}
            />
            <ChatPanel
              disabled={!result}
              messages={chatMessages}
              sending={asking}
              error={chatError}
              onSend={(message) => void handleAsk(message)}
              onClear={handleClearChat}
            />
          </div>
        </div>
      </main>
    </div>
  );
}

function sameForm(left: FormState, right: FormState): boolean {
  return (Object.keys(left) as (keyof FormState)[]).every(
    (key) => left[key] === right[key],
  );
}

function noLoanMessage(result: CalculationResult): string {
  if (result.lenders.every((lender) => lender.monthlySurplus <= 0)) {
    return "No lender can offer a loan because monthly surplus is zero or negative.";
  }

  if (
    result.lenders.every(
      (lender) => lender.monthlySurplus > 0 && lender.dtiLimit < 1000,
    )
  ) {
    return "No lender can offer a loan because existing debts already use the debt-to-income cap.";
  }

  return "No lender can offer a loan on this scenario.";
}
