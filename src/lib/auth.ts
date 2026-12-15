import crypto from "node:crypto";
import { cookies } from "next/headers";

export const AUTH_COOKIE_NAME = "worldos_session";
const SESSION_TTL_MS = 1000 * 60 * 60 * 24 * 30; // 30日間

export function isPasswordRequired(): boolean {
  return Boolean(process.env.APP_ACCESS_PASSWORD?.trim());
}

function getSigningSecret(): string {
  const customSecret = process.env.APP_SESSION_SECRET?.trim();
  if (customSecret) return customSecret;
  const pass = process.env.APP_ACCESS_PASSWORD?.trim() || "";
  const apiKey = process.env.GEMINI_API_KEY?.trim() || "";
  return crypto
    .createHash("sha256")
    .update(`worldos-session-key:${pass}:${apiKey}`)
    .digest("hex");
}

function signPayload(payload: string): string {
  return crypto
    .createHmac("sha256", getSigningSecret())
    .update(payload)
    .digest("hex");
}

export function verifyPassword(input: string): boolean {
  const expected = process.env.APP_ACCESS_PASSWORD?.trim();
  if (!expected) return true;
  const a = Buffer.from(input.trim(), "utf8");
  const b = Buffer.from(expected, "utf8");
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

export function createSessionToken(): string {
  const expiresAt = Date.now() + SESSION_TTL_MS;
  const nonce = crypto.randomBytes(12).toString("hex");
  const payload = `${expiresAt}.${nonce}`;
  const sig = signPayload(payload);
  return `${payload}.${sig}`;
}

export function verifySessionToken(token: string | undefined): boolean {
  if (!isPasswordRequired()) return true;
  if (!token) return false;

  const parts = token.split(".");
  if (parts.length !== 3) return false;

  const [expiresStr, nonce, providedSig] = parts;
  const expiresAt = Number(expiresStr);
  if (!Number.isFinite(expiresAt) || expiresAt < Date.now()) {
    return false;
  }

  const expectedSig = signPayload(`${expiresStr}.${nonce}`);
  const a = Buffer.from(providedSig, "utf8");
  const b = Buffer.from(expectedSig, "utf8");
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

export async function isRequestAuthenticated(): Promise<boolean> {
  if (!isPasswordRequired()) return true;
  const cookieStore = await cookies();
  const token = cookieStore.get(AUTH_COOKIE_NAME)?.value;
  return verifySessionToken(token);
}
