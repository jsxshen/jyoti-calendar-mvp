import {
  CalculationFlag,
  calculatePosition,
  findNextLunarEclipse,
  findNextSolarEclipse,
  julianDay,
  LunarPoint,
  Planet,
  setSiderealMode,
  SiderealMode,
  type CelestialBody,
} from "@swisseph/node";
import type { AyanamsaKey, NodeTypeKey } from "./types";
import { normalizeLongitude } from "./utils";

const AYANAMSA_MODE: Record<AyanamsaKey, SiderealMode> = {
  true_citra: SiderealMode.TrueCitra,
  lahiri: SiderealMode.Lahiri,
  raman: SiderealMode.Raman,
  krishnamurti: SiderealMode.Krishnamurti,
};

export type BodyKey =
  | "sun"
  | "moon"
  | "mercury"
  | "venus"
  | "mars"
  | "jupiter"
  | "saturn"
  | "north_node"
  | "south_node";

export const ALL_BODIES: BodyKey[] = [
  "sun",
  "moon",
  "mercury",
  "venus",
  "mars",
  "jupiter",
  "saturn",
  "north_node",
  "south_node",
];

const BODY_MAP: Record<BodyKey, CelestialBody> = {
  sun: Planet.Sun,
  moon: Planet.Moon,
  mercury: Planet.Mercury,
  venus: Planet.Venus,
  mars: Planet.Mars,
  jupiter: Planet.Jupiter,
  saturn: Planet.Saturn,
  north_node: LunarPoint.TrueNode,
  south_node: LunarPoint.TrueNode,
};

const SIDEREAL_FLAGS =
  CalculationFlag.SwissEphemeris |
  CalculationFlag.Sidereal |
  CalculationFlag.Speed;

export function configureEphemeris(
  ayanamsa: AyanamsaKey,
  nodeType: NodeTypeKey
): void {
  setSiderealMode(AYANAMSA_MODE[ayanamsa]);
  BODY_MAP.north_node =
    nodeType === "true" ? LunarPoint.TrueNode : LunarPoint.MeanNode;
  BODY_MAP.south_node = BODY_MAP.north_node;
}

export function getLongitude(jd: number, body: BodyKey): number {
  const pos = calculatePosition(jd, BODY_MAP[body], SIDEREAL_FLAGS);
  if (body === "south_node") {
    return normalizeLongitude(pos.longitude + 180);
  }
  return normalizeLongitude(pos.longitude);
}

export function getSpeed(jd: number, body: BodyKey): number {
  const pos = calculatePosition(jd, BODY_MAP[body], SIDEREAL_FLAGS);
  return body === "south_node" ? pos.longitudeSpeed : pos.longitudeSpeed;
}

export function yearJulianRange(year: number): {
  startJd: number;
  endJd: number;
} {
  return {
    startJd: julianDay(year, 1, 1, 0),
    endJd: julianDay(year + 1, 1, 1, 0),
  };
}

export function findEclipsesInRange(
  startJd: number,
  endJd: number
): {
  solar: { jd: number }[];
  lunar: { jd: number }[];
} {
  const solar: { jd: number }[] = [];
  const lunar: { jd: number }[] = [];

  let searchJd = startJd;
  for (let i = 0; i < 5; i++) {
    try {
      const eclipse = findNextSolarEclipse(searchJd);
      if (eclipse.maximum >= endJd) break;
      if (eclipse.maximum >= startJd) {
        solar.push({ jd: eclipse.maximum });
      }
      searchJd = eclipse.maximum + 0.01;
    } catch {
      break;
    }
  }

  searchJd = startJd;
  for (let i = 0; i < 5; i++) {
    try {
      const eclipse = findNextLunarEclipse(searchJd);
      if (eclipse.maximum >= endJd) break;
      if (eclipse.maximum >= startJd) {
        lunar.push({ jd: eclipse.maximum });
      }
      searchJd = eclipse.maximum + 0.01;
    } catch {
      break;
    }
  }

  return { solar, lunar };
}

export function findMoonPhase(
  startJd: number,
  endJd: number,
  targetAngle: 0 | 180
): number | null {
  const step = 0.5;
  let prevJd = startJd;
  let prevVal = phaseDelta(prevJd, targetAngle);

  for (let jd = startJd + step; jd <= endJd; jd += step) {
    const val = phaseDelta(jd, targetAngle);
    if (prevVal <= 0 && val > 0) {
      return refineMoonPhase(prevJd, jd, targetAngle);
    }
    prevJd = jd;
    prevVal = val;
  }
  return null;
}

function phaseDelta(jd: number, target: number): number {
  const sun = getLongitude(jd, "sun");
  const moon = getLongitude(jd, "moon");
  let sep = normalizeLongitude(moon - sun);
  if (sep > 180) sep -= 360;
  if (target === 180 && sep < 0) sep += 360;
  return sep - target;
}

function refineMoonPhase(
  lo: number,
  hi: number,
  target: 0 | 180
): number {
  for (let i = 0; i < 40; i++) {
    const mid = (lo + hi) / 2;
    if (phaseDelta(mid, target) > 0) {
      hi = mid;
    } else {
      lo = mid;
    }
  }
  return (lo + hi) / 2;
}

export function findMoonPhasesInRange(
  startJd: number,
  endJd: number
): {
  newMoons: number[];
  fullMoons: number[];
} {
  const newMoons: number[] = [];
  const fullMoons: number[] = [];
  let searchJd = startJd - 15;

  while (searchJd < endJd) {
    const nm = findMoonPhase(searchJd, searchJd + 35, 0);
    if (nm === null || nm >= endJd) break;
    if (nm >= startJd) newMoons.push(nm);
    searchJd = nm + 20;
  }

  searchJd = startJd - 15;
  while (searchJd < endJd) {
    const fm = findMoonPhase(searchJd, searchJd + 35, 180);
    if (fm === null || fm >= endJd) break;
    if (fm >= startJd) fullMoons.push(fm);
    searchJd = fm + 20;
  }

  return { newMoons, fullMoons };
}
