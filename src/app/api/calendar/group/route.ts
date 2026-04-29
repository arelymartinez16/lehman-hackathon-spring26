import { NextRequest, NextResponse } from "next/server";
import { google } from "googleapis";
import { getAuthorizedClient } from "@/lib/google";

/**
 * Creates a new shared calendar for a group project, adds team members
 * with writer access, and returns the calendar ID so the client can sync
 * group deadlines into it.
 */
export async function POST(req: NextRequest) {
  const auth = getAuthorizedClient();
  if (!auth) {
    return NextResponse.json({ error: "Not authorized" }, { status: 401 });
  }

  const { name, teamEmails } = (await req.json()) as {
    name: string;
    teamEmails: string[];
  };

  const calendar = google.calendar({ version: "v3", auth });

  try {
    // 1. Create the calendar
    const cal = await calendar.calendars.insert({
      requestBody: {
        summary: name,
        description: "Shared group project calendar — created by SyllabusSync",
        timeZone: "America/New_York",
      },
    });
    const calendarId = cal.data.id!;

    // 2. Share with each teammate
    const acls = [];
    for (const email of teamEmails) {
      try {
        const acl = await calendar.acl.insert({
          calendarId,
          requestBody: {
            role: "writer",
            scope: { type: "user", value: email },
          },
        });
        acls.push({ email, id: acl.data.id });
      } catch (err: any) {
        acls.push({ email, error: err.message });
      }
    }

    return NextResponse.json({ calendarId, name, acls });
  } catch (err: any) {
    console.error("Group calendar creation failed:", err);
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
