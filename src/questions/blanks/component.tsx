"use client";

import { useDraggable, useDroppable } from "@dnd-kit/react";
import { cn } from "cn";
import { useMemo, useState } from "react";
import { BlankSlotsContext } from "@/components/content/blanks";
import { Markdown } from "@/components/content/markdown";
import { extractBlanks } from "@/core/markdown/blanks";
import type { QuestionProps } from "../component";
import { DragArea, Mark, markedBox, pieceClasses } from "../parts";
import { bankWords, type BlanksAnswer, type BlanksQuestion } from "./definition";

type Props = QuestionProps<BlanksQuestion, BlanksAnswer>;

export function Blanks(props: Props) {
  return props.question.bank ? <BankBlanks {...props} /> : <TypedBlanks {...props} />;
}

const nameOf = (index: number, total: number) => `Blank ${index + 1} of ${total}`;
const replaceAt = (answer: BlanksAnswer, index: number, value: string) =>
  answer.map((entry, i) => (i === index ? value : entry));

function TypedBlanks({ question, answer, onAnswer, grade }: Props) {
  const extracted = useMemo(() => extractBlanks(question.text), [question.text]);
  const slots = {
    ...extracted,
    render: (index: number) => {
      const correct = grade?.parts[index];
      return (
        <span className="inline-flex items-center gap-1 align-baseline">
          <input
            value={answer[index]}
            onChange={({ target }) => onAnswer(replaceAt(answer, index, target.value))}
            readOnly={grade !== undefined}
            aria-label={nameOf(index, answer.length)}
            autoComplete="off"
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
            enterKeyHint="done"
            size={4}
            className={cn(
              "field-sizing-content max-w-full min-w-[4.5em] rounded-md border border-input bg-muted px-2 py-0.5 text-center text-[1em] leading-normal outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50",
              correct !== undefined && markedBox(correct),
            )}
          />
          <Correction correct={correct} answer={extracted.blanks[index]![0]!} />
        </span>
      );
    },
  };
  return (
    <BlankSlotsContext value={slots}>
      <Markdown source={extracted.markdown} />
    </BlankSlotsContext>
  );
}

/** The mark next to a checked blank, and the right answer when it is wrong. */
function Correction({ correct, answer }: { correct?: boolean; answer: string }) {
  if (correct === undefined) return null;
  return (
    <>
      <Mark correct={correct} className="size-4" />
      {!correct && <span className="font-medium text-success">{answer}</span>}
    </>
  );
}

function BankBlanks({ question, answer, onAnswer, seed, grade }: Props) {
  const extracted = useMemo(() => extractBlanks(question.text), [question.text]);
  const words = useMemo(() => bankWords(question, seed), [question, seed]);
  const [active, setActive] = useState<number>();
  const isLocked = grade !== undefined;

  /** Equal words are interchangeable, so a word is used once per blank that holds it. */
  const isUsed = (position: number) => {
    const word = words[position]!;
    const copiesBefore = words.slice(0, position).filter((entry) => entry === word).length;
    return answer.filter((entry) => entry === word).length > copiesBefore;
  };

  const place = (word: string, index = active ?? answer.indexOf("")) => {
    if (index < 0) return;
    onAnswer(replaceAt(answer, index, word));
    setActive(undefined);
  };

  const press = (index: number) => {
    if (answer[index]) onAnswer(replaceAt(answer, index, ""));
    setActive(active === index ? undefined : index);
  };

  const slots = {
    ...extracted,
    render: (index: number) => (
      <span className="inline-flex items-center gap-1 align-baseline">
        <BlankSlot
          index={index}
          total={answer.length}
          word={answer[index]!}
          isActive={active === index}
          correct={grade?.parts[index]}
          onPress={() => press(index)}
        />
        <Correction correct={grade?.parts[index]} answer={extracted.blanks[index]![0]!} />
      </span>
    ),
  };

  return (
    <DragArea
      onDragEnd={({ canceled, operation: { source, target } }) => {
        if (canceled || !source || !target) return;
        place(words[Number(source.id)]!, Number(target.id));
      }}
    >
      <BlankSlotsContext value={slots}>
        <Markdown source={extracted.markdown} />
      </BlankSlotsContext>
      {!isLocked && (
        <div className="mt-6 flex flex-wrap gap-2" role="group" aria-label="Words to choose from">
          {words.map((word, position) => (
            <Word
              key={position}
              position={position}
              word={word}
              isUsed={isUsed(position)}
              onPress={() => place(word)}
            />
          ))}
        </div>
      )}
    </DragArea>
  );
}

function BlankSlot({
  index,
  total,
  word,
  isActive,
  correct,
  onPress,
}: {
  index: number;
  total: number;
  word: string;
  isActive: boolean;
  correct?: boolean;
  onPress(): void;
}) {
  const { ref, isDropTarget } = useDroppable({ id: index, disabled: correct !== undefined });
  return (
    <button
      ref={ref}
      type="button"
      disabled={correct !== undefined}
      onClick={onPress}
      aria-pressed={isActive}
      aria-label={`${nameOf(index, total)}: ${word || "empty"}`}
      className={cn(
        "min-h-[1.9em] min-w-[5.5em] rounded-md border border-dashed border-muted-foreground/60 px-2 text-center leading-normal outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50",
        word && "border-solid border-input bg-muted",
        (isActive || isDropTarget) && "border-solid border-foreground bg-muted",
        correct !== undefined && markedBox(correct),
      )}
    >
      {word || "\u00A0"}
    </button>
  );
}

function Word({
  position,
  word,
  isUsed,
  onPress,
}: {
  position: number;
  word: string;
  isUsed: boolean;
  onPress(): void;
}) {
  const { ref, isDragging } = useDraggable({ id: position, disabled: isUsed });
  return (
    <button
      ref={ref}
      type="button"
      disabled={isUsed}
      onClick={onPress}
      className={cn(
        pieceClasses,
        "min-h-11 cursor-grab px-3.5 py-1.5 disabled:opacity-35",
        isDragging && "cursor-grabbing",
      )}
    >
      {word}
    </button>
  );
}
