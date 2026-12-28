import { z } from "zod";
import { MAX_SOURCE_CHARS, MIN_SOURCE_CHARS } from "@/lib/domain/language";

export const uuidSchema = z.string().uuid("Invalid identifier format.");

export const createStudySetJsonSchema = z.discriminatedUnion("sourceType", [
  z.object({
    sourceType: z.literal("sample"),
    sampleKey: z.string().trim().min(1).max(80),
  }),
  z.object({
    sourceType: z.literal("paste"),
    title: z.string().trim().max(120).optional(),
    sourceText: z
      .string()
      .transform((value) => value.trim())
      .refine(
        (value) => value.length >= MIN_SOURCE_CHARS,
        `Study notes must contain at least ${MIN_SOURCE_CHARS} characters.`,
      )
      .refine(
        (value) => value.length <= MAX_SOURCE_CHARS,
        `Study notes must not exceed ${MAX_SOURCE_CHARS.toLocaleString()} characters.`,
      ),
  }),
]);

export const attemptBodySchema = z.discriminatedUnion("revealed", [
  z.object({
    revealed: z.literal(false),
    selectedIndex: z.number().int().min(0).max(3),
    confidence: z.enum(["sure", "unsure"]),
    hintsUsed: z.number().int().min(0).max(2).default(0),
  }),
  z.object({
    revealed: z.literal(true),
    selectedIndex: z.number().int().min(-1).max(3).default(-1),
    confidence: z.enum(["sure", "unsure"]).default("unsure"),
    hintsUsed: z.number().int().min(0).max(2).default(0),
  }),
]);

export const hintBodySchema = z.object({
  stage: z.union([z.literal(1), z.literal(2)]),
  selectedWrongIndex: z.number().int().min(0).max(3),
});