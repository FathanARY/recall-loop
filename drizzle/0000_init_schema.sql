CREATE TYPE "public"."confidence" AS ENUM('sure', 'unsure');--> statement-breakpoint
CREATE TYPE "public"."language" AS ENUM('id', 'en');--> statement-breakpoint
CREATE TYPE "public"."mastery_status" AS ENUM('untested', 'misconception', 'weak', 'developing', 'mastered');--> statement-breakpoint
CREATE TYPE "public"."round_status" AS ENUM('in_progress', 'completed');--> statement-breakpoint
CREATE TYPE "public"."round_type" AS ENUM('diagnostic', 'retest');--> statement-breakpoint
CREATE TYPE "public"."source_type" AS ENUM('paste', 'pdf', 'sample');--> statement-breakpoint
CREATE TABLE "attempts" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"question_id" uuid NOT NULL,
	"concept_id" uuid NOT NULL,
	"session_id" uuid NOT NULL,
	"selected_index" integer NOT NULL,
	"confidence" "confidence" NOT NULL,
	"is_correct" boolean NOT NULL,
	"hints_used" integer DEFAULT 0 NOT NULL,
	"revealed" boolean DEFAULT false NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "attempts_selected_index_range" CHECK ("attempts"."selected_index" >= -1 AND "attempts"."selected_index" <= 3),
	CONSTRAINT "attempts_hints_used_range" CHECK ("attempts"."hints_used" >= 0 AND "attempts"."hints_used" <= 2)
);
--> statement-breakpoint
CREATE TABLE "concepts" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"study_set_id" uuid NOT NULL,
	"name" text NOT NULL,
	"summary" text NOT NULL,
	"order_index" integer NOT NULL,
	"mastery_score" integer DEFAULT 0 NOT NULL,
	"mastery_status" "mastery_status" DEFAULT 'untested' NOT NULL,
	"attempts_count" integer DEFAULT 0 NOT NULL,
	"misconception_count" integer DEFAULT 0 NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "concepts_mastery_score_range" CHECK ("concepts"."mastery_score" >= 0 AND "concepts"."mastery_score" <= 100)
);
--> statement-breakpoint
CREATE TABLE "guest_sessions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"last_seen_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "hint_logs" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"question_id" uuid NOT NULL,
	"session_id" uuid NOT NULL,
	"stage" integer NOT NULL,
	"selected_wrong_index" integer NOT NULL,
	"hint_text" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "hint_logs_stage_range" CHECK ("hint_logs"."stage" IN (1, 2)),
	CONSTRAINT "hint_logs_selected_wrong_index_range" CHECK ("hint_logs"."selected_wrong_index" >= 0 AND "hint_logs"."selected_wrong_index" <= 3)
);
--> statement-breakpoint
CREATE TABLE "questions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"round_id" uuid NOT NULL,
	"concept_id" uuid NOT NULL,
	"order_index" integer NOT NULL,
	"prompt" text NOT NULL,
	"options" jsonb NOT NULL,
	"correct_index" integer NOT NULL,
	"explanation" text NOT NULL,
	"source_quote" text NOT NULL,
	"quote_verified" boolean DEFAULT false NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "questions_correct_index_range" CHECK ("questions"."correct_index" >= 0 AND "questions"."correct_index" <= 3)
);
--> statement-breakpoint
CREATE TABLE "quiz_rounds" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"study_set_id" uuid NOT NULL,
	"round_number" integer NOT NULL,
	"round_type" "round_type" NOT NULL,
	"status" "round_status" DEFAULT 'in_progress' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"completed_at" timestamp with time zone
);
--> statement-breakpoint
CREATE TABLE "study_sets" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"session_id" uuid NOT NULL,
	"title" text NOT NULL,
	"source_type" "source_type" NOT NULL,
	"language" "language" NOT NULL,
	"source_text" text NOT NULL,
	"source_meta" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "attempts" ADD CONSTRAINT "attempts_question_id_questions_id_fk" FOREIGN KEY ("question_id") REFERENCES "public"."questions"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "attempts" ADD CONSTRAINT "attempts_concept_id_concepts_id_fk" FOREIGN KEY ("concept_id") REFERENCES "public"."concepts"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "attempts" ADD CONSTRAINT "attempts_session_id_guest_sessions_id_fk" FOREIGN KEY ("session_id") REFERENCES "public"."guest_sessions"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "concepts" ADD CONSTRAINT "concepts_study_set_id_study_sets_id_fk" FOREIGN KEY ("study_set_id") REFERENCES "public"."study_sets"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "hint_logs" ADD CONSTRAINT "hint_logs_question_id_questions_id_fk" FOREIGN KEY ("question_id") REFERENCES "public"."questions"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "hint_logs" ADD CONSTRAINT "hint_logs_session_id_guest_sessions_id_fk" FOREIGN KEY ("session_id") REFERENCES "public"."guest_sessions"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "questions" ADD CONSTRAINT "questions_round_id_quiz_rounds_id_fk" FOREIGN KEY ("round_id") REFERENCES "public"."quiz_rounds"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "questions" ADD CONSTRAINT "questions_concept_id_concepts_id_fk" FOREIGN KEY ("concept_id") REFERENCES "public"."concepts"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "quiz_rounds" ADD CONSTRAINT "quiz_rounds_study_set_id_study_sets_id_fk" FOREIGN KEY ("study_set_id") REFERENCES "public"."study_sets"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "study_sets" ADD CONSTRAINT "study_sets_session_id_guest_sessions_id_fk" FOREIGN KEY ("session_id") REFERENCES "public"."guest_sessions"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "attempts_question_id_idx" ON "attempts" USING btree ("question_id");--> statement-breakpoint
CREATE INDEX "attempts_concept_id_idx" ON "attempts" USING btree ("concept_id");--> statement-breakpoint
CREATE INDEX "attempts_session_id_idx" ON "attempts" USING btree ("session_id");--> statement-breakpoint
CREATE INDEX "concepts_study_set_id_idx" ON "concepts" USING btree ("study_set_id");--> statement-breakpoint
CREATE INDEX "hint_logs_question_id_idx" ON "hint_logs" USING btree ("question_id");--> statement-breakpoint
CREATE INDEX "hint_logs_session_id_idx" ON "hint_logs" USING btree ("session_id");--> statement-breakpoint
CREATE INDEX "questions_round_id_idx" ON "questions" USING btree ("round_id");--> statement-breakpoint
CREATE INDEX "questions_concept_id_idx" ON "questions" USING btree ("concept_id");--> statement-breakpoint
CREATE INDEX "quiz_rounds_study_set_id_idx" ON "quiz_rounds" USING btree ("study_set_id");--> statement-breakpoint
CREATE UNIQUE INDEX "quiz_rounds_study_set_round_num_uidx" ON "quiz_rounds" USING btree ("study_set_id","round_number");--> statement-breakpoint
CREATE INDEX "study_sets_session_id_idx" ON "study_sets" USING btree ("session_id");