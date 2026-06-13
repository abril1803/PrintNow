import { Router, type IRouter } from "express";
import { eq, desc } from "drizzle-orm";
import { db, printJobsTable, usersTable, machinesTable, transactionsTable, pricingTable, referralCodesTable } from "@workspace/db";
import {
  CreatePrintJobBody,
  GetPrintJobParams,
  UpdatePrintJobParams,
  UpdatePrintJobBody,
  PayPrintJobParams,
} from "@workspace/api-zod";
import { getUserId } from "../lib/get-user-id";

const router: IRouter = Router();

async function getPricePerPage(paperSize: string, colorMode: string): Promise<number> {
  const [pricing] = await db.select().from(pricingTable);
  if (!pricing) return 500;

  if (paperSize === "A4" && colorMode === "bw") return parseFloat(pricing.bwA4);
  if (paperSize === "A4" && colorMode === "color") return parseFloat(pricing.colorA4);
  if (paperSize === "F4" && colorMode === "bw") return parseFloat(pricing.bwF4);
  if (paperSize === "F4" && colorMode === "color") return parseFloat(pricing.colorF4);
  return 500;
}

async function formatJob(job: typeof printJobsTable.$inferSelect) {
  const [user] = await db.select({ name: usersTable.name }).from(usersTable).where(eq(usersTable.id, job.userId));
  const [machine] = await db.select({ name: machinesTable.name }).from(machinesTable).where(eq(machinesTable.id, job.machineId));
  return {
    ...job,
    totalPrice: parseFloat(job.totalPrice),
    userName: user?.name ?? null,
    machineName: machine?.name ?? null,
  };
}

router.get("/print-jobs", async (req, res): Promise<void> => {
  const userId = getUserId(req);

  let jobs;
  if (userId) {
    const [user] = await db.select({ role: usersTable.role }).from(usersTable).where(eq(usersTable.id, userId));
    if (user?.role === "admin" || user?.role === "operator") {
      jobs = await db.select().from(printJobsTable).orderBy(desc(printJobsTable.createdAt));
    } else {
      jobs = await db.select().from(printJobsTable).where(eq(printJobsTable.userId, userId)).orderBy(desc(printJobsTable.createdAt));
    }
  } else {
    jobs = await db.select().from(printJobsTable).orderBy(desc(printJobsTable.createdAt));
  }

  const formatted = await Promise.all(jobs.map(formatJob));
  res.json(formatted);
});

router.post("/print-jobs", async (req, res): Promise<void> => {
  const parsed = CreatePrintJobBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const userId = getUserId(req);
  if (!userId) {
    res.status(401).json({ error: "Not authenticated" });
    return;
  }

  const { machineId, fileName, pageCount, paperSize, colorMode, copies, referralCode } = parsed.data;
  const pricePerPage = await getPricePerPage(paperSize, colorMode);
  const basePrice = pricePerPage * pageCount * copies;

  let discountPercent = 0;
  let appliedCode: string | null = null;

  if (referralCode) {
    const [code] = await db
      .select()
      .from(referralCodesTable)
      .where(eq(referralCodesTable.code, referralCode.toUpperCase()));

    if (code && code.isActive && (code.maxUses === null || code.currentUses < code.maxUses)) {
      discountPercent = code.discountPercent;
      appliedCode = code.code;
      await db
        .update(referralCodesTable)
        .set({ currentUses: code.currentUses + 1 })
        .where(eq(referralCodesTable.code, code.code));
    }
  }

  const totalPrice = basePrice * (1 - discountPercent / 100);

  const [job] = await db.insert(printJobsTable).values({
    userId,
    machineId,
    fileName,
    pageCount,
    paperSize,
    colorMode,
    copies,
    referralCode: appliedCode,
    discountPercent,
    totalPrice: String(totalPrice),
    status: "pending",
  }).returning();

  await db.update(machinesTable).set({ status: "busy" }).where(eq(machinesTable.id, machineId));

  res.status(201).json(await formatJob(job));
});

router.get("/print-jobs/:id", async (req, res): Promise<void> => {
  const params = GetPrintJobParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [job] = await db.select().from(printJobsTable).where(eq(printJobsTable.id, params.data.id));
  if (!job) {
    res.status(404).json({ error: "Print job not found" });
    return;
  }
  res.json(await formatJob(job));
});

router.patch("/print-jobs/:id", async (req, res): Promise<void> => {
  const params = UpdatePrintJobParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const body = UpdatePrintJobBody.safeParse(req.body);
  if (!body.success) {
    res.status(400).json({ error: body.error.message });
    return;
  }

  const updateData: Record<string, unknown> = {};
  if (body.data.status) {
    updateData.status = body.data.status;
    if (body.data.status === "completed") updateData.completedAt = new Date();
  }

  const [job] = await db.update(printJobsTable)
    .set(updateData)
    .where(eq(printJobsTable.id, params.data.id))
    .returning();

  if (!job) {
    res.status(404).json({ error: "Print job not found" });
    return;
  }

  if (body.data.status === "completed" || body.data.status === "cancelled") {
    await db.update(machinesTable).set({ status: "online" }).where(eq(machinesTable.id, job.machineId));
  }

  res.json(await formatJob(job));
});

router.post("/print-jobs/:id/pay", async (req, res): Promise<void> => {
  const params = PayPrintJobParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [job] = await db.select().from(printJobsTable).where(eq(printJobsTable.id, params.data.id));
  if (!job) {
    res.status(404).json({ error: "Print job not found" });
    return;
  }

  if (job.status !== "pending") {
    res.status(400).json({ error: "Job is not in pending state" });
    return;
  }

  const [updatedJob] = await db.update(printJobsTable)
    .set({ status: "paid", paidAt: new Date() })
    .where(eq(printJobsTable.id, params.data.id))
    .returning();

  await db.insert(transactionsTable).values({
    printJobId: job.id,
    userId: job.userId,
    amount: job.totalPrice,
    method: "qris",
    status: "success",
  });

  setTimeout(async () => {
    await db.update(printJobsTable)
      .set({ status: "printing" })
      .where(eq(printJobsTable.id, params.data.id));

    setTimeout(async () => {
      await db.update(printJobsTable)
        .set({ status: "completed", completedAt: new Date() })
        .where(eq(printJobsTable.id, params.data.id));
      await db.update(machinesTable).set({ status: "online" }).where(eq(machinesTable.id, job.machineId));
    }, 8000);
  }, 3000);

  res.json(await formatJob(updatedJob));
});

export default router;
