import type { AstroEvent } from "./types";
import { NAKSHATRAS } from "./constants";

const PLANET_ZH =
  /(?:太阳|月亮|水星|金星|火星|木星|土星|北交点|南交点)/;

/** 英文星宿名（含空格）+ 括号中文 → 仅中文宿名 */
function stripEnglishNakshatra(text: string): string {
  let result = text;
  for (const { en, zh } of [...NAKSHATRAS].sort(
    (a, b) => b.en.length - a.en.length
  )) {
    const escaped = en.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    result = result.replace(
      new RegExp(`${escaped}\\s*[（(]\\s*${zh}\\s*[）)]`, "g"),
      zh
    );
  }
  result = result.replace(/[A-Za-z][A-Za-z\s]*[（(]([^）)]+)[）)]/g, "$1");
  return result;
}

/** 行星与宿名之间去空格，如「月亮 翼宿」→「月亮翼宿」 */
function tightenPlanetNakshatra(text: string): string {
  return text.replace(
    new RegExp(`(${PLANET_ZH.source})\\s+(?=[\\u4e00-\\u9fff]+宿)`, "g"),
    "$1"
  );
}

export const EVENT_CATEGORY_LABEL: Record<AstroEvent["category"], string> = {
  sign_change: "换座",
  nakshatra_change: "星宿",
  retrograde_start: "逆行",
  retrograde_end: "顺行",
  conjunction: "合相",
  solar_eclipse: "日食",
  lunar_eclipse: "月食",
  new_moon: "新月",
  full_moon: "满月",
};

export const EVENT_CATEGORY_STYLE: Record<
  AstroEvent["category"],
  { bg: string; text: string }
> = {
  sign_change: { bg: "#fef3c7", text: "#92400e" },
  nakshatra_change: { bg: "#ede9fe", text: "#5b21b6" },
  retrograde_start: { bg: "#ffe4e6", text: "#9f1239" },
  retrograde_end: { bg: "#d1fae5", text: "#065f46" },
  conjunction: { bg: "#e0f2fe", text: "#075985" },
  solar_eclipse: { bg: "#ffedd5", text: "#7c2d12" },
  lunar_eclipse: { bg: "#e0e7ff", text: "#312e81" },
  new_moon: { bg: "#f1f5f9", text: "#334155" },
  full_moon: { bg: "#fef9c3", text: "#713f12" },
};

export function eventCategoryLabel(cat: AstroEvent["category"]): string {
  return EVENT_CATEGORY_LABEL[cat];
}

export function compactEventTitle(title: string): string {
  const match = title.match(/^\d{4}-\d{2}-\d{2} \d{2}:\d{2} 周.\s(.+)$/);
  return match ? match[1] : title;
}

export function compactEventLine(event: {
  datetime: string;
  title: string;
}): string {
  const time = event.datetime.slice(11, 16);
  return `${time} ${compactEventTitle(event.title)}`;
}

/** PDF 单元格：去掉「进入」，英文星宿改为仅中文，如「10:07 月亮翼宿」 */
export function compactEventLineForPdf(event: {
  datetime: string;
  title: string;
}): string {
  let text = compactEventLine(event).replace(/进入\s?/g, "");
  text = stripEnglishNakshatra(text);
  text = tightenPlanetNakshatra(text);
  return text.replace(/\s+/g, " ").trim();
}
