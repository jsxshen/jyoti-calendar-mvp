import type { AstroEvent, EventCategory } from "./types";
import type { PlanetFilterKey } from "./constants";

export function filterByCategory(
  events: AstroEvent[],
  category: EventCategory
): AstroEvent[] {
  if (category === "all") return events;
  if (category === "retrograde_start") {
    return events.filter(
      (e) =>
        e.category === "retrograde_start" || e.category === "retrograde_end"
    );
  }
  if (category === "new_moon") {
    return events.filter(
      (e) => e.category === "new_moon" || e.category === "full_moon"
    );
  }
  return events.filter((e) => e.category === category);
}

export function eventMatchesPlanet(
  event: AstroEvent,
  planet: PlanetFilterKey
): boolean {
  if (planet === "all") return true;
  if (event.planet === planet) return true;
  if (event.planets?.includes(planet)) return true;
  if (planet === "太阳" && event.category === "solar_eclipse") return true;
  if (
    planet === "月亮" &&
    (event.category === "lunar_eclipse" ||
      event.category === "new_moon" ||
      event.category === "full_moon")
  ) {
    return true;
  }
  return false;
}

/** 空数组或未含具体星体时视为「全部」 */
export function eventMatchesPlanets(
  event: AstroEvent,
  planets: PlanetFilterKey[]
): boolean {
  const selected = planets.filter((p) => p !== "all");
  if (selected.length === 0) return true;
  return selected.some((p) => eventMatchesPlanet(event, p));
}

export function filterEvents(
  events: AstroEvent[],
  category: EventCategory,
  planets: PlanetFilterKey | PlanetFilterKey[]
): AstroEvent[] {
  const list = Array.isArray(planets) ? planets : [planets];
  return filterByCategory(events, category).filter((e) =>
    eventMatchesPlanets(e, list)
  );
}

export function dayKey(year: number, month: number, day: number): string {
  return `${year}-${month}-${day}`;
}

export function countEventsByDay(
  events: AstroEvent[]
): Map<string, number> {
  const map = new Map<string, number>();
  for (const e of events) {
    const key = dayKey(e.year, e.month, e.day);
    map.set(key, (map.get(key) ?? 0) + 1);
  }
  return map;
}

export function countByPlanet(
  events: AstroEvent[],
  category: EventCategory
): Record<string, number> {
  const filtered = filterByCategory(events, category);
  const counts: Record<string, number> = { all: filtered.length };
  for (const { key } of [
    { key: "太阳" },
    { key: "月亮" },
    { key: "水星" },
    { key: "金星" },
    { key: "火星" },
    { key: "木星" },
    { key: "土星" },
    { key: "北交点" },
    { key: "南交点" },
  ]) {
    counts[key] = filtered.filter((e) =>
      eventMatchesPlanet(e, key as PlanetFilterKey)
    ).length;
  }
  return counts;
}

export type MoonPhaseMarker = "new_moon" | "full_moon";

export function getMoonPhaseMarkers(
  events: AstroEvent[]
): Map<string, MoonPhaseMarker[]> {
  const map = new Map<string, MoonPhaseMarker[]>();
  for (const e of events) {
    if (e.category === "new_moon" || e.category === "full_moon") {
      const key = dayKey(e.year, e.month, e.day);
      const list = map.get(key) ?? [];
      if (!list.includes(e.category)) list.push(e.category);
      map.set(key, list);
    }
  }
  return map;
}

export function getMonthGrid(
  year: number,
  month: number
): (number | null)[][] {
  const firstDay = new Date(year, month - 1, 1);
  const daysInMonth = new Date(year, month, 0).getDate();
  // Monday-first: Mon=0 ... Sun=6
  const startPad = (firstDay.getDay() + 6) % 7;

  const cells: (number | null)[] = [
    ...Array(startPad).fill(null),
    ...Array.from({ length: daysInMonth }, (_, i) => i + 1),
  ];
  while (cells.length % 7 !== 0) cells.push(null);

  const rows: (number | null)[][] = [];
  for (let i = 0; i < cells.length; i += 7) {
    rows.push(cells.slice(i, i + 7));
  }
  return rows;
}
