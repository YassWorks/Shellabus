"use client";

import { isSortable, useSortable } from "@dnd-kit/react/sortable";
import { cn } from "cn";
import { ArrowDown, ArrowUp, GripVertical } from "lucide-react";
import { useRef, useState, type ReactNode } from "react";
import { Markdown } from "@/components/content/markdown";
import { Button } from "@/components/ui/button";
import type { QuestionProps } from "../component";
import { CheckedRow, DragArea } from "../parts";
import { startingOrder, type OrderAnswer, type OrderQuestion } from "./definition";

export function Order(props: QuestionProps<OrderQuestion, OrderAnswer>) {
  return props.grade ? <CheckedOrder {...props} /> : <OpenOrder {...props} />;
}

function OpenOrder({
  question,
  answer,
  onAnswer,
  seed,
}: QuestionProps<OrderQuestion, OrderAnswer>) {
  const list = useRef<HTMLOListElement>(null);
  const [announcement, setAnnouncement] = useState("");
  const order = answer ?? startingOrder(question, seed);

  const move = (from: number, to: number) => {
    const next = [...order];
    next.splice(to, 0, ...next.splice(from, 1));
    onAnswer(next);
  };

  /** Moves an item one step and keeps the focus on it, so the button can be pressed again. */
  const step = (from: number, direction: -1 | 1) => {
    const to = from + direction;
    const item = order[from]!;
    move(from, to);
    setAnnouncement(`Moved to position ${to + 1} of ${order.length}`);
    requestAnimationFrame(() => {
      const buttons = list.current?.querySelectorAll<HTMLButtonElement>(
        `[data-item="${item}"] button`,
      );
      const [up, down] = buttons ?? [];
      const wanted = direction < 0 ? up : down;
      (wanted?.disabled ? (wanted === up ? down : up) : wanted)?.focus();
    });
  };

  return (
    <DragArea
      onDragEnd={({ canceled, operation: { source } }) => {
        if (canceled || !isSortable(source)) return;
        if (source.initialIndex !== source.index) move(source.initialIndex, source.index);
      }}
    >
      <p className="mb-3 text-base text-muted-foreground">
        Drag the items into order, or use the arrows
      </p>
      <ol ref={list} className="flex flex-col gap-2.5">
        {order.map((item, position) => (
          <Item
            key={item}
            item={item}
            position={position}
            controls={
              <span className="flex shrink-0">
                <Button
                  variant="ghost"
                  size="icon-lg"
                  disabled={position === 0}
                  aria-label={`Move up: ${question.items[item]}`}
                  onClick={() => step(position, -1)}
                >
                  <ArrowUp />
                </Button>
                <Button
                  variant="ghost"
                  size="icon-lg"
                  disabled={position === order.length - 1}
                  aria-label={`Move down: ${question.items[item]}`}
                  onClick={() => step(position, 1)}
                >
                  <ArrowDown />
                </Button>
              </span>
            }
          >
            <Markdown source={question.items[item]!} isPiece />
          </Item>
        ))}
      </ol>
      <p className="sr-only" aria-live="polite">
        {announcement}
      </p>
    </DragArea>
  );
}

function Item({
  item,
  position,
  controls,
  children,
}: {
  item: number;
  position: number;
  controls: ReactNode;
  children: ReactNode;
}) {
  const { ref, isDragging } = useSortable({ id: item, index: position });
  return (
    <li
      ref={ref}
      data-item={item}
      className={cn(
        "flex min-h-13 cursor-grab touch-pan-y items-center gap-2 rounded-lg border border-input bg-card py-1 ps-2 pe-1 select-none",
        isDragging && "z-10 cursor-grabbing border-foreground bg-muted shadow-lg",
      )}
    >
      <GripVertical className="size-5 shrink-0 text-muted-foreground" aria-hidden />
      <span className="min-w-0 flex-1 py-1.5 leading-snug">{children}</span>
      {controls}
    </li>
  );
}

/** The items in the correct order, each with the place the learner gave it. */
function CheckedOrder({ question, answer, grade }: QuestionProps<OrderQuestion, OrderAnswer>) {
  return (
    <>
      <p className="mb-3 text-base text-muted-foreground">The correct order</p>
      <ol className="flex flex-col gap-2.5">
        {question.items.map((item, position) => (
          <CheckedRow
            key={position}
            correct={grade!.parts[position]!}
            note={`You put this at ${answer!.indexOf(position) + 1}`}
          >
            <span className="w-5 shrink-0 text-muted-foreground tabular-nums">{position + 1}</span>
            <Markdown source={item} className="min-w-0 flex-1 leading-snug" />
          </CheckedRow>
        ))}
      </ol>
    </>
  );
}
