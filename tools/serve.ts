/** Serves the built site from `out/` with the headers of `vercel.json`. Run with `pnpm start`. */
import { readFile } from "node:fs/promises";
import { createServer } from "node:http";
import { extname, join, resolve, sep } from "node:path";
import vercel from "../vercel.json" with { type: "json" };

const root = resolve(import.meta.dirname, "../out");
const port = Number(process.env.PORT ?? 3000);
const headers = Object.fromEntries(
  vercel.headers[0]!.headers.map(({ key, value }) => [key, value]),
);

const TYPES: Record<string, string> = {
  ".css": "text/css",
  ".html": "text/html; charset=utf-8",
  ".ico": "image/x-icon",
  ".js": "text/javascript",
  ".json": "application/json",
  ".svg": "image/svg+xml",
  ".txt": "text/plain; charset=utf-8",
  ".woff2": "font/woff2",
  ".zip": "application/zip",
};

/**
 * `/learn` is stored as `learn.html`. On Windows, Next.js writes the page data that browsers request
 * as `__next.learn.__PAGE__.txt` to `__next.learn/__PAGE__.txt`.
 */
async function find(pathname: string): Promise<{ file: string; body: Buffer } | undefined> {
  const path = resolve(root, `.${pathname}`);
  if (path !== root && !path.startsWith(root + sep)) return undefined;
  const candidates =
    path === root
      ? [join(root, "index.html")]
      : [path, `${path}.html`, path.replace(/\.(__PAGE__\.txt)$/, `${sep}$1`)];
  for (const file of candidates) {
    const body = await readFile(file).catch(() => undefined);
    if (body) return { file, body };
  }
  return undefined;
}

const server = createServer(async (request, response) => {
  const { pathname } = new URL(request.url ?? "/", "http://localhost");
  const found = await find(decodeURIComponent(pathname));
  const { file, body } = found ?? (await find("/404"))!;
  response.writeHead(found ? 200 : 404, {
    ...headers,
    "Content-Type": TYPES[extname(file)] ?? "application/octet-stream",
  });
  response.end(body);
});

server.listen(port, () => console.log(`http://localhost:${port}`));
