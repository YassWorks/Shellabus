import type { Grade, QuestionBase } from "./definition";

/** What every question component receives. It holds no answer of its own. */
export interface QuestionProps<Q extends QuestionBase, A> {
  question: Q;
  answer: A;
  onAnswer(answer: A): void;
  /** Decides every shuffled order. It stays the same for one attempt. */
  seed: number;
  /** Present once the question is checked. The inputs are then locked. */
  grade?: Grade;
  /** False while the question is behind another tab, where it must not react to keys. */
  isVisible: boolean;
}
