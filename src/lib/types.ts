export interface AstroEvent {
  id: string;
  category:
    | "sign_change"
    | "nakshatra_change"
    | "retrograde_start"
    | "retrograde_end"
    | "conjunction"
    | "solar_eclipse"
    | "lunar_eclipse"
    | "new_moon"
    | "full_moon";
  title: string;
  datetime: string;
  timezone: string;
  weekday: string;
  year: number;
  month: number;
  day: number;
  planet?: string;
  planets?: string[];
  sign?: string;
  degree?: number;
  degreeFormatted?: string;
  nakshatra?: string;
  metadata?: {
    ayanamsa: string;
    nodeType: "true" | "mean";
  };
}

export type AyanamsaKey =
  | "true_citra"
  | "lahiri"
  | "raman"
  | "krishnamurti";

export type NodeTypeKey = "true" | "mean";

export interface CalendarParams {
  year: number;
  ayanamsa: AyanamsaKey;
  timezone: string;
  nodeType: NodeTypeKey;
}

export type EventCategory = AstroEvent["category"] | "all";
