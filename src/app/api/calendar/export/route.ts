import { NextRequest, NextResponse } from "next/server";
import { parseCalendarParams } from "@/lib/calendar-params";
import { generateCalendarEvents } from "@/lib/event-engine";
import { generateCalendarPdf } from "@/lib/pdf-export";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const parsed = parseCalendarParams(request.nextUrl.searchParams);
  if (!parsed.ok) {
    return NextResponse.json({ error: parsed.error }, { status: 400 });
  }

  const { params } = parsed;

  try {
    const events = generateCalendarEvents(params);
    const pdf = await generateCalendarPdf(events, params);
    const filename = `vedic-calendar-${params.year}.pdf`;

    return new NextResponse(new Uint8Array(pdf), {
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="${filename}"`,
        "Cache-Control": "no-store",
      },
    });
  } catch (err) {
    console.error("PDF export error:", err);
    const message =
      err instanceof Error ? err.message : "Failed to generate PDF";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
