import { pgTable, serial, varchar, jsonb, timestamp } from "drizzle-orm/pg-core";

export const sharedQuizzesTable = pgTable("shared_quizzes", {
  id: serial("id").primaryKey(),
  accessCode: varchar("access_code", { length: 8 }).unique().notNull(),
  subjectName: varchar("subject_name", { length: 255 }).notNull(),
  questions: jsonb("questions").notNull(),
  chapters: jsonb("chapters").notNull().default([]),
  createdAt: timestamp("created_at").defaultNow(),
  expiresAt: timestamp("expires_at"),
});

export type SharedQuiz = typeof sharedQuizzesTable.$inferSelect;
export type InsertSharedQuiz = typeof sharedQuizzesTable.$inferInsert;
