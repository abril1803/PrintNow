import { Router, type IRouter } from "express";
import { db, pricingTable } from "@workspace/db";
import { UpdatePricingBody } from "@workspace/api-zod";

const router: IRouter = Router();

async function ensurePricingExists() {
  const existing = await db.select().from(pricingTable);
  if (existing.length === 0) {
    await db.insert(pricingTable).values({});
  }
}

router.get("/pricing", async (_req, res): Promise<void> => {
  await ensurePricingExists();
  const [pricing] = await db.select().from(pricingTable);
  res.json({
    ...pricing,
    bwA4: parseFloat(pricing.bwA4),
    colorA4: parseFloat(pricing.colorA4),
    bwF4: parseFloat(pricing.bwF4),
    colorF4: parseFloat(pricing.colorF4),
  });
});

router.patch("/pricing", async (req, res): Promise<void> => {
  const parsed = UpdatePricingBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  await ensurePricingExists();

  const updateData: Record<string, unknown> = {};
  if (parsed.data.bwA4 !== undefined) updateData.bwA4 = String(parsed.data.bwA4);
  if (parsed.data.colorA4 !== undefined) updateData.colorA4 = String(parsed.data.colorA4);
  if (parsed.data.bwF4 !== undefined) updateData.bwF4 = String(parsed.data.bwF4);
  if (parsed.data.colorF4 !== undefined) updateData.colorF4 = String(parsed.data.colorF4);

  const [pricing] = await db.update(pricingTable).set(updateData).returning();
  res.json({
    ...pricing,
    bwA4: parseFloat(pricing.bwA4),
    colorA4: parseFloat(pricing.colorA4),
    bwF4: parseFloat(pricing.bwF4),
    colorF4: parseFloat(pricing.colorF4),
  });
});

export default router;
