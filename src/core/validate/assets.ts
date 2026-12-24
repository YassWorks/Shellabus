import { closest } from "../suggest";
import type { Report } from "./report";

/** Media types of the files a course may show. */
export const IMAGE_TYPES: Record<string, string> = {
  png: "image/png",
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  gif: "image/gif",
  webp: "image/webp",
  avif: "image/avif",
  svg: "image/svg+xml",
};

export const extensionOf = (path: string) => path.split(".").at(-1)!.toLowerCase();

/** The course path a markdown URL points at. Markdown writes spaces as `%20`. */
export function assetPath(url: string): string {
  try {
    return decodeURIComponent(url).normalize("NFC");
  } catch {
    return url.normalize("NFC");
  }
}

/** Checks one reference to a file in the course and marks the file as used. */
export function checkAsset(
  report: Report,
  url: string,
  kind: "image" | "html",
  where: { file: string; line?: number },
) {
  const path = assetPath(url);
  if (/^([a-z][a-z0-9+.-]*:|\/\/)/i.test(path)) {
    report.add(
      "error",
      "remote-media",
      where,
      `\`${url}\` is not part of the course, and courses must work offline.`,
      "Save the file in `assets/` and use that path.",
    );
    return;
  }
  if (!report.files.has(path)) {
    const candidates = [...report.files].filter((file) => file.startsWith("assets/"));
    const name = path.split("/").at(-1);
    const match =
      candidates.find((file) => file.split("/").at(-1) === name) ?? closest(path, candidates);
    report.add(
      "error",
      "missing-asset",
      where,
      `The file \`${url}\` does not exist.`,
      match
        ? `Did you mean \`${match}\`?`
        : "Add it to `assets/`. Paths start at the course root, such as `assets/packet.png`.",
    );
    return;
  }
  if (!path.startsWith("assets/")) {
    report.add(
      "error",
      "asset-outside-assets",
      where,
      `The file \`${url}\` is not in the \`assets/\` folder, so the app cannot show it.`,
      `Move it to \`assets/${path.split("/").at(-1)}\` and use that path.`,
    );
    return;
  }
  report.usedAssets.add(path);
  const fits =
    kind === "html" ? /^html?$/.test(extensionOf(path)) : extensionOf(path) in IMAGE_TYPES;
  if (!fits) {
    report.add(
      "error",
      "wrong-asset-type",
      where,
      `\`${url}\` cannot be shown as ${kind === "html" ? "an HTML embed" : "an image"}.`,
      kind === "html"
        ? "Point `src` at an `.html` file."
        : `Use one of: ${Object.keys(IMAGE_TYPES).join(", ")}.`,
    );
  }
}

const RESOURCE_ATTRIBUTE =
  /<([a-z][a-z0-9-]*)\b[^>]*?\s(src|srcset|href|xlink:href|poster|data|action)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/gi;
const STYLE_URL = /url\(\s*["']?(?!["']?\s*(?:data:|#))([^"')\s]+)|@import\s+["']([^"']+)/gi;
const NETWORK_CALL =
  /\b(fetch|importScripts|XMLHttpRequest|WebSocket|EventSource|sendBeacon)\s*\(|\bimport\s*\(\s*["'][^"']+["']|(?<=(?:^|[;>])[ \t]*)(?:import|export)\b[^"'`;=()<>]*["'][^"']+["']/gm;
const STORAGE = /\b(localStorage|sessionStorage|indexedDB|document\.cookie)\b/g;

/** The file with the inside of its scripts blanked out, so that `i<n` does not look like a tag. */
const withoutScripts = (source: string) =>
  source.replace(
    /(<script\b[^>]*>)([\s\S]*?)(?=<\/script)/gi,
    (_, tag: string, code: string) => tag + code.replace(/[^\n]/g, " "),
  );

/** Embeds run without network, storage or access to other files, so anything outside is reported. */
export function checkHtmlFile(report: Report, file: string, source: string) {
  const at = (index: number) => ({ file, line: source.slice(0, index).split("\n").length });

  for (const match of withoutScripts(source).matchAll(RESOURCE_ATTRIBUTE)) {
    const [, tag = "", attribute = ""] = match;
    const value = (match[3] ?? match[4] ?? match[5] ?? "").trim();
    if (value === "" || /^(data:|#)/i.test(value)) continue;
    const isLink = tag.toLowerCase() === "a";
    report.add(
      "warning",
      "embed-external",
      at(match.index),
      isLink
        ? `The link to \`${value}\` does nothing, because embeds cannot open pages.`
        : `\`${attribute}="${value}"\` points outside this file, and embeds cannot load anything.`,
      isLink
        ? "Put the link in the lesson text."
        : "Write scripts and styles inline, and images as `data:` URIs or inline SVG.",
    );
  }
  for (const match of source.matchAll(STYLE_URL)) {
    report.add(
      "warning",
      "embed-external",
      at(match.index),
      `The style loads \`${match[1] ?? match[2]}\`, and embeds cannot load anything.`,
      "Use a `data:` URI or remove it.",
    );
  }
  for (const match of source.matchAll(NETWORK_CALL)) {
    report.add(
      "warning",
      "embed-external",
      at(match.index),
      `\`${(match[1] ?? match[0]).trim()}\` needs the network, which embeds do not have.`,
      "Put the data in this file.",
    );
  }
  for (const match of source.matchAll(STORAGE)) {
    report.add(
      "warning",
      "embed-storage",
      at(match.index),
      `\`${match[1]}\` throws an error inside an embed.`,
      "Keep the state in a variable.",
    );
  }
}
