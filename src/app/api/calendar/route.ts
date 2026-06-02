import { NextRequest, NextResponse } from "next/server";
import { parseCalendarParams } from "@/lib/calendar-params";
import { generateCalendarEvents } from "@/lib/event-engine";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const parsed = parseCalendarParams(request.nextUrl.searchParams);
  if (!parsed.ok) {
    return NextResponse.json({ error: parsed.error }, { status: 400 });
  }

  try {
    const events = generateCalendarEvents(parsed.params);
    return NextResponse.json(events);
  } catch (err) {
    console.error("Calendar calculation error:", err);
    return NextResponse.json(
      { error: "Failed to calculate calendar events" },
      { status: 500 }
    );
  }
}
