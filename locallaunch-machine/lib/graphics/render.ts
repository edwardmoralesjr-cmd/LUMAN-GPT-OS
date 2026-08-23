import "server-only";
import { createCanvas, loadImage, type SKRSContext2D, type Image } from "@napi-rs/canvas";
import { ensureFontsRegistered, FONT_REGULAR, FONT_BOLD } from "@/lib/graphics/fonts";
import { GRAPHIC_DIMENSIONS, type GraphicKind } from "@/lib/graphics/dimensions";

export interface GraphicBrand {
  businessName: string;
  primaryColor: string;
  secondaryColor: string;
  accentColor: string;
  logoBuffer?: Buffer | null;
  photoBuffer?: Buffer | null;
}

export interface GraphicContent {
  headline: string;
  cta: string;
  eyebrow?: string;
}

export type GraphicTemplate = "color_block" | "photo_overlay";

function wrapText(ctx: SKRSContext2D, text: string, maxWidth: number): string[] {
  const words = text.split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let current = "";

  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (ctx.measureText(candidate).width > maxWidth && current) {
      lines.push(current);
      current = word;
    } else {
      current = candidate;
    }
  }
  if (current) lines.push(current);
  return lines;
}

/** Finds the largest font size (down to minSize) at which `text` wraps to at most maxLines within maxWidth. */
function fitHeadline(
  ctx: SKRSContext2D,
  text: string,
  maxWidth: number,
  maxLines: number,
  startSize: number,
  minSize: number
): { size: number; lines: string[] } {
  for (let size = startSize; size >= minSize; size -= 4) {
    ctx.font = `700 ${size}px "${FONT_BOLD}"`;
    const lines = wrapText(ctx, text, maxWidth);
    if (lines.length <= maxLines) {
      return { size, lines };
    }
  }
  ctx.font = `700 ${minSize}px "${FONT_BOLD}"`;
  return { size: minSize, lines: wrapText(ctx, text, maxWidth).slice(0, maxLines) };
}

function drawLogo(ctx: SKRSContext2D, image: Image, x: number, y: number, maxWidth: number, maxHeight: number) {
  // Preserve aspect ratio — never stretch a logo.
  const scale = Math.min(maxWidth / image.width, maxHeight / image.height, 1);
  const w = image.width * scale;
  const h = image.height * scale;
  ctx.drawImage(image, x, y, w, h);
  return { width: w, height: h };
}

