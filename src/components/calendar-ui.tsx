"use client";

import { useId } from "react";
import { AYANAMSA_OPTIONS, PLANET_FILTER_LIST } from "@/lib/constants";
import type { PlanetFilterKey } from "@/lib/constants";
import { eventCategoryLabel as getCategoryLabel } from "@/lib/event-labels";
import {
  countEventsByDay,
  dayKey,
  filterEvents,
  getMonthGrid,
  getMoonPhaseMarkers,
  type MoonPhaseMarker,
} from "@/lib/event-filters";
import {
  ayanamsaLabel,
  isNodeRelatedEvent,
  nodeTypeLabel,
} from "@/lib/compare-mode";
import type { AstroEvent, EventCategory } from "@/lib/types";

const YEARS = [2025, 2026, 2027, 2028, 2029, 2030];

const TIMEZONES = Array.from({ length: 27 }, (_, i) => {
  const offset = i - 12;
  return offset >= 0 ? `UTC+${offset}` : `UTC${offset}`;
});

const FILTERS: { value: EventCategory; label: string }[] = [
  { value: "all", label: "全部" },
  { value: "sign_change", label: "换座" },
  { value: "nakshatra_change", label: "星宿切换" },
  { value: "retrograde_start", label: "逆行" },
  { value: "conjunction", label: "合相" },
  { value: "solar_eclipse", label: "日食" },
  { value: "lunar_eclipse", label: "月食" },
  { value: "new_moon", label: "月相" },
];

const CATEGORY_COLORS: Record<string, string> = {
  sign_change: "bg-amber-100 text-amber-800",
  nakshatra_change: "bg-violet-100 text-violet-800",
  retrograde_start: "bg-rose-100 text-rose-800",
  retrograde_end: "bg-emerald-100 text-emerald-800",
  conjunction: "bg-sky-100 text-sky-800",
  solar_eclipse: "bg-orange-100 text-orange-900",
  lunar_eclipse: "bg-indigo-100 text-indigo-900",
  new_moon: "bg-slate-100 text-slate-700",
  full_moon: "bg-yellow-100 text-yellow-900",
};

const WEEKDAY_HEADERS = ["周一", "周二", "周三", "周四", "周五", "周六", "周日"];

function NewMoonIcon({ className }: { className?: string }) {
  const id = useId();
  return (
    <svg
      viewBox="0 0 20 20"
      className={className}
      aria-label="新月"
      role="img"
    >
      <defs>
        <radialGradient id={`new-moon-${id}`} cx="35%" cy="35%" r="65%">
          <stop offset="0%" stopColor="#1c1c1e" />
          <stop offset="55%" stopColor="#2c2c2e" />
          <stop offset="100%" stopColor="#48484a" />
        </radialGradient>
      </defs>
      <circle cx="10" cy="10" r="7.5" fill={`url(#new-moon-${id})`} />
      <circle
        cx="10"
        cy="10"
        r="7.5"
        fill="none"
        stroke="#636366"
        strokeWidth="0.6"
        opacity="0.55"
      />
      <ellipse
        cx="7.5"
        cy="7"
        rx="1.2"
        ry="0.9"
        fill="#3a3a3c"
        opacity="0.5"
      />
    </svg>
  );
}

function FullMoonIcon({ className }: { className?: string }) {
  const id = useId();
  return (
    <svg
      viewBox="0 0 20 20"
      className={className}
      aria-label="满月"
      role="img"
    >
      <defs>
        <radialGradient id={`full-moon-${id}`} cx="38%" cy="32%" r="68%">
          <stop offset="0%" stopColor="#fffef5" />
          <stop offset="45%" stopColor="#fde68a" />
          <stop offset="85%" stopColor="#f59e0b" />
          <stop offset="100%" stopColor="#d97706" />
        </radialGradient>
      </defs>
      <circle cx="10" cy="10" r="7.5" fill={`url(#full-moon-${id})`} />
      <ellipse
        cx="7.8"
        cy="8.2"
        rx="2.2"
        ry="1.8"
        fill="#d97706"
        opacity="0.18"
      />
      <ellipse
        cx="11.5"
        cy="11"
        rx="1.6"
        ry="1.3"
        fill="#b45309"
        opacity="0.14"
      />
      <ellipse
        cx="9"
        cy="13"
        rx="1"
        ry="0.8"
        fill="#92400e"
        opacity="0.12"
      />
    </svg>
  );
}

