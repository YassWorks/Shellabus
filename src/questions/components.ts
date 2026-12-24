import type { ComponentType } from "react";
import { Blanks } from "./blanks/component";
import { Categorize } from "./categorize/component";
import { Choice } from "./choice/component";
import type { QuestionProps } from "./component";
import type { QuestionBase } from "./definition";
import { Match } from "./match/component";
import { NumberInput } from "./number/component";
import { Order } from "./order/component";
import type { QuestionType } from "./registry";
import { Text } from "./text/component";

const components = {
  choice: Choice,
  blanks: Blanks,
  text: Text,
  match: Match,
  order: Order,
  categorize: Categorize,
  number: NumberInput,
} satisfies Record<QuestionType, unknown>;

/** The component of each type, typed for use with any question of that type. */
export const questionComponents = components as unknown as Record<
  QuestionType,
  ComponentType<QuestionProps<QuestionBase, unknown>>
>;
