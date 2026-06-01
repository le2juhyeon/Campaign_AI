import { pgTable, text, serial, integer, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const qaHistoryTable = pgTable("qa_history", {
  id: serial("id").primaryKey(),
  url: text("url").notNull(),
  context: text("context"),
  checks: text("checks").notNull(),
  score: integer("score").notNull(),
  summary: text("summary").notNull(),
  resultJson: text("result_json").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const insertQAHistorySchema = createInsertSchema(qaHistoryTable).omit({ id: true, createdAt: true });
export type InsertQAHistory = z.infer<typeof insertQAHistorySchema>;
export type QAHistory = typeof qaHistoryTable.$inferSelect;
