"use client";

import { useState } from "react";
import type { Grade } from "@/questions/definition";
import { definitionFor, type Question } from "@/questions/registry";

export interface Attempt {
  answer: unknown;
  /** Decides the shuffled orders of this attempt. */
  seed: number;
  showsHint: boolean;
  /** Why the answer cannot be checked yet, shown after a try. */
  obstacle?: string;
  grade?: Grade;
}

export interface Practice {
  questions: Question[];
  attempts: Attempt[];
  /** The question on screen. */
  position: number;
  /** Whether the score is on screen instead of a question. */
  showsScore: boolean;
  isAllAnswered: boolean;
  setAnswer(answer: unknown): void;
  showHint(): void;
  check(): void;
  next(): void;
  goTo(position: number): void;
  retryMissed(): void;
}

const newAttempt = (question: Question): Attempt => ({
  answer: definitionFor(question.type).emptyAnswer(question),
  seed: Math.floor(Math.random() * 2 ** 32),
  showsHint: false,
});

/** The answers of one visit to a lesson. They live in memory only. */
export function usePractice(questions: Question[], onAllAnswered: () => void): Practice {
  const [attempts, setAttempts] = useState(() => questions.map(newAttempt));
  const [position, setPosition] = useState(0);
  const [showsScore, setShowsScore] = useState(false);

  const update = (change: Partial<Attempt>) =>
    setAttempts((current) =>
      current.map((attempt, i) => (i === position ? { ...attempt, ...change } : attempt)),
    );

  const goTo = (target: number) => {
    setShowsScore(false);
    setPosition(target);
  };

  return {
    questions,
    attempts,
    position,
    showsScore,
    isAllAnswered: attempts.every(({ grade }) => grade !== undefined),
    setAnswer: (answer) => update({ answer, obstacle: undefined }),
    showHint: () => update({ showsHint: true }),
    check: () => {
      const question = questions[position]!;
      const { answer, grade } = attempts[position]!;
      const definition = definitionFor(question.type);
      if (grade || !definition.isAnswered(question, answer)) return;
      const obstacle = definition.obstacle?.(question, answer);
      if (obstacle) {
        update({ obstacle });
        return;
      }
      update({ grade: definition.grade(question, answer) });
      if (attempts.every((attempt, i) => i === position || attempt.grade)) onAllAnswered();
    },
    next: () => {
      const count = attempts.length;
      const rest = attempts.map((_, i) => (position + 1 + i) % count);
      const open = rest.find((i) => !attempts[i]!.grade);
      if (open === undefined) setShowsScore(true);
      else goTo(open);
    },
    goTo,
    retryMissed: () => {
      const missed = attempts.map(({ grade }) => !grade?.correct);
      setAttempts(attempts.map((attempt, i) => (missed[i] ? newAttempt(questions[i]!) : attempt)));
      goTo(missed.indexOf(true));
    },
  };
}
