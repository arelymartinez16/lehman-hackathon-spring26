import { google } from "googleapis";
import { cookies } from "next/headers";

export const SCOPES = [
  "https://www.googleapis.com/auth/calendar",
  "https://www.googleapis.com/auth/calendar.events",
];

export function getOAuthClient() {
  return new google.auth.OAuth2(
    process.env.GOOGLE_CLIENT_ID,
    process.env.GOOGLE_CLIENT_SECRET,
    process.env.GOOGLE_REDIRECT_URI
  );
}

/**
 * Read tokens from cookies. In production you'd use a real session store
 * (Redis, DB) — cookies are fine for local dev / a single-user prototype.
 */
export function getTokensFromCookies() {
  const c = cookies();
  const access = c.get("g_access")?.value;
  const refresh = c.get("g_refresh")?.value;
  const expiry = c.get("g_expiry")?.value;
  if (!access) return null;
  return {
    access_token: access,
    refresh_token: refresh,
    expiry_date: expiry ? parseInt(expiry, 10) : undefined,
  };
}

export function getAuthorizedClient() {
  const tokens = getTokensFromCookies();
  if (!tokens) return null;
  const client = getOAuthClient();
  client.setCredentials(tokens);
  return client;
}

export type Deadline = {
  id: string;
  title: string;
  type: "assignment" | "exam" | "project" | "presentation" | "reading";
  date: string | null;
  time: string | null;
  confidence: number;
  reasoning: string;
  estimatedHours: number;
  isGroup: boolean;
  needsConfirmation?: boolean;
};

/**
 * Build a Calendar event from a deadline. Adds smart reminders sized to the
 * estimated workload — bigger assignments get earlier heads-up reminders.
 */
export function deadlineToEvent(d: Deadline, courseName: string, timeZone = "America/New_York") {
  const date = d.date || new Date().toISOString().slice(0, 10);
  const time = d.time || "23:59";
  const startISO = `${date}T${time}:00`;
  // 30-min event by default
  const start = new Date(startISO);
  const end = new Date(start.getTime() + 30 * 60 * 1000);

  // Reminder strategy: start preparing earlier for bigger tasks
  const reminders: { method: string; minutes: number }[] = [
    { method: "popup", minutes: 60 },        // 1 hour before
    { method: "popup", minutes: 24 * 60 },   // 1 day before
  ];
  if (d.estimatedHours >= 4) {
    reminders.push({ method: "popup", minutes: 3 * 24 * 60 }); // 3 days
  }
  if (d.estimatedHours >= 8) {
    reminders.push({ method: "popup", minutes: 7 * 24 * 60 }); // 1 week
  }

  return {
    summary: `${courseName ? `[${courseName}] ` : ""}${d.title}`,
    description: `${d.reasoning}\n\nEstimated work: ~${d.estimatedHours}h\nType: ${d.type}${d.isGroup ? "\nGroup project" : ""}`,
    start: { dateTime: start.toISOString(), timeZone },
    end: { dateTime: end.toISOString(), timeZone },
    reminders: { useDefault: false, overrides: reminders },
  };
}
