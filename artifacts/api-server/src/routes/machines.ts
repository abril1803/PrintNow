import { Router, type IRouter } from "express";
import { eq } from "drizzle-orm";
import { db, machinesTable } from "@workspace/db";
import {
  CreateMachineBody,
  GetMachineParams,
  UpdateMachineParams,
  UpdateMachineBody,
  DeleteMachineParams,
} from "@workspace/api-zod";

const router: IRouter = Router();

router.get("/machines", async (_req, res): Promise<void> => {
  const machines = await db.select().from(machinesTable).orderBy(machinesTable.createdAt);
  res.json(machines);
});

router.post("/machines", async (req, res): Promise<void> => {
  const parsed = CreateMachineBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [machine] = await db.insert(machinesTable).values({
    name: parsed.data.name,
    location: parsed.data.location,
    status: parsed.data.status ?? "online",
    qrCode: parsed.data.qrCode ?? null,
  }).returning();

  res.status(201).json(machine);
});

router.get("/machines/:id", async (req, res): Promise<void> => {
  const params = GetMachineParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [machine] = await db.select().from(machinesTable).where(eq(machinesTable.id, params.data.id));
  if (!machine) {
    res.status(404).json({ error: "Machine not found" });
    return;
  }
  res.json(machine);
});

router.patch("/machines/:id", async (req, res): Promise<void> => {
  const params = UpdateMachineParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const body = UpdateMachineBody.safeParse(req.body);
  if (!body.success) {
    res.status(400).json({ error: body.error.message });
    return;
  }

  const updateData: Record<string, unknown> = {};
  if (body.data.name !== undefined) updateData.name = body.data.name;
  if (body.data.location !== undefined) updateData.location = body.data.location;
  if (body.data.status !== undefined) updateData.status = body.data.status;
  if (body.data.qrCode !== undefined) updateData.qrCode = body.data.qrCode;

  const [machine] = await db.update(machinesTable)
    .set(updateData)
    .where(eq(machinesTable.id, params.data.id))
    .returning();

  if (!machine) {
    res.status(404).json({ error: "Machine not found" });
    return;
  }
  res.json(machine);
});

router.delete("/machines/:id", async (req, res): Promise<void> => {
  const params = DeleteMachineParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [machine] = await db.delete(machinesTable).where(eq(machinesTable.id, params.data.id)).returning();
  if (!machine) {
    res.status(404).json({ error: "Machine not found" });
    return;
  }
  res.sendStatus(204);
});

export default router;
