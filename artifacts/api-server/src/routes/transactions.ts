import { Router, type IRouter } from "express";
import { eq, desc } from "drizzle-orm";
import { db, transactionsTable, usersTable, printJobsTable } from "@workspace/db";
import { GetTransactionParams } from "@workspace/api-zod";
import { getUserId } from "../lib/get-user-id";

const router: IRouter = Router();

async function formatTransaction(tx: typeof transactionsTable.$inferSelect) {
  const [user] = await db.select({ name: usersTable.name }).from(usersTable).where(eq(usersTable.id, tx.userId));
  const [job] = await db.select({ fileName: printJobsTable.fileName }).from(printJobsTable).where(eq(printJobsTable.id, tx.printJobId));
  return {
    ...tx,
    amount: parseFloat(tx.amount),
    userName: user?.name ?? null,
    fileName: job?.fileName ?? null,
  };
}

router.get("/transactions", async (req, res): Promise<void> => {
  const userId = getUserId(req);

  let txs;
  if (userId) {
    const [user] = await db.select({ role: usersTable.role }).from(usersTable).where(eq(usersTable.id, userId));
    if (user?.role === "admin" || user?.role === "operator") {
      txs = await db.select().from(transactionsTable).orderBy(desc(transactionsTable.createdAt));
    } else {
      txs = await db.select().from(transactionsTable).where(eq(transactionsTable.userId, userId)).orderBy(desc(transactionsTable.createdAt));
    }
  } else {
    txs = await db.select().from(transactionsTable).orderBy(desc(transactionsTable.createdAt));
  }

  const formatted = await Promise.all(txs.map(formatTransaction));
  res.json(formatted);
});

router.get("/transactions/:id", async (req, res): Promise<void> => {
  const params = GetTransactionParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [tx] = await db.select().from(transactionsTable).where(eq(transactionsTable.id, params.data.id));
  if (!tx) {
    res.status(404).json({ error: "Transaction not found" });
    return;
  }
  res.json(await formatTransaction(tx));
});

export default router;
