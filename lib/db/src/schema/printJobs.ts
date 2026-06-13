import { pgTable, text, serial, timestamp, integer, numeric, boolean } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const printJobsTable = pgTable("print_jobs", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull(),
  machineId: integer("machine_id").notNull(),
  fileName: text("file_name").notNull(),
  pageCount: integer("page_count").notNull(),
  paperSize: text("paper_size").notNull().default("A4"),
  colorMode: text("color_mode").notNull().default("bw"),
  copies: integer("copies").notNull().default(1),
  totalPrice: numeric("total_price", { precision: 12, scale: 2 }).notNull(),
  referralCode: text("referral_code"),
  discountPercent: integer("discount_percent").notNull().default(0),
  status: text("status").notNull().default("pending"),
  paidAt: timestamp("paid_at", { withTimezone: true }),
  completedAt: timestamp("completed_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow().$onUpdate(() => new Date()),
});

export const insertPrintJobSchema = createInsertSchema(printJobsTable).omit({ id: true, createdAt: true, updatedAt: true });
export type InsertPrintJob = z.infer<typeof insertPrintJobSchema>;
export type PrintJob = typeof printJobsTable.$inferSelect;
