import { generateCalendarEvents } from "../src/lib/event-engine";

const t0 = Date.now();
const events = generateCalendarEvents({
  year: 2026,
  ayanamsa: "true_citra",
  timezone: "UTC+8",
  nodeType: "true",
});
const elapsed = Date.now() - t0;

const cats: Record<string, number> = {};
for (const e of events) cats[e.category] = (cats[e.category] ?? 0) + 1;

console.log(`Generated ${events.length} events in ${elapsed}ms`);
console.log("Categories:", cats);
console.log("\nSamples:");
for (const e of events.filter((x) => x.category === "sign_change").slice(0, 3)) {
  console.log(" ", e.title);
}
for (const e of events.filter((x) => x.category === "retrograde_start").slice(0, 2)) {
  console.log(" ", e.title);
}
