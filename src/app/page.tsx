"use client";

import { useCallback, useEffect, useState } from "react";
import {
  CategoryFilter,
  ConfigPanel,
  countByPlanet,
  countEvents,
  EventTimeline,
  MonthCalendarView,
  PlanetFilter,
  ViewToggle,
  type SelectedDay,
} from "@/components/calendar-ui";
import type { PlanetFilterKey } from "@/lib/constants";
import {
  buildCalendarFetchTasks,
  mergeCompareResults,
} from "@/lib/compare-mode";
import type { AstroEvent, AyanamsaKey, EventCategory } from "@/lib/types";

export default function CalendarPage() {
  const [year, setYear] = useState(2026);
  const [ayanamsa, setAyanamsa] = useState<AyanamsaKey>("true_citra");
  const [ayanamsaCompare, setAyanamsaCompare] = useState<AyanamsaKey | "">("");
  const [timezone, setTimezone] = useState("UTC+8");
  const [nodeType, setNodeType] = useState<"true" | "mean">("true");
  const [nodeCompare, setNodeCompare] = useState(false);
  const [category, setCategory] = useState<EventCategory>("all");
  const [planets, setPlanets] = useState<PlanetFilterKey[]>([]);
  const [showCalendar, setShowCalendar] = useState(false);
  const [calendarMonth, setCalendarMonth] = useState(1);
  const [selectedDay, setSelectedDay] = useState<SelectedDay | null>(null);
  const [events, setEvents] = useState<AstroEvent[]>([]);
  const [loading, setLoading] = useState(true);
  const [exporting, setExporting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (ayanamsaCompare && ayanamsaCompare === ayanamsa) {
      setAyanamsaCompare("");
    }
  }, [ayanamsa, ayanamsaCompare]);

  const fetchEvents = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const tasks = buildCalendarFetchTasks({
        ayanamsa,
        ayanamsaCompare,
        nodeType,
        nodeCompare,
      });

      const responses = await Promise.all(
        tasks.map((task) =>
          fetch(
            `/api/calendar?${new URLSearchParams({
              year: String(year),
              ayanamsa: task.ayanamsa,
              timezone,
              nodeType: task.nodeType,
            })}`
          )
        )
      );

      const failed = responses.find((res) => !res.ok);
      if (failed) {
        const body = await failed.json();
        throw new Error(body.error ?? "请求失败");
      }

      const batches: AstroEvent[][] = await Promise.all(
        responses.map((res) => res.json())
      );

      setEvents(
        mergeCompareResults(batches, tasks, {
          ayanamsaCompare,
          nodeCompare,
        })
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "加载失败");
      setEvents([]);
    } finally {
      setLoading(false);
    }
  }, [year, ayanamsa, ayanamsaCompare, timezone, nodeType, nodeCompare]);

  useEffect(() => {
    fetchEvents();
  }, [fetchEvents]);

  useEffect(() => {
    setCalendarMonth(1);
    setSelectedDay(null);
  }, [year]);

  const handleExportPdf = useCallback(async () => {
    setExporting(true);
    setError(null);
    try {
      const params = new URLSearchParams({
        year: String(year),
        ayanamsa,
        timezone,
        nodeType,
      });
      const res = await fetch(`/api/calendar/export?${params}`);
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body.error ?? "PDF 导出失败");
      }
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `vedic-calendar-${year}.pdf`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      setError(err instanceof Error ? err.message : "PDF 导出失败");
    } finally {
      setExporting(false);
    }
  }, [year, ayanamsa, timezone, nodeType]);

  const counts = countEvents(events);
  const planetCounts = countByPlanet(events, category);

  return (
    <main className="mx-auto min-h-screen max-w-4xl px-4 py-8 md:px-6">
      <ConfigPanel
        year={year}
        ayanamsa={ayanamsa}
        ayanamsaCompare={ayanamsaCompare}
        timezone={timezone}
        nodeType={nodeType}
        nodeCompare={nodeCompare}
        onYearChange={setYear}
        onAyanamsaChange={(v) => setAyanamsa(v as AyanamsaKey)}
        onAyanamsaCompareChange={(v) =>
          setAyanamsaCompare(v as AyanamsaKey | "")
        }
        onTimezoneChange={setTimezone}
        onNodeTypeChange={(v) => setNodeType(v as "true" | "mean")}
        onNodeCompareChange={setNodeCompare}
        loading={loading}
        exporting={exporting}
        onExportPdf={handleExportPdf}
      />

      <div className="mt-6 space-y-4">
        <div className="flex flex-wrap items-center gap-4">
          <ViewToggle
            showCalendar={showCalendar}
            onChange={(v) => {
              setShowCalendar(v);
              if (!v) setSelectedDay(null);
            }}
          />
        </div>

        <CategoryFilter
          active={category}
          onChange={setCategory}
          counts={counts}
        />

        <PlanetFilter
          active={planets}
          onChange={setPlanets}
          counts={planetCounts}
        />

        {loading && (
          <div className="flex items-center justify-center py-20">
            <div className="h-8 w-8 animate-spin rounded-full border-2 border-accent border-t-transparent" />
            <span className="ml-3 text-sm text-muted">正在计算星象事件…</span>
          </div>
        )}

        {error && (
          <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            {error}
          </div>
        )}

        {!loading && !error && showCalendar && (
          <MonthCalendarView
            year={year}
            month={calendarMonth}
            onMonthChange={setCalendarMonth}
            events={events}
            category={category}
            planet={planets}
            nodeCompare={nodeCompare}
            ayanamsaCompare={ayanamsaCompare || undefined}
            selectedDay={selectedDay}
            onSelectDay={setSelectedDay}
          />
        )}

        {!loading && !error && !showCalendar && (
          <EventTimeline
            events={events}
            category={category}
            planet={planets}
            nodeCompare={nodeCompare}
            ayanamsaCompare={ayanamsaCompare || undefined}
          />
        )}
      </div>
    </main>
  );
}
