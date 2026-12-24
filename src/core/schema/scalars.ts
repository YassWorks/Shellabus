import { z } from "zod";
import { closest } from "../suggest";

/** The site's security policy forbids building functions from strings, which zod would try. */
z.config({ jitless: true });

/**
 * Course files are parsed with YAML's failsafe schema, so every scalar arrives as text and these
 * helpers convert it. The `meta` types describe what an editor sees with ordinary YAML typing.
 *
 * Custom messages hold two lines: the problem, then the fix.
 */
export const problemText = (message: string, fix: string) => `${message}\n${fix}`;

const anyScalar = { type: ["string", "number", "boolean", "null"] };

export const text = () =>
  z
    .string()
    .refine((value) => value.trim() !== "", {
      error: problemText("This text is empty.", "Write something here or remove the key."),
    })
    .meta(anyScalar);

export const bool = () =>
  z
    .string()
    .regex(/^(true|false)$/i, {
      error: problemText("This must be true or false.", "Write `true` or `false`."),
    })
    .transform((value) => value.toLowerCase() === "true")
    .meta({ type: "boolean" });

export const positiveNumber = () =>
  z
    .string()
    .regex(/^\d+(\.\d+)?$/, {
      error: problemText("This must be a positive number.", "Write digits only, such as `6`."),
    })
    .transform(Number)
    .meta({ type: "number", minimum: 0 });

/** An object that rejects unknown keys and suggests the key the author probably meant. */
export function strict<Shape extends z.ZodRawShape>(shape: Shape) {
  const known = Object.keys(shape);
  return z.strictObject(shape, {
    error: (issue) => {
      if (issue.code !== "unrecognized_keys") return undefined;
      return issue.keys
        .map((key) => {
          const match = closest(key, known);
          return problemText(
            `Unknown key \`${key}\`.`,
            match ? `Did you mean \`${match}\`?` : `Remove it. Known keys: ${known.join(", ")}.`,
          );
        })
        .join("\n\n");
    },
  });
}
