import { Injectable, UnprocessableEntityException } from '@nestjs/common';
import { PDFDocument, PDFFont, PDFPage, StandardFonts, degrees, rgb } from 'pdf-lib';

const ANGLE = 32;
const OPACITY = 0.14;

@Injectable()
export class StampPdfService {
  async execute(source: Buffer, mark: string): Promise<Buffer> {
    try {
      const doc = await PDFDocument.load(source);

      const font = await doc.embedFont(StandardFonts.HelveticaBold);
      const text = mark.replace(/[^\x20-\x7e]/g, '').trim() || '-';

      const pages = doc.getPages();
      if (!pages.length) throw new Error('empty');
      for (const page of pages) this.stampPage(page, font, text);

      doc.setProducer('');
      doc.setCreator('');

      return Buffer.from(await doc.save());
    } catch {
      throw new UnprocessableEntityException({
        code: 'FILE_NOT_STAMPABLE',
        message: 'تعذّر فتح هذا الملف هنا (محميّ بكلمة مرور أو تالف) — يُرجى إبلاغ المدرّس',
      });
    }
  }

  private stampPage(page: PDFPage, font: PDFFont, text: string): void {
    const { width, height } = page.getSize();
    const size = Math.max(14, Math.min(width, height) / 22);
    const textWidth = font.widthOfTextAtSize(text, size);

    const stepX = textWidth * 1.6;
    const stepY = size * 9;

    for (let y = -height * 0.2, row = 0; y < height * 1.2; y += stepY, row += 1) {
      for (let x = -width * 0.3 + (row % 2 ? stepX / 2 : 0); x < width * 1.2; x += stepX) {
        page.drawText(text, { x, y, size, font, color: rgb(0.45, 0.45, 0.45), opacity: OPACITY, rotate: degrees(ANGLE) });
      }
    }

    page.drawText(text, { x: 18, y: 12, size: 8, font, color: rgb(0.35, 0.35, 0.35), opacity: 0.7 });
  }
}
