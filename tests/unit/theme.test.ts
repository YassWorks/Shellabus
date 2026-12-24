import { globSync, readFileSync } from "node:fs";
import { expect, test } from "vitest";

const RAW_COLOR = /#[0-9a-f]{3,8}\b|\b(?:rgba?|hsla?|oklch|oklab|lab|lch)\(/i;
const PALETTE_CLASS =
  /\b(?:bg|text|border|ring|fill|stroke|from|via|to|outline|shadow|decoration)-(?:black|white|(?:slate|gray|zinc|neutral|stone|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose)-\d+)\b/;
const COMMENT = /\/\*[\s\S]*?\*\/|(?<!:)\/\/.*$/gm;

test("colors come from the theme file only", () => {
  const files = globSync("src/**/*.{ts,tsx,css}").filter(
    (file) => !/components[\\/]ui[\\/]|theme\.css$/.test(file),
  );
  expect(files.length).toBeGreaterThan(50);
  const found = files.flatMap((file) =>
    readFileSync(file, "utf8")
      .replace(COMMENT, "")
      .split("\n")
      .filter((line) => RAW_COLOR.test(line) || PALETTE_CLASS.test(line))
      .map((line) => `${file}: ${line.trim()}`),
  );
  expect(found).toEqual([]);
});
