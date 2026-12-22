import type {
  CalculationInput,
  CalculationResult,
  ChatResponse,
  ChatTurn,
  SavedScenario,
} from "./types";

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:3001";

export class ApiError extends Error {
  constructor(
    message: string,
    readonly details: string[] = [],
  ) {
    super(message);
    this.name = "ApiError";
  }
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  let response: Response;

  try {
    response = await fetch(`${API_URL}${path}`, {
      ...init,
      headers: {
        "Content-Type": "application/json",
        ...(init?.headers ?? {}),
      },
    });
  } catch {
    throw new ApiError(
      "Could not reach the calculator service. Check that the API is running.",
    );
  }

  const payload = (await response.json().catch(() => null)) as
    | T
    | { message?: string | string[] }
    | null;

  if (!response.ok) {
    const raw = payload && typeof payload === "object" && "message" in payload
      ? payload.message
      : undefined;
    const details = Array.isArray(raw) ? raw : raw ? [raw] : [];
    throw new ApiError(
      details[0] ?? "The request could not be completed.",
      details,
    );
  }

  return payload as T;
}

export function calculateBorrowingPower(input: CalculationInput) {
  return request<CalculationResult>("/calculations", {
    method: "POST",
    body: JSON.stringify(input),
  });
}

export function listScenarios() {
  return request<SavedScenario[]>("/scenarios");
}

export function saveScenario(name: string, inputs: CalculationInput) {
  return request<SavedScenario>("/scenarios", {
    method: "POST",
    body: JSON.stringify({ name, inputs }),
  });
}

export function updateScenario(
  id: string,
  name: string,
  inputs: CalculationInput,
) {
  return request<SavedScenario>(`/scenarios/${id}`, {
    method: "PATCH",
    body: JSON.stringify({ name, inputs }),
  });
}

export function deleteScenario(id: string) {
  return request<{ id: string }>(`/scenarios/${id}`, {
    method: "DELETE",
  });
}

export function askAboutScenario(
  message: string,
  scenario: CalculationInput,
  history: ChatTurn[],
) {
  return request<ChatResponse>("/chat", {
    method: "POST",
    body: JSON.stringify({ message, scenario, history }),
  });
}
