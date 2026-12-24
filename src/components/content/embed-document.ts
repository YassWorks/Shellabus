/** Blocks every way out: no network, no other files, no forms, no navigation of the base URL. */
const POLICY =
  "default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data:; font-src data:; base-uri 'none'; form-action 'none'";

/** Video call connections are the one kind of traffic the policy does not cover. */
const NO_CALLS = `for (const name of ["RTCPeerConnection", "webkitRTCPeerConnection"]) delete window[name];`;

/** Tells the app how tall the content is. */
const REPORT_HEIGHT = `(() => {
  const report = () => parent.postMessage({ embedHeight: document.documentElement.offsetHeight }, "*");
  new ResizeObserver(report).observe(document.documentElement);
  addEventListener("load", report);
})();`;

const BASE_STYLES = `body { margin: 0; background: transparent; color: var(--foreground); font: 16px/1.5 var(--font-sans); }
*, ::before, ::after { box-sizing: border-box; }
button, input, select, textarea { font: inherit; }
:focus-visible { outline: 2px solid var(--primary); outline-offset: 2px; }`;

/** A file that uses the app's variables wants to match the app. Any other file is left as it is. */
export const isThemed = (html: string) => /var\(\s*--/.test(html);

/**
 * The document for an embed's `srcdoc`. The policy comes first, so it applies to everything the
 * file contains. Browsers merge the file's own `<html>`, `<head>` and `<body>` into this one.
 */
export function embedDocument(html: string, tokens: Record<string, string>): string {
  const variables = Object.entries(tokens)
    .map(([name, value]) => `${name}: ${value};`)
    .join(" ");
  const theme = isThemed(html)
    ? `<style>:root { color-scheme: dark; ${variables} } ${BASE_STYLES}</style>`
    : "";
  return [
    "<!doctype html>",
    `<meta http-equiv="Content-Security-Policy" content="${POLICY}">`,
    '<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">',
    theme,
    `<script>${NO_CALLS} ${REPORT_HEIGHT}</script>`,
    html.replace(/^\uFEFF?\s*<!doctype[^>]*>/i, ""),
  ].join("");
}
