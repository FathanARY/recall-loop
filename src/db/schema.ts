import { sql } from "drizzle-orm";
import {
  boolean,
  check,
  index,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";

export const sourceTypeEnum = pgEnum("source_type", ["paste", "pdf", "sample"]);
export const languageEnum = pgEnum("language", ["id", "en"]);
export const masteryStatusEnum = pgEnum("mastery_status", [
  "untested",
  "misconception",
  "weak",
  "developing",
  "mastered",
]);
export const roundTypeEnum = pgEnum("round_type", ["diagnostic", "retest"]);
export const roundStatusEnum = pgEnum("round_status", [
  "in_progress",
  "completed",
]);
export const confidenceEnum = pgEnum("confidence", ["sure", "unsure"]);

export interface SourceMeta {
  filename?: string;
  pageCount?: number;
  charCount?: number;
  sampleKey?: string;
}

export const guestSessions = pgTable("guest_sessions", {
  id: uuid("id").defaultRandom().primaryKey(),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
  lastSeenAt: timestamp("last_seen_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export const studySets = pgTable(
  "study_sets",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    sessionId: uuid("session_id")
      .notNull()
      .references(() => guestSessions.id, { onDelete: "cascade" }),
    title: text("title").notNull(),
    sourceType: sourceTypeEnum("source_type").notNull(),
    language: languageEnum("language").notNull(),
    sourceText: text("source_text").notNull(),
    sourceMeta: jsonb("source_meta")
      .$type<SourceMeta>()
      .notNull()
      .default(sql`'{}'::jsonb`),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [index("study_sets_session_id_idx").on(table.sessionId)],
);

export const concepts = pgTable(
  "concepts",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    studySetId: uuid("study_set_id")
      .notNull()
      .references(() => studySets.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    summary: text("summary").notNull(),
    orderIndex: integer("order_index").notNull(),
    masteryScore: integer("mastery_score").notNull().default(0),
    masteryStatus: masteryStatusEnum("mastery_status")
      .notNull()
      .default("untested"),
    attemptsCount: integer("attempts_count").notNull().default(0),
    misconceptionCount: integer("misconception_count").notNull().default(0),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    index("concepts_study_set_id_idx").on(table.studySetId),
    check(
      "concepts_mastery_score_range",
      sql`${table.masteryScore} >= 0 AND ${table.masteryScore} <= 100`,
    ),
  ],
);

export const quizRounds = pgTable(
  "quiz_rounds",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    studySetId: uuid("study_set_id")
      .notNull()
      .references(() => studySets.id, { onDelete: "cascade" }),
    roundNumber: integer("round_number").notNull(),
    roundType: roundTypeEnum("round_type").notNull(),
    status: roundStatusEnum("status").notNull().default("in_progress"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    completedAt: timestamp("completed_at", { withTimezone: true }),
  },
  (table) => [
    index("quiz_rounds_study_set_id_idx").on(table.studySetId),
    uniqueIndex("quiz_rounds_study_set_round_num_uidx").on(
      table.studySetId,
      table.roundNumber,
    ),
  ],
);

export const questions = pgTable(
  "questions",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    roundId: uuid("round_id")
      .notNull()
      .references(() => quizRounds.id, { onDelete: "cascade" }),
    conceptId: uuid("concept_id")
      .notNull()
      .references(() => concepts.id, { onDelete: "cascade" }),
    orderIndex: integer("order_index").notNull(),
    prompt: text("prompt").notNull(),
    options: jsonb("options").$type<string[]>().notNull(),
    correctIndex: integer("correct_index").notNull(),
    explanation: text("explanation").notNull(),
    sourceQuote: text("source_quote").notNull(),
    quoteVerified: boolean("quote_verified").notNull().default(false),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    index("questions_round_id_idx").on(table.roundId),
    index("questions_concept_id_idx").on(table.conceptId),
    check(
      "questions_correct_index_range",
      sql`${table.correctIndex} >= 0 AND ${table.correctIndex} <= 3`,
    ),
  ],
);

export const attempts = pgTable(
  "attempts",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    questionId: uuid("question_id")
      .notNull()
      .references(() => questions.id, { onDelete: "cascade" }),
    conceptId: uuid("concept_id")
      .notNull()
      .references(() => concepts.id, { onDelete: "cascade" }),
    sessionId: uuid("session_id")
      .notNull()
      .references(() => guestSessions.id, { onDelete: "cascade" }),
    selectedIndex: integer("selected_index").notNull(),
    confidence: confidenceEnum("confidence").notNull(),
    isCorrect: boolean("is_correct").notNull(),
    hintsUsed: integer("hints_used").notNull().default(0),
    revealed: boolean("revealed").notNull().default(false),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    index("attempts_question_id_idx").on(table.questionId),
    index("attempts_concept_id_idx").on(table.conceptId),
    index("attempts_session_id_idx").on(table.sessionId),
    check(
      "attempts_selected_index_range",
      sql`${table.selectedIndex} >= -1 AND ${table.selectedIndex} <= 3`,
    ),
    check(
      "attempts_hints_used_range",
      sql`${table.hintsUsed} >= 0 AND ${table.hintsUsed} <= 2`,
    ),
  ],
);

export const hintLogs = pgTable(
  "hint_logs",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    questionId: uuid("question_id")
      .notNull()
      .references(() => questions.id, { onDelete: "cascade" }),
    sessionId: uuid("session_id")
      .notNull()
      .references(() => guestSessions.id, { onDelete: "cascade" }),
    stage: integer("stage").notNull(),
    selectedWrongIndex: integer("selected_wrong_index").notNull(),
    hintText: text("hint_text").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    index("hint_logs_question_id_idx").on(table.questionId),
    index("hint_logs_session_id_idx").on(table.sessionId),
    check("hint_logs_stage_range", sql`${table.stage} IN (1, 2)`),
    check(
      "hint_logs_selected_wrong_index_range",
      sql`${table.selectedWrongIndex} >= 0 AND ${table.selectedWrongIndex} <= 3`,
    ),
  ],
);