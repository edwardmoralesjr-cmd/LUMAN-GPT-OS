import "server-only";
import path from "node:path";
import { GlobalFonts } from "@napi-rs/canvas";

let registered = false;

/**
 * Registers bundled font files so graphics render identically regardless
 * of what fonts (if any) happen to be installed on the host OS — critical
 * for a serverless deploy target where we can't assume system fonts.
 */
export function ensureFontsRegistered() {
  if (registered) return;

  const fontsDir = path.join(process.cwd(), "assets", "fonts");
  GlobalFonts.registerFromPath(path.join(fontsDir, "Inter-Regular.woff2"), "Inter");
  GlobalFonts.registerFromPath(path.join(fontsDir, "Inter-Bold.woff2"), "Inter Bold");

  registered = true;
}

export const FONT_REGULAR = "Inter";
export const FONT_BOLD = "Inter Bold";
