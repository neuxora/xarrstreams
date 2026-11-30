import { NextResponse } from "next/server";
import {
  buildCookieOptions,
  generatePkcePair,
  isGoogleAuthConfigured,
  OAUTH_STATE_COOKIE,
  OAUTH_VERIFIER_COOKIE,
  randomToken,
} from "@/lib/auth";

export async function GET(request: Request) {
  const url = new URL(request.url);
  if (!isGoogleAuthConfigured()) {
    return NextResponse.redirect(
      new URL("/profile?authError=not_configured", url.origin)
    );
  }

  const state = randomToken(20);
  const { verifier, challenge } = await generatePkcePair();
  const redirectUri = `${url.origin}/api/auth/callback/google`;

  const authUrl = new URL("https://accounts.google.com/o/oauth2/v2/auth");
  authUrl.searchParams.set("client_id", process.env.GOOGLE_CLIENT_ID!);
  authUrl.searchParams.set("redirect_uri", redirectUri);
  authUrl.searchParams.set("response_type", "code");
  authUrl.searchParams.set("scope", "openid email profile");
  authUrl.searchParams.set("state", state);
  authUrl.searchParams.set("code_challenge", challenge);
  authUrl.searchParams.set("code_challenge_method", "S256");
  authUrl.searchParams.set("prompt", "select_account");

  const response = NextResponse.redirect(authUrl);
  response.cookies.set(OAUTH_STATE_COOKIE, state, buildCookieOptions(600));
  response.cookies.set(
    OAUTH_VERIFIER_COOKIE,
    verifier,
    buildCookieOptions(600)
  );
  return response;
}
