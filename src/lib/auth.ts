import { cookies } from "next/headers";
import { eq } from "drizzle-orm";
import { getDb } from "@/db";
import { users } from "@/db/schema";

export const SESSION_COOKIE_NAME = "xarrstreams_session";
export const OAUTH_STATE_COOKIE = "xarrstreams_oauth_state";
export const OAUTH_VERIFIER_COOKIE = "xarrstreams_oauth_verifier";

export interface SessionPayload {
  userId: string;
  email: string;
  exp: number;
}

const SESSION_MAX_AGE_SEC = 60 * 60 * 24 * 30;

function getAuthSecret(): string {
  return (
    process.env.AUTH_SECRET ||
    process.env.GOOGLE_CLIENT_SECRET ||
    "xarrstreams-local-dev-secret-change-me"
  );
}

export function isGoogleAuthConfigured(): boolean {
  return Boolean(
    process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET
  );
}

function toBase64Url(bytes: Uint8Array): string {
  let binary = "";
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function fromBase64Url(input: string): Uint8Array {
  const padded = input.replace(/-/g, "+").replace(/_/g, "/");
  const mod = padded.length % 4;
  const base64 = mod ? padded + "=".repeat(4 - mod) : padded;
  const binary = atob(base64);
  const out = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    out[i] = binary.charCodeAt(i);
  }
  return out;
}

async function getHmacKey(): Promise<CryptoKey> {
  const encoder = new TextEncoder();
  return crypto.subtle.importKey(
    "raw",
    encoder.encode(getAuthSecret()),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign", "verify"]
  );
}

export async function signSessionToken(
  userId: string,
  email: string
): Promise<string> {
  const payload: SessionPayload = {
    userId,
    email,
    exp: Math.floor(Date.now() / 1000) + SESSION_MAX_AGE_SEC,
  };
  const encoded = toBase64Url(new TextEncoder().encode(JSON.stringify(payload)));
  const key = await getHmacKey();
  const sig = await crypto.subtle.sign(
    "HMAC",
    key,
    new TextEncoder().encode(encoded)
  );
  return `${encoded}.${toBase64Url(new Uint8Array(sig))}`;
}

export async function verifySessionToken(
  token: string | undefined | null
): Promise<SessionPayload | null> {
  if (!token || !token.includes(".")) return null;
  const [encoded, sigPart] = token.split(".");
  if (!encoded || !sigPart) return null;

  try {
    const key = await getHmacKey();
    const sigBytes = fromBase64Url(sigPart);
    const sigBuffer = sigBytes.buffer.slice(
      sigBytes.byteOffset,
      sigBytes.byteOffset + sigBytes.byteLength
    ) as ArrayBuffer;
    const ok = await crypto.subtle.verify(
      "HMAC",
      key,
      sigBuffer,
      new TextEncoder().encode(encoded)
    );
    if (!ok) return null;

    const jsonStr = new TextDecoder().decode(fromBase64Url(encoded));
    const parsed = JSON.parse(jsonStr) as SessionPayload;
    if (
      !parsed.userId ||
      !parsed.email ||
      typeof parsed.exp !== "number" ||
      parsed.exp < Math.floor(Date.now() / 1000)
    ) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

function parseCookieHeader(cookieHeader: string | null): Record<string, string> {
  const map: Record<string, string> = {};
  if (!cookieHeader) return map;
  for (const part of cookieHeader.split(";")) {
    const idx = part.indexOf("=");
    if (idx <= 0) continue;
    const k = part.slice(0, idx).trim();
    const v = part.slice(idx + 1).trim();
    if (k) {
      try {
        map[k] = decodeURIComponent(v);
      } catch {
        map[k] = v;
      }
    }
  }
  return map;
}

export async function getSessionFromRequest(
  request: Request
): Promise<SessionPayload | null> {
  const cookieMap = parseCookieHeader(request.headers.get("cookie"));
  return verifySessionToken(cookieMap[SESSION_COOKIE_NAME]);
}

export async function getServerSession(): Promise<SessionPayload | null> {
  const store = await cookies();
  const token = store.get(SESSION_COOKIE_NAME)?.value;
  return verifySessionToken(token);
}

export function buildCookieOptions(maxAgeSec = SESSION_MAX_AGE_SEC) {
  return {
    httpOnly: true,
    sameSite: "lax" as const,
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: maxAgeSec,
  };
}

export function randomToken(byteLength = 24): string {
  const bytes = new Uint8Array(byteLength);
  crypto.getRandomValues(bytes);
  return toBase64Url(bytes);
}

export async function generatePkcePair(): Promise<{
  verifier: string;
  challenge: string;
}> {
  const verifier = randomToken(32);
  const digest = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(verifier)
  );
  return {
    verifier,
    challenge: toBase64Url(new Uint8Array(digest)),
  };
}

export function sanitizeUsernameBase(
  name: string | null | undefined,
  email: string
): string {
  const source = (name || email.split("@")[0] || "viewer")
    .toLowerCase()
    .replace(/[^a-z0-9_-]+/g, "")
    .slice(0, 18);
  return source.length >= 3 ? source : "viewer";
}

export function getAdminEmails(): string[] {
  const raw = process.env.ADMIN_EMAILS || "";
  return raw
    .split(",")
    .map((e) => e.trim().toLowerCase())
    .filter((e) => e.length > 0);
}

export function isAdminEmail(email: string | null | undefined): boolean {
  if (!email) return false;
  return getAdminEmails().includes(email.trim().toLowerCase());
}

export function resolveIsAdmin(
  email: string | null | undefined,
  role: string | null | undefined
): boolean {
  return isAdminEmail(email) || role === "admin";
}

export async function requireAdminFromRequest(request: Request): Promise<{
  session: SessionPayload;
  isSuperAdmin: boolean;
} | null> {
  const session = await getSessionFromRequest(request);
  if (!session) return null;

  const isSuper = isAdminEmail(session.email);
  if (isSuper) {
    return { session, isSuperAdmin: true };
  }

  const db = getDb();
  if (!db) return null;

  const rows = await db
    .select({ role: users.role, email: users.email })
    .from(users)
    .where(eq(users.id, session.userId))
    .limit(1);

  if (rows.length === 0) return null;
  if (!resolveIsAdmin(rows[0].email, rows[0].role)) return null;
  return { session, isSuperAdmin: false };
}
