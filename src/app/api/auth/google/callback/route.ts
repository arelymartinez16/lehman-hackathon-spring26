import { NextRequest, NextResponse } from "next/server";
import { getOAuthClient } from "@/lib/google";

export async function GET(req: NextRequest) {
  const code = req.nextUrl.searchParams.get("code");
  if (!code) {
    return NextResponse.redirect(new URL("/?error=no_code", req.url));
  }

  try {
    const client = getOAuthClient();
    const { tokens } = await client.getToken(code);

    const res = NextResponse.redirect(new URL("/?connected=1", req.url));

    // Store tokens in httpOnly cookies. In production: encrypt or use a real session store.
    if (tokens.access_token) {
      res.cookies.set("g_access", tokens.access_token, {
        httpOnly: true,
        sameSite: "lax",
        maxAge: 60 * 60, // 1 hour
        path: "/",
      });
    }
    if (tokens.refresh_token) {
      res.cookies.set("g_refresh", tokens.refresh_token, {
        httpOnly: true,
        sameSite: "lax",
        maxAge: 60 * 60 * 24 * 30, // 30 days
        path: "/",
      });
    }
    if (tokens.expiry_date) {
      res.cookies.set("g_expiry", String(tokens.expiry_date), {
        httpOnly: true,
        sameSite: "lax",
        maxAge: 60 * 60 * 24 * 30,
        path: "/",
      });
    }
    return res;
  } catch (err) {
    console.error("OAuth callback error:", err);
    return NextResponse.redirect(new URL("/?error=oauth_failed", req.url));
  }
}
