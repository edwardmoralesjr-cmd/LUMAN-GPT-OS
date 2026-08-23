export const GRAPHIC_DIMENSIONS = {
  graphic_square: { width: 1080, height: 1080, label: "Square social graphic" },
  graphic_portrait: { width: 1080, height: 1350, label: "Portrait social graphic" },
  graphic_story: { width: 1080, height: 1920, label: "Story / Reel graphic" },
} as const;

export type GraphicKind = keyof typeof GRAPHIC_DIMENSIONS;
