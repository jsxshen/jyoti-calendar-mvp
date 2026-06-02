import {
  NAKSHATRAS,
  SIGN_NAMES_ZH,
  WEEKDAYS_ZH,
} from "./constants";

export function normalizeLongitude(lon: number): number {
  return ((lon % 360) + 360) % 360;
}

export function getSignIndex(lon: number): number {
  return Math.floor(normalizeLongitude(lon) / 30);
}

export function getSignName(lon: number): string {
  return SIGN_NAMES_ZH[getSignIndex(lon)];
}

export function getSignDegree(lon: number): number {
  return normalizeLongitude(lon) % 30;
}

export function formatDegree(lon: number): string {
  const degInSign = getSignDegree(lon);
  const degrees = Math.floor(degInSign);
  const minutes = Math.round((degInSign - degrees) * 60);
  return `${degrees}°${String(minutes).padStart(2, "0")}'`;
}

export function getNakshatraIndex(lon: number): number {
  return Math.floor(normalizeLongitude(lon) / (360 / 27)) % 27;
}

export function getNakshatraName(lon: number): string {
  const n = NAKSHATRAS[getNakshatraIndex(lon)];
  return `${n.en}（${n.zh}）`;
}

export function parseTimezoneOffset(tz: string): number {
  const match = tz.match(/^UTC([+-])(\d{1,2})$/i);
  if (!match) return 8;
  const sign = match[1] === "+" ? 1 : -1;
  return sign * parseInt(match[2], 10);
}

export function formatTimezoneLabel(offset: number): string {
  return offset >= 0 ? `UTC+${offset}` : `UTC${offset}`;
}

export function jdToLocalParts(
  jd: number,
  tzOffsetHours: number
): { year: number; month: number; day: number; hour: number; minute: number } {
  const ms = (jd - 2440587.5) * 86400000 + tzOffsetHours * 3600000;
  const d = new Date(ms);
  return {
    year: d.getUTCFullYear(),
    month: d.getUTCMonth() + 1,
    day: d.getUTCDate(),
    hour: d.getUTCHours(),
    minute: d.getUTCMinutes(),
  };
}

export function formatDateTime(
  jd: number,
  tzOffsetHours: number
): {
  datetime: string;
  weekday: string;
  year: number;
  month: number;
  day: number;
} {
  const p = jdToLocalParts(jd, tzOffsetHours);
  const ms = (jd - 2440587.5) * 86400000 + tzOffsetHours * 3600000;
  const weekday = WEEKDAYS_ZH[new Date(ms).getUTCDay()];
  const datetime = `${p.year}-${String(p.month).padStart(2, "0")}-${String(p.day).padStart(2, "0")} ${String(p.hour).padStart(2, "0")}:${String(p.minute).padStart(2, "0")}`;
  return {
    datetime,
    weekday,
    year: p.year,
    month: p.month,
    day: p.day,
  };
}

export function binarySearchCrossing(
  startJd: number,
  endJd: number,
  predicate: (jd: number) => boolean,
  maxIterations = 50
): number {
  let lo = startJd;
  let hi = endJd;
  for (let i = 0; i < maxIterations; i++) {
    const mid = (lo + hi) / 2;
    if (predicate(mid)) {
      hi = mid;
    } else {
      lo = mid;
    }
  }
  return (lo + hi) / 2;
}

export function angularDiff(a: number, b: number): number {
  let d = normalizeLongitude(a) - normalizeLongitude(b);
  if (d > 180) d -= 360;
  if (d < -180) d += 360;
  return d;
}

export function formatEventTitle(
  datetime: string,
  weekday: string,
  content: string
): string {
  return `${datetime.slice(0, 16)} ${weekday} ${content}`;
}

export function yearJulianRangeInTimezone(
  year: number,
  tzOffsetHours: number
): { startJd: number; endJd: number } {
  const startUtcMs =
    Date.UTC(year, 0, 1, 0, 0, 0, 0) - tzOffsetHours * 3600000;
  const endUtcMs =
    Date.UTC(year + 1, 0, 1, 0, 0, 0, 0) - tzOffsetHours * 3600000;
  return {
    startJd: startUtcMs / 86400000 + 2440587.5,
    endJd: endUtcMs / 86400000 + 2440587.5,
  };
}

export function slugify(parts: (string | number)[]): string {
  return parts.join("-");
}
