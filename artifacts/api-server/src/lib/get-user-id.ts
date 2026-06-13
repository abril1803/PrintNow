import type { Request } from "express";
import { extractBearerToken, getUserIdFromToken } from "./token-store";

export function getUserId(req: Request): number | undefined {
  if (req.session.userId) return req.session.userId;

  const bearerToken = extractBearerToken(req.headers.authorization);
  if (bearerToken) {
    const tokenUserId = getUserIdFromToken(bearerToken);
    if (tokenUserId) return tokenUserId;
  }

  return undefined;
}