function roundedRect(ctx: SKRSContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

async function renderColorBlock(
  kind: GraphicKind,
  brand: GraphicBrand,
  content: GraphicContent
): Promise<Buffer> {
  const { width, height } = GRAPHIC_DIMENSIONS[kind];
  const canvas = createCanvas(width, height);
  const ctx = canvas.getContext("2d");
  const pad = Math.round(width * 0.08);

  // Background: diagonal-ish two-tone brand block.
  ctx.fillStyle = brand.primaryColor;
  ctx.fillRect(0, 0, width, height);
  ctx.fillStyle = brand.secondaryColor;
  ctx.beginPath();
  ctx.moveTo(0, height * 0.62);
  ctx.lineTo(width, height * 0.5);
  ctx.lineTo(width, height);
  ctx.lineTo(0, height);
  ctx.closePath();
  ctx.fill();

  let cursorY = pad;

  if (brand.logoBuffer) {
    try {
      const logo = await loadImage(brand.logoBuffer);
      const { height: logoH } = drawLogo(ctx, logo, pad, cursorY, width * 0.32, height * 0.12);
      cursorY += logoH + pad * 0.6;
    } catch {
      // Corrupt/unsupported logo file — skip it rather than fail the whole graphic.
    }
  }

  if (content.eyebrow) {
    ctx.font = `600 ${Math.round(width * 0.032)}px "${FONT_REGULAR}"`;
    ctx.fillStyle = "rgba(255,255,255,0.85)";
    ctx.fillText(content.eyebrow.toUpperCase(), pad, cursorY + width * 0.032);
    cursorY += width * 0.06;
  }

  ctx.fillStyle = "#ffffff";
  const { lines, size } = fitHeadline(
    ctx,
    content.headline,
    width - pad * 2,
    kind === "graphic_square" ? 4 : 6,
    Math.round(width * 0.09),
    Math.round(width * 0.045)
  );
  ctx.font = `700 ${size}px "${FONT_BOLD}"`;
  const lineHeight = size * 1.18;
  let headlineY = Math.max(cursorY + size, height * 0.42);
  for (const line of lines) {
    ctx.fillText(line, pad, headlineY);
    headlineY += lineHeight;
  }

  // CTA pill, bottom-left.
  ctx.font = `700 ${Math.round(width * 0.034)}px "${FONT_BOLD}"`;
  const ctaText = content.cta.toUpperCase();
  const ctaMetrics = ctx.measureText(ctaText);
  const ctaPadX = width * 0.045;
  const ctaHeight = width * 0.08;
  const ctaWidth = ctaMetrics.width + ctaPadX * 2;
  const ctaY = height - pad - ctaHeight;
  ctx.fillStyle = brand.accentColor;
  roundedRect(ctx, pad, ctaY, ctaWidth, ctaHeight, ctaHeight / 2);
  ctx.fill();
  ctx.fillStyle = "#111111";
  ctx.textBaseline = "middle";
  ctx.fillText(ctaText, pad + ctaPadX, ctaY + ctaHeight / 2 + 2);
  ctx.textBaseline = "alphabetic";

  // Business name, small, bottom-right.
  ctx.font = `600 ${Math.round(width * 0.026)}px "${FONT_REGULAR}"`;
  ctx.fillStyle = "rgba(255,255,255,0.85)";
  const nameWidth = ctx.measureText(brand.businessName).width;
  ctx.fillText(brand.businessName, width - pad - nameWidth, height - pad + 4);

  return canvas.toBuffer("image/png");
}

async function renderPhotoOverlay(
  kind: GraphicKind,
  brand: GraphicBrand,
  content: GraphicContent
): Promise<Buffer> {
  const { width, height } = GRAPHIC_DIMENSIONS[kind];
  const canvas = createCanvas(width, height);
  const ctx = canvas.getContext("2d");
  const pad = Math.round(width * 0.08);

  if (brand.photoBuffer) {
    try {
      const photo = await loadImage(brand.photoBuffer);
      // Cover-fit the photo without distortion.
      const scale = Math.max(width / photo.width, height / photo.height);
      const drawW = photo.width * scale;
      const drawH = photo.height * scale;
      ctx.drawImage(photo, (width - drawW) / 2, (height - drawH) / 2, drawW, drawH);
    } catch {
      ctx.fillStyle = brand.primaryColor;
      ctx.fillRect(0, 0, width, height);
    }
  } else {
    ctx.fillStyle = brand.primaryColor;
    ctx.fillRect(0, 0, width, height);
  }

  // Gradient scrim so white text stays legible over any photo.
  const gradient = ctx.createLinearGradient(0, height * 0.35, 0, height);
  gradient.addColorStop(0, "rgba(4,10,10,0)");
  gradient.addColorStop(1, "rgba(4,10,10,0.85)");
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, width, height);

  if (brand.logoBuffer) {
    try {
      const logo = await loadImage(brand.logoBuffer);
      drawLogo(ctx, logo, pad, pad, width * 0.3, height * 0.1);
    } catch {
      // ignore
    }
  }

  ctx.fillStyle = "#ffffff";
  const { lines, size } = fitHeadline(
    ctx,
    content.headline,
    width - pad * 2,
    kind === "graphic_square" ? 4 : 6,
    Math.round(width * 0.085),
    Math.round(width * 0.045)
  );
  ctx.font = `700 ${size}px "${FONT_BOLD}"`;
  const lineHeight = size * 1.18;
  const blockHeight = lines.length * lineHeight;
  let headlineY = height - pad - width * 0.14 - blockHeight;
  for (const line of lines) {
    ctx.fillText(line, pad, headlineY);
    headlineY += lineHeight;
  }

  ctx.font = `700 ${Math.round(width * 0.034)}px "${FONT_BOLD}"`;
  const ctaText = content.cta.toUpperCase();
  const ctaPadX = width * 0.045;
  const ctaHeight = width * 0.08;
  const ctaWidth = ctx.measureText(ctaText).width + ctaPadX * 2;
  const ctaY = height - pad - ctaHeight;
  ctx.fillStyle = brand.accentColor;
  roundedRect(ctx, pad, ctaY, ctaWidth, ctaHeight, ctaHeight / 2);
  ctx.fill();
  ctx.fillStyle = "#111111";
  ctx.textBaseline = "middle";
  ctx.fillText(ctaText, pad + ctaPadX, ctaY + ctaHeight / 2 + 2);
  ctx.textBaseline = "alphabetic";

  return canvas.toBuffer("image/png");
}

export async function renderGraphic(
  kind: GraphicKind,
  template: GraphicTemplate,
  brand: GraphicBrand,
  content: GraphicContent
): Promise<Buffer> {
  ensureFontsRegistered();
  if (template === "photo_overlay" && brand.photoBuffer) {
    return renderPhotoOverlay(kind, brand, content);
  }
  return renderColorBlock(kind, brand, content);
}
