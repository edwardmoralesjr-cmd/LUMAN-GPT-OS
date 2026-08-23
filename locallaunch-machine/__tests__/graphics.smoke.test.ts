import { describe, it, expect } from "vitest";
import { renderGraphic } from "@/lib/graphics/render";

describe("renderGraphic", () => {
  it("renders a color_block square PNG without a logo or photo", async () => {
    const png = await renderGraphic(
      "graphic_square",
      "color_block",
      {
        businessName: "Greenway Lawn & Landscape",
        primaryColor: "#0d9488",
        secondaryColor: "#134e4a",
        accentColor: "#f59e0b",
      },
      { headline: "20% Off Fall Cleanups This Week Only", cta: "Book Now" }
    );

    expect(png).toBeInstanceOf(Buffer);
    // PNG magic bytes.
    expect(png.subarray(0, 8).toString("hex")).toBe("89504e470d0a1a0a");
    expect(png.length).toBeGreaterThan(1000);
  });

  it("renders a photo_overlay story graphic and falls back cleanly without a photo", async () => {
    const png = await renderGraphic(
      "graphic_story",
      "photo_overlay",
      {
        businessName: "Greenway Lawn & Landscape",
        primaryColor: "#0d9488",
        secondaryColor: "#134e4a",
        accentColor: "#f59e0b",
      },
      { headline: "Book your spring cleanup", cta: "Get a Quote", eyebrow: "Limited spots" }
    );

    expect(png.subarray(0, 8).toString("hex")).toBe("89504e470d0a1a0a");
  });
});
