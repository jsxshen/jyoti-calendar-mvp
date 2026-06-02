import type { AyanamsaKey, NodeTypeKey } from "./types";

const VALID_AYANAMSA = new Set([
  "true_citra",
  "lahiri",
  "raman",
  "krishnamurti",
]);

export interface CalendarQueryParams {
  year: number;
  ayanamsa: AyanamsaKey;
  timezone: string;
  nodeType: NodeTypeKey;
}

export function parseCalendarParams(
  searchParams: URLSearchParams
): { ok: true; params: CalendarQueryParams } | { ok: false; error: string } {
  const yearParam = searchParams.get("year");
  const year = yearParam ? parseInt(yearParam, 10) : new Date().getFullYear();

  if (Number.isNaN(year) || year < 1900 || year > 2100) {
    return { ok: false, error: "Invalid year. Must be between 1900 and 2100." };
  }

  const ayanamsa = (searchParams.get("ayanamsa") ?? "true_citra") as AyanamsaKey;
  if (!VALID_AYANAMSA.has(ayanamsa)) {
    return {
      ok: false,
      error: "Invalid ayanamsa. Use: true_citra, lahiri, raman, krishnamurti",
    };
  }

  const timezone = searchParams.get("timezone") ?? "UTC+8";
  const nodeType = (searchParams.get("nodeType") ?? "true") as NodeTypeKey;

  if (nodeType !== "true" && nodeType !== "mean") {
    return { ok: false, error: "Invalid nodeType. Use: true or mean" };
  }

  return {
    ok: true,
    params: { year, ayanamsa, timezone, nodeType },
  };
}
