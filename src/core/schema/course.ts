import { z } from "zod";
import { problemText, positiveNumber, strict, text } from "./scalars";

export const ID_PATTERN = /^[a-z0-9]+(-[a-z0-9]+)*$/;

export const courseSchema = strict({
  format: z
    .string()
    .refine((value) => value === "1", {
      error: problemText("This format version is not supported.", "Write `format: 1`."),
    })
    .meta({ enum: [1], type: "number", description: "Version of the course format." }),
  id: z
    .string()
    .regex(ID_PATTERN, {
      error: problemText(
        "The course ID may only use lowercase letters, digits and hyphens.",
        "Write something like `networking-101`.",
      ),
    })
    .meta({
      pattern: ID_PATTERN.source,
      description: "Identifies the course. Changing it separates the course from saved progress.",
    }),
  title: text(),
  description: text(),
  version: text().optional(),
  author: text().optional(),
  language: z
    .string()
    .regex(/^[A-Za-z]{2,3}(-[A-Za-z0-9]+)*$/, {
      error: problemText("This is not a language code.", "Write a code such as `en` or `pt-BR`."),
    })
    .default("en")
    .meta({ type: "string", description: "Language code such as `en` or `pt-BR`." }),
  direction: z
    .enum(["ltr", "rtl"], {
      error: problemText("Unknown text direction.", "Write `ltr` or `rtl`."),
    })
    .default("ltr"),
  cover: text().optional().meta({ description: "Path of the cover image, from the course root." }),
});

export const chapterSchema = strict({
  title: text(),
  description: text().optional(),
});

export const lessonSchema = strict({
  title: text(),
  minutes: positiveNumber()
    .optional()
    .meta({ description: "How long the lesson takes, in minutes." }),
});
