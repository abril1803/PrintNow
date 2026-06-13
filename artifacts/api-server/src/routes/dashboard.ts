import { Router, type IRouter } from "express";
import { eq, count, sum, desc } from "drizzle-orm";
import { db, usersTable, printJobsTable, transactionsTable, machinesTable } from "@workspace/db";
import { sql } from "drizzle-orm";

const router: IRouter = Router();

router.get("/dashboard/summary", async (_req, res): Promise<void> => {
  const [userCount] = await db.select({ count: count() }).from(usersTable);
  const [jobCount] = await db.select({ count: count() }).from(printJobsTable);
  const [revenueResult] = await db.select({ total: sum(transactionsTable.amount) }).from(transactionsTable).where(eq(transactionsTable.status, "success"));
  const [completedCount] = await db.select({ count: count() }).from(printJobsTable).where(eq(printJobsTable.status, "completed"));
  const [pendingCount] = await db.select({ count: count() }).from(printJobsTable).where(eq(printJobsTable.status, "pending"));
  const [activeMachines] = await db.select({ count: count() }).from(machinesTable).where(eq(machinesTable.status, "online"));

  res.json({
    totalUsers: Number(userCount.count),
    totalJobs: Number(jobCount.count),
    totalRevenue: parseFloat(revenueResult.total ?? "0"),
    completedJobs: Number(completedCount.count),
    pendingJobs: Number(pendingCount.count),
    activeMachines: Number(activeMachines.count),
  });
});

router.get("/dashboard/recent-jobs", async (_req, res): Promise<void> => {
  const jobs = await db.select().from(printJobsTable).orderBy(desc(printJobsTable.createdAt)).limit(10);

  const formatted = await Promise.all(jobs.map(async (job) => {
    const [user] = await db.select({ name: usersTable.name }).from(usersTable).where(eq(usersTable.id, job.userId));
    const [machine] = await db.select({ name: machinesTable.name }).from(machinesTable).where(eq(machinesTable.id, job.machineId));
    return {
      ...job,
      totalPrice: parseFloat(job.totalPrice),
      userName: user?.name ?? null,
      machineName: machine?.name ?? null,
    };
  }));

  res.json(formatted);
});

router.get("/dashboard/machine-status", async (_req, res): Promise<void> => {
  const machines = await db.select().from(machinesTable).orderBy(machinesTable.name);

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const result = await Promise.all(machines.map(async (machine) => {
    const [jobsToday] = await db.select({ count: count() })
      .from(printJobsTable)
      .where(
        sql`${printJobsTable.machineId} = ${machine.id} AND ${printJobsTable.createdAt} >= ${today}`
      );

    return {
      id: machine.id,
      name: machine.name,
      location: machine.location,
      status: machine.status,
      jobsToday: Number(jobsToday.count),
    };
  }));

  res.json(result);
});

export default router;
