import { z } from "zod";
import { chapterSchema, courseSchema, lessonSchema } from "@/core/schema/course";
import { definitions } from "@/questions/registry";
import { conceptsSchema } from "./audit";

const [first, ...others] = Object.values(definitions).map(({ schema }) => schema);

const sources = {
  course: ["course.yaml", courseSchema],
  chapter: ["chapter.yaml", chapterSchema],
  lesson: ["The front matter of lesson.md", lessonSchema],
  questions: ["questions.yaml", z.array(z.union([first!, ...others]))],
  concepts: ["concepts.yaml, the concept map used while writing a course", conceptsSchema],
} satisfies Record<string, [title: string, schema: z.ZodType]>;

/** JSON Schemas for editors, by file name. */
export const jsonSchemas: Record<string, string> = Object.fromEntries(
  Object.entries(sources).map(([name, [title, schema]]) => {
    const { $schema, ...rest } = z.toJSONSchema(schema, { io: "input", target: "draft-07" });
    return [`${name}.schema.json`, `${JSON.stringify({ $schema, title, ...rest }, null, 2)}\n`];
  }),
);
