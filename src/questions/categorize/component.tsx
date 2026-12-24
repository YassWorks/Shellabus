"use client";

import { useDraggable, useDroppable } from "@dnd-kit/react";
import { cn } from "cn";
import { useRef, useState, type ReactNode } from "react";
import { Markdown } from "@/components/content/markdown";
import type { QuestionProps } from "../component";
import { DragArea, Mark, markedBox, pieceClasses } from "../parts";
import {
  groupedItems,
  itemOrder,
  type CategorizeAnswer,
  type CategorizeQuestion,
} from "./definition";

const POOL = "pool";

export function Categorize({
  question,
  answer,
  onAnswer,
  seed,
  grade,
}: QuestionProps<CategorizeQuestion, CategorizeAnswer>) {
  const [selected, setSelected] = useState<number>();
  const items = groupedItems(question);
  const order = itemOrder(question, seed);
  const isLocked = grade !== undefined;
  const root = useRef<HTMLDivElement>(null);

  const place = (item: number, group: number | null) => {
    onAnswer(answer.map((current, i) => (i === item ? group : current)));
    setSelected(undefined);
    // The pressed button is gone after this, so the focus moves on to the next item.
    requestAnimationFrame(() => {
      if (document.activeElement === document.body) {
        root.current?.querySelector("button")?.focus({ preventScroll: true });
      }
    });
  };

  const piecesIn = (group: number | null) =>
    order
      .filter((index) => answer[index] === group)
      .map((index) => (
        <Piece
          key={index}
          index={index}
          isSelected={selected === index}
          correct={grade?.parts[index]}
          onPress={() => setSelected(selected === index ? undefined : index)}
        >
          <Markdown source={items[index]!.item} isPiece />
          {grade?.parts[index] === false && (
            <span className="block text-sm font-medium text-success">
              Belongs in {question.groups[items[index]!.group]!.name}
            </span>
          )}
        </Piece>
      ));

  const pool = piecesIn(null);

  return (
    <DragArea
      onDragEnd={({ canceled, operation: { source, target } }) => {
        if (canceled || !source || !target) return;
        place(Number(source.id), target.id === POOL ? null : Number(target.id));
      }}
    >
      <div ref={root}>
        {!isLocked && (
          <Zone
            id={POOL}
            className="-mx-3 -mt-3 mb-2 min-h-16"
            onPress={
              selected !== undefined && answer[selected] !== null
                ? () => place(selected, null)
                : undefined
            }
            header={
              <span className="text-base text-muted-foreground">
                {pool.length > 0
                  ? "Press an item, then a group, or drag it"
                  : "Every item is placed"}
              </span>
            }
          >
            {pool}
          </Zone>
        )}
        <div className="grid grid-cols-[repeat(auto-fit,minmax(9.5rem,1fr))] gap-3">
          {question.groups.map(({ name }, group) => (
            <Zone
              key={group}
              id={group}
              className="min-h-36 border border-input"
              onPress={
                selected !== undefined && answer[selected] !== group
                  ? () => place(selected, group)
                  : undefined
              }
              pressLabel={
                selected === undefined ? undefined : `Put "${items[selected]!.item}" in ${name}`
              }
              header={<Markdown source={name} className="font-semibold" isPiece />}
            >
              {piecesIn(group)}
            </Zone>
          ))}
        </div>
      </div>
    </DragArea>
  );
}

/** A place items can be dropped on. While an item is selected, one button covers the whole zone. */
function Zone({
  id,
  header,
  onPress,
  pressLabel = "Put the item back",
  className,
  children,
}: {
  id: string | number;
  header: ReactNode;
  onPress?: () => void;
  pressLabel?: string;
  className?: string;
  children: ReactNode;
}) {
  const { ref, isDropTarget } = useDroppable({ id });
  return (
    <div
      ref={ref}
      className={cn(
        "relative rounded-xl p-3 transition-colors",
        className,
        onPress && "hover:bg-muted/50",
        isDropTarget && "border-foreground bg-muted/60",
      )}
    >
      <div className="mb-2.5">{header}</div>
      <div className="flex flex-wrap gap-2 empty:hidden">{children}</div>
      {onPress && (
        <button
          type="button"
          onClick={onPress}
          aria-label={pressLabel}
          className="absolute inset-0 rounded-xl border-2 border-dashed border-foreground/50 outline-none focus-visible:ring-3 focus-visible:ring-ring"
        />
      )}
    </div>
  );
}

function Piece({
  index,
  isSelected,
  correct,
  onPress,
  children,
}: {
  index: number;
  isSelected: boolean;
  correct?: boolean;
  onPress(): void;
  children: ReactNode;
}) {
  const isLocked = correct !== undefined;
  const { ref, isDragging } = useDraggable({ id: index, disabled: isLocked });
  return (
    <button
      ref={ref}
      type="button"
      disabled={isLocked}
      aria-pressed={isSelected}
      onClick={onPress}
      className={cn(
        pieceClasses,
        "flex min-h-11 max-w-full items-center gap-2 px-3.5 py-1.5 text-start leading-snug",
        !isLocked && "cursor-grab",
        isDragging && "cursor-grabbing",
        isSelected && "border-foreground bg-muted ring-2 ring-foreground",
        isLocked && markedBox(correct),
      )}
    >
      <span className="min-w-0">{children}</span>
      {isLocked && <Mark correct={correct} className="size-4" />}
    </button>
  );
}
