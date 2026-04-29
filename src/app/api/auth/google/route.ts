import { NextResponse } from "next/server";
import { getOAuthClient, SCOPES } from "@/lib/google";

export async function GET() {
  const client = getOAuthClient();
  const url = client.generateAuthUrl({
    access_type: "offline",  // we want a refresh token
    prompt: "consent",       // force consent so refresh token comes back
    scope: SCOPES,
  });
  return NextResponse.redirect(url);
}
