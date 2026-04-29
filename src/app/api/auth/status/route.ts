import { NextResponse } from "next/server";
import { getTokensFromCookies } from "@/lib/google";

export async function GET() {
  const tokens = getTokensFromCookies();
  return NextResponse.json({ connected: !!tokens?.access_token });
}
