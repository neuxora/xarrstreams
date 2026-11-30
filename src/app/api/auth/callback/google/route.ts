import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { getDb } from "@/db";
import { users } from "@/db/schema";
import {
  buildCookieOptions,
  isGoogleAuthConfigured,
  OAUTH_STATE_COOKIE,
  OAUTH_VERIFIER_COOKIE,
  randomToken,
  sanitizeUsernameBase,
  SESSION_COOKIE_NAME,
  signSessionToken,
} from "@/lib/auth";

interface GoogleTokenResponse {
  access_token?: string;
  error?: string;
}

interface GoogleUserInfo {
  sub?: string;
  email?: string;
  name?: string;
  picture?: string;
}

async function pickAvailableUsername(
  db: NonNullable<ReturnType<typeof getDb>>,
  base: string
): Promise<string> {
  for (let attempt = 0; attempt < 6; attempt++) {
    const candidate =
      attempt === 0 ? base : `${base.slice(0, 16)}${randomToken(3).toLowerCase().slice(0, 4)}`;
    const existing = await db
      .select({ id: users.id })
      .from(users)
      .where(eq(users.username, candidate))
      .limit(1);
    if (existing.length === 0) return candidate;
  }
  return `viewer_${randomToken(4).toLowerCase().slice(0, 6)}`;
}

export async function GET(request: Request) {
  const url = new URL(request.url);
  if (!isGoogleAuthConfigured()) {
    return NextResponse.redirect(
      new URL("/profile?authError=not_configured", url.origin)
    );
  }

  const code = url.searchParams.get("code");
  const state = url.searchParams.get("state");
  const oauthError = url.searchParams.get("error");

  if (oauthError || !code || !state) {
    return NextResponse.redirect(
      new URL("/profile?authError=cancelled", url.origin)
    );
  }

  const store = await cookies();
  const savedState = store.get(OAUTH_STATE_COOKIE)?.value;
  const verifier = store.get(OAUTH_VERIFIER_COOKIE)?.value;

  if (!savedState || savedState !== state || !verifier) {
    return NextResponse.redirect(
      new URL("/profile?authError=invalid_state", url.origin)
    );
  }

  try {
    const tokenRes = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        client_id: process.env.GOOGLE_CLIENT_ID!,
        client_secret: process.env.GOOGLE_CLIENT_SECRET!,
        code,
        code_verifier: verifier,
        grant_type: "authorization_code",
        redirect_uri: `${url.origin}/api/auth/callback/google`,
      }),
    });

    const tokenJson = (await tokenRes.json()) as GoogleTokenResponse;
    if (!tokenRes.ok || !tokenJson.access_token) {
      return NextResponse.redirect(
        new URL("/profile?authError=token_exchange", url.origin)
      );
    }

    const userRes = await fetch(
      "https://openidconnect.googleapis.com/v1/userinfo",
      {
        headers: { Authorization: `Bearer ${tokenJson.access_token}` },
      }
    );
    const info = (await userRes.json()) as GoogleUserInfo;
    if (!userRes.ok || !info.sub || !info.email) {
      return NextResponse.redirect(
        new URL("/profile?authError=userinfo_failed", url.origin)
      );
    }

    const db = getDb();
    let userId = `google:${info.sub}`;

    if (db) {
      const existingByEmail = await db
        .select()
        .from(users)
        .where(eq(users.email, info.email))
        .limit(1);

      if (existingByEmail.length > 0) {
        const existing = existingByEmail[0];
        userId = existing.id;
        const nextBadges = Array.from(
          new Set([...(existing.unlockedBadges || []), "early-adopter"])
        );
        const username =
          existing.username ||
          (await pickAvailableUsername(
            db,
            sanitizeUsernameBase(info.name, info.email)
          ));

        await db
          .update(users)
          .set({
            name: existing.name || info.name || info.email.split("@")[0],
            image: info.picture || existing.image,
            username,
            unlockedBadges: nextBadges,
            updatedAt: new Date(),
          })
          .where(eq(users.id, userId));
      } else {
        const username = await pickAvailableUsername(
          db,
          sanitizeUsernameBase(info.name, info.email)
        );
        await db.insert(users).values({
          id: userId,
          email: info.email,
          name: info.name || info.email.split("@")[0],
          image: info.picture ?? null,
          username,
          unlockedBadges: ["early-adopter"],
          equippedBadge: "early-adopter",
          isPublic: true,
        });
      }
    }

    const sessionToken = await signSessionToken(userId, info.email);
    const response = NextResponse.redirect(
      new URL("/profile?welcome=1", url.origin)
    );
    response.cookies.set(SESSION_COOKIE_NAME, sessionToken, buildCookieOptions());
    response.cookies.delete(OAUTH_STATE_COOKIE);
    response.cookies.delete(OAUTH_VERIFIER_COOKIE);
    return response;
  } catch {
    return NextResponse.redirect(
      new URL("/profile?authError=oauth_failed", url.origin)
    );
  }
}
