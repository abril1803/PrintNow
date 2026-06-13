import { Router, type IRouter } from "express";
import { eq } from "drizzle-orm";
import { db, usersTable } from "@workspace/db";
import {
  RegisterUserBody,
  LoginUserBody,
} from "@workspace/api-zod";
import { createToken, getUserIdFromToken, deleteToken, extractBearerToken } from "../lib/token-store";

const router: IRouter = Router();

function hashPassword(password: string): string {
  let hash = 0;
  for (let i = 0; i < password.length; i++) {
    const char = password.charCodeAt(i);
    hash = (hash << 5) - hash + char;
    hash = hash & hash;
  }
  return `hashed_${Math.abs(hash)}_${password.length}`;
}

router.post("/auth/register", async (req, res): Promise<void> => {
  const parsed = RegisterUserBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const { name, email, password } = parsed.data;

  const existing = await db.select().from(usersTable).where(eq(usersTable.email, email));
  if (existing.length > 0) {
    res.status(400).json({ error: "Email already registered" });
    return;
  }

  const hashedPassword = hashPassword(password);
  const [user] = await db.insert(usersTable).values({
    name,
    email,
    password: hashedPassword,
    role: "user",
    isActive: true,
  }).returning();

  req.session.userId = user.id;
  const token = createToken(user.id);

  const { password: _pw, ...safeUser } = user;
  res.status(201).json({ user: safeUser, token });
});

router.post("/auth/login", async (req, res): Promise<void> => {
  const parsed = LoginUserBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const { email, password } = parsed.data;
  const [user] = await db.select().from(usersTable).where(eq(usersTable.email, email));

  if (!user || !user.isActive) {
    res.status(401).json({ error: "Invalid email or password" });
    return;
  }

  const hashedPassword = hashPassword(password);
  if (user.password !== hashedPassword) {
    res.status(401).json({ error: "Invalid email or password" });
    return;
  }

  req.session.userId = user.id;
  const token = createToken(user.id);

  const { password: _pw, ...safeUser } = user;
  res.json({ user: safeUser, token });
});

router.post("/auth/logout", async (req, res): Promise<void> => {
  const bearerToken = extractBearerToken(req.headers.authorization);
  if (bearerToken) deleteToken(bearerToken);

  req.session.destroy(() => {
    res.json({ ok: true });
  });
});

router.get("/auth/me", async (req, res): Promise<void> => {
  let userId = req.session.userId;

  if (!userId) {
    const bearerToken = extractBearerToken(req.headers.authorization);
    if (bearerToken) {
      const tokenUserId = getUserIdFromToken(bearerToken);
      if (tokenUserId) userId = tokenUserId;
    }
  }

  if (!userId) {
    res.status(401).json({ error: "Not authenticated" });
    return;
  }

  const [user] = await db.select().from(usersTable).where(eq(usersTable.id, userId));
  if (!user) {
    res.status(401).json({ error: "User not found" });
    return;
  }

  const { password: _pw, ...safeUser } = user;
  res.json(safeUser);
});

export default router;
