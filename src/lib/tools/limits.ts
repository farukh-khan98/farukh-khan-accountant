import { parseIsoDateUtc } from "./interest";

export interface NumberLimits {
  min?: number;
  max?: number;
  /** Only whole numbers make sense (years in a schedule, a financial year) */
  integer?: boolean;
}

/** The message to show under a number that is outside its limits, or undefined when it is fine. */
export function limitError(value: number, { min, max, integer }: NumberLimits): string | undefined {
  const tooLow = min !== undefined && value < min;
  const tooHigh = max !== undefined && value > max;
  if (!Number.isFinite(value) || tooLow || tooHigh) {
    if (min !== undefined && max !== undefined) return `Enter a number from ${min} to ${max}.`;
    if (min !== undefined) return `Enter ${min} or more.`;
    if (max !== undefined) return `Enter ${max} or less.`;
    return "Enter a number.";
  }
  if (integer && !Number.isInteger(value)) return "Enter a whole number.";
  return undefined;
}

export const withinLimits = (value: number, limits: NumberLimits) => limitError(value, limits) === undefined;

/** The message for an empty or impossible date, or undefined when it is fine. */
export const dateError = (value: string): string | undefined => (parseIsoDateUtc(value) ? undefined : "Enter a valid date.");

/** The message for a date outside the Indian financial year starting in `fyStartYear`, or undefined when it is inside. */
export function fyDateError(value: string, fyStartYear: number): string | undefined {
  if (dateError(value)) return dateError(value);
  if (value >= `${fyStartYear}-04-01` && value <= `${fyStartYear + 1}-03-31`) return undefined;
  return `Enter a date in FY ${fyStartYear}-${String((fyStartYear + 1) % 100).padStart(2, "0")} (1 April ${fyStartYear} to 31 March ${fyStartYear + 1}).`;
}