function MoonPhaseIcons({ phases }: { phases: MoonPhaseMarker[] }) {
  if (phases.length === 0) return null;

  return (
    <span className="pointer-events-none absolute right-1 top-1 flex flex-col items-end gap-0.5">
      {phases.includes("new_moon") && (
        <NewMoonIcon className="h-4 w-4 drop-shadow-sm" />
      )}
      {phases.includes("full_moon") && (
        <FullMoonIcon className="h-4 w-4 drop-shadow-sm" />
      )}
    </span>
  );
}

function MoonPhaseLegend() {
  return (
    <div className="mb-3 flex flex-wrap items-center gap-4 text-xs text-muted">
      <span className="flex items-center gap-1.5">
        <NewMoonIcon className="h-4 w-4" />
        新月
      </span>
      <span className="flex items-center gap-1.5">
        <FullMoonIcon className="h-4 w-4" />
        满月
      </span>
    </div>
  );
}

interface ConfigProps {
  year: number;
  ayanamsa: string;
  ayanamsaCompare: string;
  timezone: string;
  nodeType: string;
  nodeCompare: boolean;
  onYearChange: (y: number) => void;
  onAyanamsaChange: (a: string) => void;
  onAyanamsaCompareChange: (a: string) => void;
  onTimezoneChange: (tz: string) => void;
  onNodeTypeChange: (n: string) => void;
  onNodeCompareChange: (v: boolean) => void;
  loading: boolean;
  exporting?: boolean;
  onExportPdf?: () => void;
}

