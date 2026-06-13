import { pgTable, serial, numeric, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const pricingTable = pgTable("pricing", {
  id: serial("id").primaryKey(),
  bwA4: numeric("bw_a4", { precision: 10, scale: 2 }).notNull().default("500"),
  colorA4: numeric("color_a4", { precision: 10, scale: 2 }).notNull().default("1500"),
  bwF4: numeric("bw_f4", { precision: 10, scale: 2 }).notNull().default("600"),
  colorF4: numeric("color_f4", { precision: 10, scale: 2 }).notNull().default("1700"),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow().$onUpdate(() => new Date()),
});

export const insertPricingSchema = createInsertSchema(pricingTable).omit({ id: true, updatedAt: true });
export type InsertPricing = z.infer<typeof insertPricingSchema>;
export type Pricing = typeof pricingTable.$inferSelect;
