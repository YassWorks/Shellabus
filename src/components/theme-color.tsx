"use client";

import { useEffect } from "react";
import { tokenAsHex } from "./theme-tokens";

/** Paints the phone's status bar and browser chrome in the page background. */
export function ThemeColor() {
  useEffect(() => {
    const meta = document.createElement("meta");
    meta.name = "theme-color";
    meta.content = tokenAsHex("--background");
    document.head.append(meta);
    return () => meta.remove();
  }, []);
  return null;
}
