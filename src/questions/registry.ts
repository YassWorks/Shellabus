import { blanks, type BlanksQuestion } from "./blanks/definition";
import { categorize, type CategorizeQuestion } from "./categorize/definition";
import { choice, type ChoiceQuestion } from "./choice/definition";
import type { QuestionBase, QuestionDefinition } from "./definition";
import { match, type MatchQuestion } from "./match/definition";
import { number, type NumberQuestion } from "./number/definition";
import { order, type OrderQuestion } from "./order/definition";
import { text, type TextQuestion } from "./text/definition";

export type Question =
  | ChoiceQuestion
  | BlanksQuestion
  | TextQuestion
  | MatchQuestion
  | OrderQuestion
  | CategorizeQuestion
  | NumberQuestion;

export type QuestionType = Question["type"];

/** The one place where question types are registered. Their components are in `components.ts`. */
export const definitions = { choice, blanks, text, match, order, categorize, number };

export const questionTypes = Object.keys(definitions) as QuestionType[];

/** The definition for a type, typed for use with any question of that type. */
export function definitionFor(type: QuestionType): QuestionDefinition<QuestionBase, unknown> {
  return definitions[type] as unknown as QuestionDefinition<QuestionBase, unknown>;
}
