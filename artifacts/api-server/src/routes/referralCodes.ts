import { Router, type IRouter } from "express";
import { eq } from "drizzle-orm";
import { db, referralCodesTable } from "@workspace/db";
import {
  CreateReferralCodeBody,
  ValidateReferralCodeBody,
  DeleteReferralCodeParams,
} from "@workspace/api-zod";

const router: IRouter = Router();

router.get("/referral-codes", async (_req, res): Promise<void> => {
  const codes = await db.select().from(referralCodesTable).orderBy(referralCodesTable.createdAt);
  res.json(codes);
});

router.post("/referral-codes/validate", async (req, res): Promise<void> => {
  const parsed = ValidateReferralCodeBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const { code } = parsed.data;
  const [found] = await db
    .select()
    .from(referralCodesTable)
    .where(eq(referralCodesTable.code, code.toUpperCase()));

  if (!found || !found.isActive) {
    res.status(404).json({ valid: false, error: "Referral code not found or inactive" });
    return;
  }

  if (found.maxUses !== null && found.currentUses >= found.maxUses) {
    res.status(400).json({ valid: false, error: "Referral code has reached maximum uses" });
    return;
  }

  res.json({ valid: true, discountPercent: found.discountPercent, code: found.code });
});

router.post("/referral-codes", async (req, res): Promise<void> => {
  const parsed = CreateReferralCodeBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [existing] = await db
    .select()
    .from(referralCodesTable)
    .where(eq(referralCodesTable.code, parsed.data.code.toUpperCase()));

  if (existing) {
    res.status(409).json({ error: "Referral code already exists" });
    return;
  }

  const [code] = await db
    .insert(referralCodesTable)
    .values({ ...parsed.data, code: parsed.data.code.toUpperCase() })
    .returning();

  res.status(201).json(code);
});

router.delete("/referral-codes/:code", async (req, res): Promise<void> => {
  const params = DeleteReferralCodeParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [deleted] = await db
    .delete(referralCodesTable)
    .where(eq(referralCodesTable.code, params.data.code))
    .returning();

  if (!deleted) {
    res.status(404).json({ error: "Referral code not found" });
    return;
  }

  res.status(204).send();
});

router.patch("/referral-codes/:code/toggle", async (req, res): Promise<void> => {
  const params = DeleteReferralCodeParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [found] = await db
    .select()
    .from(referralCodesTable)
    .where(eq(referralCodesTable.code, params.data.code));

  if (!found) {
    res.status(404).json({ error: "Referral code not found" });
    return;
  }

  const [updated] = await db
    .update(referralCodesTable)
    .set({ isActive: !found.isActive })
    .where(eq(referralCodesTable.code, params.data.code))
    .returning();

  res.json(updated);
});

export default router;
