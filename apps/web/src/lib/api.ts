import type { CalculationInput, CalculationResult } from "./types";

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

export async function calculateBorrowingPower(
  input: CalculationInput,
): Promise<CalculationResult> {
  let response: Response;

  try {
    response = await fetch(`${API_URL}/calculations`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(input),
    });
  } catch {
    throw new ApiError(
      "Could not reach the calculator service. Check that the NestJS API is running.",
    );
  }

  const payload = (await response.json().catch(() => null)) as
    | CalculationResult
    | { message?: string | string[] }
    | null;

  if (!response.ok) {
    const raw = payload && "message" in payload ? payload.message : undefined;
    const details = Array.isArray(raw) ? raw : raw ? [raw] : [];
    throw new ApiError(
      details[0] ?? "The calculator rejected this scenario.",
      details,
    );
  }

  return payload as CalculationResult;
}
