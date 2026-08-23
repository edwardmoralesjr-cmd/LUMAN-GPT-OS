import "server-only";
import { PDFDocument, PDFFont, PDFPage, StandardFonts, rgb, type RGB } from "pdf-lib";

const PAGE_WIDTH = 612; // US Letter
const PAGE_HEIGHT = 792;
const MARGIN = 56;

/**
 * Minimal text-flow helper over pdf-lib, which has no built-in pagination.
 * Tracks a vertical cursor and starts a new page automatically when
 * content would run off the bottom margin.
 */
export class PdfWriter {
  doc!: PDFDocument;
  private page!: PDFPage;
  private y = 0;
  private fontRegular!: PDFFont;
  private fontBold!: PDFFont;
  readonly contentWidth = PAGE_WIDTH - MARGIN * 2;

  static async create(): Promise<PdfWriter> {
    const writer = new PdfWriter();
    writer.doc = await PDFDocument.create();
    writer.fontRegular = await writer.doc.embedFont(StandardFonts.Helvetica);
    writer.fontBold = await writer.doc.embedFont(StandardFonts.HelveticaBold);
    writer.addPage();
    return writer;
  }

  addPage() {
    this.page = this.doc.addPage([PAGE_WIDTH, PAGE_HEIGHT]);
    this.y = PAGE_HEIGHT - MARGIN;
  }

  private ensureSpace(height: number) {
    if (this.y - height < MARGIN) {
      this.addPage();
    }
  }

  private wrapText(text: string, font: PDFFont, size: number, maxWidth: number): string[] {
    const words = text.split(/\s+/).filter(Boolean);
    const lines: string[] = [];
    let current = "";
    for (const word of words) {
      const candidate = current ? `${current} ${word}` : word;
      if (font.widthOfTextAtSize(candidate, size) > maxWidth && current) {
        lines.push(current);
        current = word;
      } else {
        current = candidate;
      }
    }
    if (current) lines.push(current);
    return lines.length > 0 ? lines : [""];
  }

  title(text: string, color: RGB = rgb(0.05, 0.09, 0.09)) {
    this.ensureSpace(40);
    this.page.drawText(text, { x: MARGIN, y: this.y - 24, size: 24, font: this.fontBold, color });
    this.y -= 40;
  }

  heading(text: string, color: RGB = rgb(0.05, 0.4, 0.36)) {
    this.ensureSpace(28);
    this.page.drawText(text, { x: MARGIN, y: this.y - 16, size: 15, font: this.fontBold, color });
    this.y -= 26;
  }

  subheading(text: string) {
    this.ensureSpace(20);
    this.page.drawText(text, {
      x: MARGIN,
      y: this.y - 13,
      size: 11,
      font: this.fontBold,
      color: rgb(0.2, 0.2, 0.2),
    });
    this.y -= 18;
  }

  paragraph(text: string, size = 10.5) {
    const lines = this.wrapText(text, this.fontRegular, size, this.contentWidth);
    for (const line of lines) {
      this.ensureSpace(size + 4);
      this.page.drawText(line, { x: MARGIN, y: this.y - size, size, font: this.fontRegular, color: rgb(0.2, 0.24, 0.27) });
      this.y -= size + 5;
    }
  }

  bullet(text: string, size = 10.5) {
    const lines = this.wrapText(text, this.fontRegular, size, this.contentWidth - 14);
    lines.forEach((line, i) => {
      this.ensureSpace(size + 4);
      const prefix = i === 0 ? "• " : "  ";
      this.page.drawText(`${prefix}${line}`, {
        x: MARGIN,
        y: this.y - size,
        size,
        font: this.fontRegular,
        color: rgb(0.2, 0.24, 0.27),
      });
      this.y -= size + 5;
    });
  }

  spacer(height = 10) {
    this.y -= height;
  }

  divider() {
    this.ensureSpace(14);
    this.page.drawLine({
      start: { x: MARGIN, y: this.y },
      end: { x: PAGE_WIDTH - MARGIN, y: this.y },
      thickness: 0.5,
      color: rgb(0.85, 0.87, 0.87),
    });
    this.y -= 14;
  }

  async toBuffer(): Promise<Buffer> {
    const bytes = await this.doc.save();
    return Buffer.from(bytes);
  }
}