export function ConfigPanel({
  year,
  ayanamsa,
  ayanamsaCompare,
  timezone,
  nodeType,
  nodeCompare,
  onYearChange,
  onAyanamsaChange,
  onAyanamsaCompareChange,
  onTimezoneChange,
  onNodeTypeChange,
  onNodeCompareChange,
  loading,
  exporting,
  onExportPdf,
}: ConfigProps) {
  return (
    <div className="rounded-2xl border border-border bg-card p-6 shadow-sm">
      <h1 className="mb-1 text-2xl font-bold tracking-tight">
        Vedic Calendar
      </h1>
      <p className="mb-6 text-sm text-muted">印度占星通用星象日历</p>

      <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
        <label className="flex flex-col gap-1.5">
          <span className="text-xs font-medium text-muted">年份</span>
          <select
            value={year}
            onChange={(e) => onYearChange(Number(e.target.value))}
            disabled={loading}
            className="rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:border-accent"
          >
            {YEARS.map((y) => (
              <option key={y} value={y}>
                {y}
              </option>
            ))}
          </select>
        </label>

        <label className="flex flex-col gap-1.5">
          <span className="text-xs font-medium text-muted">岁差 Ayanamsa</span>
          <select
            value={ayanamsa}
            onChange={(e) => onAyanamsaChange(e.target.value)}
            disabled={loading}
            className="rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:border-accent"
          >
            {AYANAMSA_OPTIONS.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
        </label>

        <label className="flex flex-col gap-1.5">
          <span className="text-xs font-medium text-muted">岁差对照</span>
          <select
            value={ayanamsaCompare}
            onChange={(e) => onAyanamsaCompareChange(e.target.value)}
            disabled={loading}
            className="rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:border-accent"
          >
            <option value="">不对照</option>
            {AYANAMSA_OPTIONS.filter((o) => o.value !== ayanamsa).map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
        </label>

        <label className="flex flex-col gap-1.5">
          <span className="text-xs font-medium text-muted">时区</span>
          <select
            value={timezone}
            onChange={(e) => onTimezoneChange(e.target.value)}
            disabled={loading}
            className="rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:border-accent"
          >
            {TIMEZONES.map((tz) => (
              <option key={tz} value={tz}>
                {tz}
              </option>
            ))}
          </select>
        </label>

        <label className="flex flex-col gap-1.5 md:col-span-2">
          <span className="text-xs font-medium text-muted">交点算法</span>
          <select
            value={nodeType}
            onChange={(e) => onNodeTypeChange(e.target.value)}
            disabled={loading || nodeCompare}
            className="rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:border-accent disabled:cursor-not-allowed disabled:opacity-50"
          >
            <option value="true">True Node</option>
            <option value="mean">Mean Node</option>
          </select>
        </label>
      </div>

      <label className="mt-4 inline-flex cursor-pointer items-center gap-2 text-sm">
        <input
          type="checkbox"
          checked={nodeCompare}
          onChange={(e) => onNodeCompareChange(e.target.checked)}
          disabled={loading}
          className="h-4 w-4 rounded border-border accent-accent"
        />
        <span className="font-medium">交点对照</span>
        <span className="text-xs text-muted">
          同时显示 True Node 与 Mean Node 交点事件
        </span>
      </label>

      {onExportPdf && (
        <div className="mt-4 border-t border-border pt-4">
          <button
            type="button"
            onClick={onExportPdf}
            disabled={loading || exporting}
            className="inline-flex items-center gap-2 rounded-lg bg-accent px-4 py-2 text-sm font-medium text-white transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {exporting ? "正在导出月历…" : `导出 ${year} 年月历 PDF`}
          </button>
        </div>
      )}
    </div>
  );
}

interface ViewToggleProps {
  showCalendar: boolean;
  onChange: (v: boolean) => void;
}

export function ViewToggle({ showCalendar, onChange }: ViewToggleProps) {
  return (
    <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-border bg-card px-4 py-2 text-sm">
      <input
        type="checkbox"
        checked={showCalendar}
        onChange={(e) => onChange(e.target.checked)}
        className="h-4 w-4 rounded border-border accent-accent"
      />
      <span className="font-medium">月历视图</span>
    </label>
  );
}

interface FilterProps {
  active: EventCategory;
  onChange: (c: EventCategory) => void;
  counts: Record<string, number>;
}

export function CategoryFilter({ active, onChange, counts }: FilterProps) {
  return (
    <div className="flex flex-wrap gap-2">
      {FILTERS.map((f) => {
        const count =
          f.value === "all"
            ? (counts.all ?? 0)
            : f.value === "retrograde_start"
              ? (counts.retrograde_start ?? 0) + (counts.retrograde_end ?? 0)
              : f.value === "new_moon"
                ? (counts.new_moon ?? 0) + (counts.full_moon ?? 0)
                : (counts[f.value] ?? 0);

        return (
          <button
            key={f.value}
            onClick={() => onChange(f.value)}
            className={`rounded-full px-4 py-1.5 text-sm font-medium transition-colors ${
              active === f.value
                ? "bg-accent text-white"
                : "bg-accent-light text-foreground hover:bg-accent/20"
            }`}
          >
            {f.label}
            <span className="ml-1.5 text-xs opacity-70">{count}</span>
          </button>
        );
      })}
    </div>
  );
}

interface PlanetFilterProps {
  active: PlanetFilterKey[];
  onChange: (planets: PlanetFilterKey[]) => void;
  counts: Record<string, number>;
}

export function PlanetFilter({ active, onChange, counts }: PlanetFilterProps) {
  const isAll = active.length === 0;

  function toggle(planet: PlanetFilterKey) {
    if (planet === "all") {
      onChange([]);
      return;
    }
    if (active.includes(planet)) {
      onChange(active.filter((p) => p !== planet));
    } else {
      onChange([...active, planet]);
    }
  }

  return (
    <div className="space-y-2">
      <div className="flex items-baseline gap-2">
        <span className="text-xs font-medium text-muted">星体筛选</span>
        <span className="text-xs text-muted/80">可多选</span>
      </div>
      <div className="flex flex-wrap gap-2">
        {PLANET_FILTER_LIST.map((p) => {
          const selected = p.key === "all" ? isAll : active.includes(p.key);
          return (
            <button
              key={p.key}
              type="button"
              onClick={() => toggle(p.key)}
              className={`rounded-full px-3 py-1.5 text-sm font-medium transition-colors ${
                selected
                  ? "bg-foreground text-background"
                  : "border border-border bg-card hover:bg-accent-light"
              }`}
            >
              {p.label}
              <span className="ml-1 text-xs opacity-70">
                {counts[p.key] ?? 0}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

function groupByMonth(events: AstroEvent[]): Map<string, AstroEvent[]> {
  const groups = new Map<string, AstroEvent[]>();
  for (const e of events) {
    const key = `${e.year}年${e.month}月`;
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key)!.push(e);
  }
  return groups;
}

function EventListItems({
  events,
  nodeCompare,
  ayanamsaCompare,
}: {
  events: AstroEvent[];
  nodeCompare?: boolean;
  ayanamsaCompare?: string;
}) {
  if (events.length === 0) {
    return (
      <div className="rounded-2xl border border-border bg-card p-8 text-center text-sm text-muted">
        暂无事件
      </div>
    );
  }

  return (
    <ul className="space-y-2">
      {events.map((event) => {
        const showNodeTag =
          nodeCompare &&
          isNodeRelatedEvent(event) &&
          event.metadata?.nodeType;
        const showAyanamsaTag =
          ayanamsaCompare && event.metadata?.ayanamsa;
        return (
          <li
            key={event.id}
            className="flex items-start gap-3 rounded-xl border border-border bg-card px-4 py-3 shadow-sm"
          >
            <span
              className={`mt-0.5 shrink-0 rounded-md px-2 py-0.5 text-xs font-medium ${CATEGORY_COLORS[event.category] ?? "bg-gray-100"}`}
            >
              {getCategoryLabel(event.category)}
            </span>
            {showAyanamsaTag && (
              <span className="mt-0.5 shrink-0 rounded-md bg-amber-100 px-2 py-0.5 text-xs font-medium text-amber-900">
                {ayanamsaLabel(event.metadata!.ayanamsa)}
              </span>
            )}
            {showNodeTag && (
              <span className="mt-0.5 shrink-0 rounded-md bg-slate-200 px-2 py-0.5 text-xs font-medium text-slate-700">
                {nodeTypeLabel(event.metadata!.nodeType)}
              </span>
            )}
            <span className="text-sm leading-relaxed">{event.title}</span>
          </li>
        );
      })}
    </ul>
  );
}

interface TimelineProps {
  events: AstroEvent[];
  category: EventCategory;
  planet: PlanetFilterKey | PlanetFilterKey[];
  nodeCompare?: boolean;
  ayanamsaCompare?: string;
}

export function EventTimeline({
  events,
  category,
  planet,
  nodeCompare,
  ayanamsaCompare,
}: TimelineProps) {
  const filtered = filterEvents(events, category, planet);
  const grouped = groupByMonth(filtered);

  if (filtered.length === 0) {
    return (
      <div className="rounded-2xl border border-border bg-card p-12 text-center text-muted">
        暂无事件
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {Array.from(grouped.entries()).map(([month, monthEvents]) => (
        <section key={month}>
          <h2 className="mb-4 text-lg font-semibold">
            {month}
            <span className="ml-2 text-sm font-normal text-muted">
              共 {monthEvents.length} 条
            </span>
          </h2>
          <EventListItems
            events={monthEvents}
            nodeCompare={nodeCompare}
            ayanamsaCompare={ayanamsaCompare}
          />
        </section>
      ))}
    </div>
  );
}

export interface SelectedDay {
  year: number;
  month: number;
  day: number;
}

interface MonthCalendarProps {
  year: number;
  month: number;
  onMonthChange: (month: number) => void;
  events: AstroEvent[];
  category: EventCategory;
  planet: PlanetFilterKey | PlanetFilterKey[];
  nodeCompare?: boolean;
  ayanamsaCompare?: string;
  selectedDay: SelectedDay | null;
  onSelectDay: (day: SelectedDay | null) => void;
}

export function MonthCalendarView({
  year,
  month,
  onMonthChange,
  events,
  category,
  planet,
  nodeCompare,
  ayanamsaCompare,
  selectedDay,
  onSelectDay,
}: MonthCalendarProps) {
  const filtered = filterEvents(events, category, planet);
  const eventCounts = countEventsByDay(filtered);
  const moonPhases = getMoonPhaseMarkers(events);
  const grid = getMonthGrid(year, month);

  const dayEvents =
    selectedDay &&
    filtered.filter(
      (e) =>
        e.year === selectedDay.year &&
        e.month === selectedDay.month &&
        e.day === selectedDay.day
    );

  return (
    <div className="space-y-4">
      <div className="rounded-2xl border border-border bg-card p-4 shadow-sm md:p-6">
        <div className="mb-4 flex items-center justify-between">
          <button
            type="button"
            onClick={() => onMonthChange(Math.max(1, month - 1))}
            disabled={month <= 1}
            className="rounded-lg px-3 py-1.5 text-sm text-muted hover:bg-accent-light disabled:opacity-30"
          >
            ‹ 上月
          </button>
          <h2 className="text-lg font-semibold">
            {year}年{month}月
          </h2>
          <button
            type="button"
            onClick={() => onMonthChange(Math.min(12, month + 1))}
            disabled={month >= 12}
            className="rounded-lg px-3 py-1.5 text-sm text-muted hover:bg-accent-light disabled:opacity-30"
          >
            下月 ›
          </button>
        </div>

        <MoonPhaseLegend />

        <div className="grid grid-cols-7 gap-1">
          {WEEKDAY_HEADERS.map((w) => (
            <div
              key={w}
              className="py-2 text-center text-xs font-medium text-muted"
            >
              {w}
            </div>
          ))}
          {grid.flat().map((day, i) => {
            if (day === null) {
              return <div key={`empty-${i}`} className="aspect-square" />;
            }
            const key = dayKey(year, month, day);
            const count = eventCounts.get(key) ?? 0;
            const phases = moonPhases.get(key) ?? [];
            const isSelected =
              selectedDay?.year === year &&
              selectedDay?.month === month &&
              selectedDay?.day === day;

            return (
              <button
                key={key}
                type="button"
                onClick={() =>
                  onSelectDay(
                    isSelected ? null : { year, month, day }
                  )
                }
                className={`relative flex aspect-square flex-col items-center justify-center rounded-lg text-sm transition-colors ${
                  isSelected
                    ? "bg-accent text-white"
                    : count > 0 || phases.length > 0
                      ? "bg-accent-light hover:bg-accent/20"
                      : "hover:bg-accent-light/60"
                }`}
              >
                <MoonPhaseIcons phases={phases} />
                <span className="font-medium">{day}</span>
                {count > 0 && (
                  <span
                    className={`mt-0.5 text-[10px] ${isSelected ? "text-white/80" : "text-accent"}`}
                  >
                    {count}项
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {selectedDay && (
        <section>
          <h3 className="mb-3 text-base font-semibold">
            {selectedDay.year}年{selectedDay.month}月{selectedDay.day}日 事件
            {dayEvents && dayEvents.length > 0 && (
              <span className="ml-2 text-sm font-normal text-muted">
                共 {dayEvents.length} 条
              </span>
            )}
          </h3>
          <EventListItems
            events={dayEvents ?? []}
            nodeCompare={nodeCompare}
            ayanamsaCompare={ayanamsaCompare}
          />
        </section>
      )}
    </div>
  );
}

export function countEvents(events: AstroEvent[]): Record<string, number> {
  const counts: Record<string, number> = { all: events.length };
  for (const e of events) {
    counts[e.category] = (counts[e.category] ?? 0) + 1;
  }
  return counts;
}

export { countByPlanet } from "@/lib/event-filters";
