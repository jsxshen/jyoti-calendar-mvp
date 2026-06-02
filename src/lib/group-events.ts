import { AYANAMSA_OPTIONS, PLANET_FILTER_LIST } from "./constants";
import { eventMatchesPlanet } from "./event-filters";
import type { PlanetFilterKey } from "./constants";
import type { AstroEvent } from "./types";

export interface PlanetMonthGroup {
  planet: string;
  months: {
    month: number;
    label: string;
    events: AstroEvent[];
  }[];
}

const EXPORT_PLANETS = PLANET_FILTER_LIST.filter((p) => p.key !== "all").map(
  (p) => p.key
);

export function groupEventsByPlanetAndMonth(
  events: AstroEvent[],
  year: number
): PlanetMonthGroup[] {
  const groups: PlanetMonthGroup[] = [];

  for (const planet of EXPORT_PLANETS) {
    const planetEvents = events
      .filter((e) => eventMatchesPlanet(e, planet as PlanetFilterKey))
      .sort((a, b) => a.datetime.localeCompare(b.datetime));

    if (planetEvents.length === 0) continue;

    const monthMap = new Map<number, AstroEvent[]>();
    for (const e of planetEvents) {
      const list = monthMap.get(e.month) ?? [];
      list.push(e);
      monthMap.set(e.month, list);
    }

    const months = Array.from(monthMap.entries())
      .sort(([a], [b]) => a - b)
      .map(([month, monthEvents]) => ({
        month,
        label: `${year}年${month}月`,
        events: monthEvents,
      }));

    groups.push({ planet, months });
  }

  return groups;
}

export function formatExportMeta(params: {
  year: number;
  ayanamsa: string;
  timezone: string;
  nodeType: string;
}): string {
  const ayanamsaLabel =
    AYANAMSA_OPTIONS.find((a) => a.value === params.ayanamsa)?.label ??
    params.ayanamsa;
  const nodeLabel = params.nodeType === "true" ? "True Node" : "Mean Node";
  return `${params.year} · ${ayanamsaLabel} · ${params.timezone} · ${nodeLabel}`;
}
