import crypto from "crypto";

interface TokenEntry {
  userId: number;
  expiresAt: number;
}

const store = new Map<string, TokenEntry>();

const TTL_MS = 7 * 24 * 60 * 60 * 1000;

export function createToken(userId: number): string {
  const token = crypto.randomBytes(32).toString("hex");
  store.set(token, { userId, expiresAt: Date.now() + TTL_MS });
  return token;
}

export function getUserIdFromToken(token: string): number | null {
  const entry = store.get(token);
  if (!entry) return null;
  if (Date.now() > entry.expiresAt) {
    store.delete(token);
    return null;
  }
  return entry.userId;
}

export function deleteToken(token: string): void {
  store.delete(token);
}

export function extractBearerToken(authHeader: string | undefined): string | null {
  if (!authHeader || !authHeader.startsWith("Bearer ")) return null;
  return authHeader.slice(7).trim() || null;
}
