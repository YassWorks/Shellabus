"use client";

import { Feedback } from "@dnd-kit/dom";
import { useDraggable } from "@dnd-kit/react";
import { cn } from "cn";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { Markdown } from "@/components/content/markdown";
import type { QuestionProps } from "../component";
import { CheckedRow, DragArea, pieceClasses } from "../parts";
import { rightItems, rightOrder, type MatchAnswer, type MatchQuestion } from "./definition";

type Side = "left" | "right";
interface Selection {
  side: Side;
  index: number;
}

/** A line being drawn: where it ends on the board, and the right item under the pointer. */
interface Drag {
  left: number;
  x: number;
  y: number;
  over?: number;
}

/** The library finds no drop targets for an item that stays in place, so this asks the page. */
function rightItemAt(x: number, y: number): number | undefined {
  const item = document.elementFromPoint(x, y)?.closest<HTMLElement>("[data-right]");
  return item ? Number(item.dataset.right) : undefined;
}

export function Match(props: QuestionProps<MatchQuestion, MatchAnswer>) {
  return props.grade ? <CheckedMatch {...props} /> : <OpenMatch {...props} />;
}

function OpenMatch({
  question,
  answer,
  onAnswer,
  seed,
}: QuestionProps<MatchQuestion, MatchAnswer>) {
  const board = useRef<HTMLDivElement>(null);
  const [selected, setSelected] = useState<Selection>();
  const [drag, setDrag] = useState<Drag>();
  const rights = rightItems(question);
  const lines = useLines(board, answer, drag);

  /** Links two items. Linking the same two again removes the link. */
  const link = (left: number, right: number) => {
    const isLinked = answer[left] === right;
    onAnswer(
      answer.map((current, i) => {
        if (i === left) return isLinked ? null : right;
        return current === right ? null : current;
      }),
    );
    setSelected(undefined);
  };

  const press = (side: Side, index: number) => {
    if (!selected || selected.side === side) {
      setSelected(selected?.index === index ? undefined : { side, index });
    } else {
      link(side === "left" ? index : selected.index, side === "right" ? index : selected.index);
    }
  };

  const isSelected = (side: Side, index: number) =>
    selected?.side === side && selected.index === index;

  return (
    <DragArea
      onDragMove={({ operation }) => {
        const { x, y } = operation.position.current;
        const box = board.current!.getBoundingClientRect();
        const left = Number(operation.source?.id);
        setDrag({ left, x: x - box.x, y: y - box.y, over: rightItemAt(x, y) });
      }}
      onDragEnd={({ canceled, operation: { source }, nativeEvent }) => {
        setDrag(undefined);
        if (canceled || !source || !(nativeEvent instanceof PointerEvent)) return;
        // The position in `operation` can be a frame old, which misses the item on a quick drop.
        const right = rightItemAt(nativeEvent.clientX, nativeEvent.clientY);
        if (right === undefined) return;
        const left = Number(source.id);
        if (answer[left] !== right) link(left, right);
      }}
    >
      <p className="mb-3 text-base text-muted-foreground">
        Press one item on each side to link them, or drag a line across
      </p>
      <div ref={board} className="relative grid grid-cols-[1fr_1fr] gap-x-10 sm:gap-x-20">
        <ul className="flex flex-col gap-2.5">
          {question.pairs.map(({ left }, index) => {
            const right = answer[index];
            return (
              <li key={index}>
                <LeftItem
                  index={index}
                  isSelected={isSelected("left", index)}
                  status={right == null ? "not linked" : `linked to ${rights[right]}`}
                  onPress={() => press("left", index)}
                >
                  <Markdown source={left} isPiece />
                </LeftItem>
              </li>
            );
          })}
        </ul>
        <ul className="flex flex-col gap-2.5">
          {rightOrder(question, seed).map((index) => (
            <li key={index}>
              <RightItem
                index={index}
                isSelected={isSelected("right", index)}
                isDropTarget={drag?.over === index}
                isLinked={answer.includes(index)}
                onPress={() => press("right", index)}
              >
                <Markdown source={rights[index]!} isPiece />
              </RightItem>
            </li>
          ))}
        </ul>
        <svg
          aria-hidden
          className="pointer-events-none absolute inset-0 size-full overflow-visible"
        >
          {lines.map(({ left, path }) => (
            <path
              key={left}
              d={path}
              fill="none"
              strokeWidth={2.5}
              strokeLinecap="round"
              className="stroke-foreground"
            />
          ))}
        </svg>
      </div>
    </DragArea>
  );
}

