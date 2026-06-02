import { AYANAMSA_OPTIONS } from "./constants";
import type {
  AstroEvent,
  AyanamsaKey,
  NodeTypeKey,
} from "./types";

export function isNodeRelatedEvent(event: AstroEvent): boolean {
  if (event.planet === "北交点" || event.planet === "南交点") return true;
  return (
    event.planets?.some((p) => p === "北交点" || p === "南交点") ?? false
  );
}

export function nodeTypeLabel(nodeType: NodeTypeKey): string {
  return nodeType === "true" ? "True Node" : "Mean Node";
}

export function ayanamsaLabel(key: string): string {
  return AYANAMSA_OPTIONS.find((o) => o.value === key)?.label ?? key;
}

/** 交点对照：非交点事件取一份，交点事件合并 True + Mean */
export function mergeNodeCompareEvents(
  trueEvents: AstroEvent[],
  meanEvents: AstroEvent[]
): AstroEvent[] {
  const nonNode = trueEvents.filter((e) => !isNodeRelatedEvent(e));
  const nodeEvents = [...trueEvents, ...meanEvents]
    .filter(isNodeRelatedEvent)
    .map((e) => ({
      ...e,
      id: `${e.id}-${e.metadata?.nodeType ?? "unknown"}`,
    }));

  return [...nonNode, ...nodeEvents];
}

export interface CalendarFetchTask {
  ayanamsa: AyanamsaKey;
  nodeType: NodeTypeKey;
}

export function buildCalendarFetchTasks(options: {
  ayanamsa: AyanamsaKey;
  ayanamsaCompare: AyanamsaKey | "";
  nodeType: NodeTypeKey;
  nodeCompare: boolean;
}): CalendarFetchTask[] {
  const ayanamsas: AyanamsaKey[] = options.ayanamsaCompare
    ? [options.ayanamsa, options.ayanamsaCompare]
    : [options.ayanamsa];
  const nodeTypes: NodeTypeKey[] = options.nodeCompare
    ? ["true", "mean"]
    : [options.nodeType];

  return ayanamsas.flatMap((ayanamsa) =>
    nodeTypes.map((nodeType) => ({ ayanamsa, nodeType }))
  );
}

export function mergeCompareResults(
  batches: AstroEvent[][],
  tasks: CalendarFetchTask[],
  options: {
    ayanamsaCompare: AyanamsaKey | "";
    nodeCompare: boolean;
  }
): AstroEvent[] {
  if (!options.ayanamsaCompare && !options.nodeCompare) {
    return batches[0] ?? [];
  }

  const ayanamsas: AyanamsaKey[] = options.ayanamsaCompare
    ? ([...new Set(tasks.map((t) => t.ayanamsa))] as AyanamsaKey[])
    : [tasks[0]?.ayanamsa ?? "true_citra"];

  let merged: AstroEvent[] = [];

  for (const ayanamsa of ayanamsas) {
    const indices = tasks
      .map((task, index) => (task.ayanamsa === ayanamsa ? index : -1))
      .filter((index) => index >= 0);

    if (options.nodeCompare) {
      const trueIndex = indices.find((i) => tasks[i].nodeType === "true");
      const meanIndex = indices.find((i) => tasks[i].nodeType === "mean");
      if (trueIndex === undefined || meanIndex === undefined) continue;
      merged.push(
        ...mergeNodeCompareEvents(batches[trueIndex], batches[meanIndex])
      );
    } else {
      merged.push(...batches[indices[0]]);
    }
  }

  if (options.ayanamsaCompare) {
    merged = merged.map((e) => ({
      ...e,
      id: `${e.id}-${e.metadata?.ayanamsa ?? "unknown"}`,
    }));
  }

  return merged.sort((a, b) => a.datetime.localeCompare(b.datetime));
}
