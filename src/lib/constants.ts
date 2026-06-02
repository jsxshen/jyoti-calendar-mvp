import type { AyanamsaKey } from "./types";

export const AYANAMSA_OPTIONS: { value: AyanamsaKey; label: string }[] = [
  { value: "true_citra", label: "True Citra" },
  { value: "lahiri", label: "Lahiri" },
  { value: "raman", label: "Raman" },
  { value: "krishnamurti", label: "Krishnamurti" },
];

export const PLANET_NAMES_ZH: Record<string, string> = {
  sun: "太阳",
  moon: "月亮",
  mercury: "水星",
  venus: "金星",
  mars: "火星",
  jupiter: "木星",
  saturn: "土星",
  north_node: "北交点",
  south_node: "南交点",
};

export const SIGN_NAMES_ZH = [
  "白羊座",
  "金牛座",
  "双子座",
  "巨蟹座",
  "狮子座",
  "处女座",
  "天秤座",
  "天蝎座",
  "射手座",
  "摩羯座",
  "水瓶座",
  "双鱼座",
] as const;

export const NAKSHATRAS: { en: string; zh: string }[] = [
  { en: "Ashwini", zh: "娄宿" },
  { en: "Bharani", zh: "胃宿" },
  { en: "Krittika", zh: "昴宿" },
  { en: "Rohini", zh: "毕宿" },
  { en: "Mrigashira", zh: "觜宿" },
  { en: "Ardra", zh: "参宿" },
  { en: "Punarvasu", zh: "井宿" },
  { en: "Pushya", zh: "鬼宿" },
  { en: "Ashlesha", zh: "柳宿" },
  { en: "Magha", zh: "星宿" },
  { en: "Purva Phalguni", zh: "张宿" },
  { en: "Uttara Phalguni", zh: "翼宿" },
  { en: "Hasta", zh: "轸宿" },
  { en: "Chitra", zh: "角宿" },
  { en: "Swati", zh: "亢宿" },
  { en: "Vishakha", zh: "氐宿" },
  { en: "Anuradha", zh: "房宿" },
  { en: "Jyeshtha", zh: "心宿" },
  { en: "Mula", zh: "尾宿" },
  { en: "Purva Ashadha", zh: "箕宿" },
  { en: "Uttara Ashadha", zh: "斗宿" },
  { en: "Shravana", zh: "女宿" },
  { en: "Dhanishta", zh: "虚宿" },
  { en: "Shatabhisha", zh: "危宿" },
  { en: "Purva Bhadrapada", zh: "室宿" },
  { en: "Uttara Bhadrapada", zh: "壁宿" },
  { en: "Revati", zh: "奎宿" },
];

export const WEEKDAYS_ZH = [
  "周日",
  "周一",
  "周二",
  "周三",
  "周四",
  "周五",
  "周六",
] as const;

export const CATEGORY_LABELS: Record<string, string> = {
  all: "全部",
  sign_change: "换座",
  nakshatra_change: "星宿切换",
  retrograde_start: "逆行",
  retrograde_end: "逆行",
  conjunction: "合相",
  solar_eclipse: "日食",
  lunar_eclipse: "月食",
  new_moon: "月相",
  full_moon: "月相",
};

export const RETROGRADE_PLANETS = [
  "mercury",
  "venus",
  "mars",
  "jupiter",
  "saturn",
] as const;

export const PLANET_FILTER_LIST = [
  { key: "all", label: "全部" },
  { key: "太阳", label: "太阳" },
  { key: "月亮", label: "月亮" },
  { key: "水星", label: "水星" },
  { key: "金星", label: "金星" },
  { key: "火星", label: "火星" },
  { key: "木星", label: "木星" },
  { key: "土星", label: "土星" },
  { key: "北交点", label: "北交点" },
  { key: "南交点", label: "南交点" },
] as const;

export type PlanetFilterKey = (typeof PLANET_FILTER_LIST)[number]["key"];
