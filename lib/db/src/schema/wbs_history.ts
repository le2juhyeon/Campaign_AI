import { pgTable, text, serial, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const wbsHistoryTable = pgTable("wbs_history", {
  id: serial("id").primaryKey(),
  title: text("title").notNull(),
  period: text("period").notNull(),
  inputJson: text("input_json").notNull(),
  resultJson: text("result_json").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const insertWBSHistorySchema = createInsertSchema(wbsHistoryTable).omit({ id: true, createdAt: true });
export type InsertWBSHistory = z.infer<typeof insertWBSHistorySchema>;
export type WBSHistory = typeof wbsHistoryTable.$inferSelect;
