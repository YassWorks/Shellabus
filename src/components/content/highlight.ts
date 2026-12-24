import {
  createCssVariablesTheme,
  createHighlighterCore,
  type HighlighterCore,
  type ThemedToken,
} from "shiki/core";
import { createJavaScriptRegexEngine } from "shiki/engine/javascript";
import { bundledLanguages, type BundledLanguage } from "shiki/langs";

const theme = createCssVariablesTheme({ name: "app", variablePrefix: "--shiki-" });
let highlighter: Promise<HighlighterCore> | undefined;

/** Highlighted lines, or undefined when the language is unknown. */
export async function highlight(
  code: string,
  language: string,
): Promise<ThemedToken[][] | undefined> {
  const name = language.toLowerCase();
  if (!Object.hasOwn(bundledLanguages, name)) return undefined;
  highlighter ??= createHighlighterCore({
    themes: [theme],
    langs: [],
    engine: createJavaScriptRegexEngine({ forgiving: true }),
  });
  const instance = await highlighter;
  await instance.loadLanguage(bundledLanguages[name as BundledLanguage]);
  return instance.codeToTokensBase(code, { lang: name, theme: "app" });
}
