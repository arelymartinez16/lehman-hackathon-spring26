import { NextRequest, NextResponse } from "next/server";
import { google } from "googleapis";
import { getAuthorizedClient, deadlineToEvent, Deadline } from "@/lib/google";

export async function POST(req: NextRequest) {
  const auth = getAuthorizedClient();
  if (!auth) {
    return NextResponse.json({ error: "Not authorized — connect Google first" }, { status: 401 });
  }

  const { deadlines, courseName, calendarId } = (await req.json()) as {
    deadlines: Deadline[];
    courseName: string;
    calendarId?: string;
  };

  if (!deadlines?.length) {
    return NextResponse.json({ error: "No deadlines provided" }, { status: 400 });
  }

  const calendar = google.calendar({ version: "v3", auth });
  const targetCalendar = calendarId || "primary";
  const created: { id: string; htmlLink: string; title: string }[] = [];
  const errors: { title: string; error: string }[] = [];

  for (const d of deadlines) {
    if (!d.date) continue; // skip TBD items
    try {
      const event = deadlineToEvent(d, courseName);
      const result = await calendar.events.insert({
        calendarId: targetCalendar,
        requestBody: event,
      });
      created.push({
        id: result.data.id!,
        htmlLink: result.data.htmlLink!,
        title: d.title,
      });
    } catch (err: any) {
      console.error(`Failed to create event for ${d.title}:`, err.message);
      errors.push({ title: d.title, error: err.message });
    }
  }

  return NextResponse.json({ created, errors, total: deadlines.length });
}
