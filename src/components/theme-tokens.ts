/** Any CSS color as `#rrggbb`, for libraries and browser features that cannot read `oklch()`. */
export function toHex(color: string, backdrop?: string): string {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 1;
  const context = canvas.getContext("2d", { willReadFrequently: true })!;
  for (const layer of backdrop ? [backdrop, color] : [color]) {
    context.fillStyle = layer;
    context.fillRect(0, 0, 1, 1);
  }
  const [red, green, blue] = context.getImageData(0, 0, 1, 1).data;
  return `#${[red, green, blue].map((channel) => channel!.toString(16).padStart(2, "0")).join("")}`;
}

/** The current value of a theme token, such as `--background`. */
export function readToken(name: string): string {
  return getComputedStyle(document.documentElement).getPropertyValue(name).trim();
}

/** A theme color as hex. Translucent tokens are flattened onto the page background. */
export function tokenAsHex(name: string): string {
  return toHex(readToken(name), readToken("--background"));
}
