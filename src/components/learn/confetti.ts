import { tokenAsHex } from "@/components/theme-tokens";

const COLORS = ["--success", "--warning", "--foreground", "--code-function"];
const COURSE_ROUNDS = 4;

/**
 * Throws confetti in the theme's colors and returns a function that clears it. Learners who prefer
 * less motion get none.
 */
export function throwConfetti(size: "chapter" | "course"): (() => void) | undefined {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return undefined;
  const timers: number[] = [];
  let isOver = false;
  let reset = () => {};

  void import("canvas-confetti").then(({ default: confetti }) => {
    if (isOver) return;
    reset = () => confetti.reset();
    const shared = { colors: COLORS.map(tokenAsHex), zIndex: 60 };
    if (size === "chapter") {
      const origin = { y: 0.6 };
      void confetti({ ...shared, particleCount: 110, spread: 75, startVelocity: 42, origin });
      return;
    }
    const fromBothSides = () => {
      const side = { ...shared, particleCount: 70, spread: 65 };
      void confetti({ ...side, angle: 60, origin: { x: 0, y: 0.75 } });
      void confetti({ ...side, angle: 120, origin: { x: 1, y: 0.75 } });
    };
    for (let round = 0; round < COURSE_ROUNDS; round++) {
      timers.push(window.setTimeout(fromBothSides, round * 350));
    }
  });

  return () => {
    isOver = true;
    timers.forEach(clearTimeout);
    reset();
  };
}