/** The correct pairs, each with the item the learner linked when it was another one. */
function CheckedMatch({ question, answer, grade }: QuestionProps<MatchQuestion, MatchAnswer>) {
  const rights = rightItems(question);
  return (
    <>
      <p className="mb-3 text-base text-muted-foreground">The correct links</p>
      <ul className="flex flex-col gap-2.5">
        {question.pairs.map(({ left, right }, index) => (
          <CheckedRow
            key={index}
            correct={grade!.parts[index]!}
            note={
              <div className="flex gap-1.5">
                <span className="shrink-0">You linked</span>
                <Markdown source={rights[answer[index]!]!} className="min-w-0 leading-normal" />
              </div>
            }
          >
            <Markdown source={left} className="min-w-0 basis-2/5 leading-snug font-medium" />
            <Markdown source={right} className="min-w-0 basis-3/5 leading-snug" />
          </CheckedRow>
        ))}
      </ul>
    </>
  );
}

const ITEM = "flex min-h-12 w-full items-center gap-2 px-3 py-2 text-start leading-snug sm:px-4";

function LeftItem({
  index,
  isSelected,
  status,
  onPress,
  children,
}: {
  index: number;
  isSelected: boolean;
  status: string;
  onPress(): void;
  children: ReactNode;
}) {
  const { ref } = useDraggable({
    id: index,
    // Only the line follows the pointer. The item itself stays in place.
    plugins: [Feedback.configure({ feedback: "none" })],
  });
  return (
    <button
      ref={ref}
      type="button"
      data-left={index}
      aria-pressed={isSelected}
      onClick={onPress}
      className={cn(pieceClasses, ITEM, isSelected && "border-foreground bg-muted")}
    >
      <span className="min-w-0 flex-1">{children}</span>
      <span className="sr-only">, {status}</span>
    </button>
  );
}

function RightItem({
  index,
  isSelected,
  isDropTarget,
  isLinked,
  onPress,
  children,
}: {
  index: number;
  isSelected: boolean;
  isDropTarget: boolean;
  isLinked: boolean;
  onPress(): void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      data-right={index}
      aria-pressed={isSelected}
      onClick={onPress}
      className={cn(
        pieceClasses,
        ITEM,
        (isSelected || isDropTarget) && "border-foreground bg-muted",
      )}
    >
      <span className="min-w-0 flex-1">{children}</span>
      {isLinked && <span className="sr-only">, linked</span>}
    </button>
  );
}

interface Line {
  left: number;
  path: string;
}

/** Curves between linked items, kept in place when the layout changes. */
function useLines(
  board: React.RefObject<HTMLDivElement | null>,
  answer: MatchAnswer,
  drag: Drag | undefined,
): Line[] {
  const [lines, setLines] = useState<Line[]>([]);

  useEffect(() => {
    const root = board.current!;
    const measure = () => {
      const origin = root.getBoundingClientRect();
      const boxOf = (selector: string) => root.querySelector(selector)!.getBoundingClientRect();
      const draw = (left: number, end: { x: number; y: number } | DOMRect): Line => {
        const from = boxOf(`[data-left="${left}"]`);
        const isRight = "width" in end;
        const target = isRight
          ? {
              x: (from.x < end.x ? end.left : end.right) - origin.x,
              y: end.top + end.height / 2 - origin.y,
            }
          : end;
        const forward = from.left + from.width / 2 - origin.x < target.x;
        const start = {
          x: (forward ? from.right : from.left) - origin.x,
          y: from.top + from.height / 2 - origin.y,
        };
        const middle = (start.x + target.x) / 2;
        return {
          left,
          path: `M${start.x} ${start.y}C${middle} ${start.y} ${middle} ${target.y} ${target.x} ${target.y}`,
        };
      };
      setLines([
        ...answer.flatMap((right, left) =>
          right === null || left === drag?.left
            ? []
            : [draw(left, boxOf(`[data-right="${right}"]`))],
        ),
        ...(drag ? [draw(drag.left, drag)] : []),
      ]);
    };
    // The observer also reports once right away, which draws the first lines.
    const observer = new ResizeObserver(measure);
    observer.observe(root);
    return () => observer.disconnect();
  }, [board, answer, drag]);

  return lines;
}
