import { inflateSync } from 'node:zlib';
import {
  decodePDFRawStream,
  PDFArray,
  PDFDict,
  PDFDocument,
  PDFName,
  PDFNumber,
  PDFRawStream,
  PDFRef,
} from 'pdf-lib';

export type PdfPageImage =
  | { kind: 'jpeg'; bytes: Uint8Array }
  | {
      kind: 'raw';
      width: number;
      height: number;
      channels: 1 | 3;
      bytes: Uint8Array;
    };

export class PdfImageError extends Error {}

export async function extractPdfPageImages(
  bytes: Uint8Array,
  maxPages: number,
): Promise<Array<PdfPageImage | null>> {
  let pdf: PDFDocument;
  try {
    pdf = await PDFDocument.load(bytes, {
      ignoreEncryption: true,
      updateMetadata: false,
    });
  } catch {
    throw new PdfImageError('pdf');
  }

  const pages = pdf.getPages();
  if (pages.length > maxPages) throw new PdfImageError('pages');

  return pages.map((page) => {
    const resources = page.node.Resources();
    const xObjects = resources?.lookupMaybe(PDFName.of('XObject'), PDFDict);
    if (!xObjects) return null;

    let best: PDFRawStream | null = null;
    let bestArea = 0;
    for (const [, value] of xObjects.entries()) {
      const stream =
        value instanceof PDFRef ? pdf.context.lookup(value) : value;
      if (!(stream instanceof PDFRawStream)) continue;
      if (stream.dict.get(PDFName.of('Subtype')) !== PDFName.of('Image'))
        continue;
      const area =
        numberOf(stream.dict, 'Width') * numberOf(stream.dict, 'Height');
      if (area > bestArea) {
        best = stream;
        bestArea = area;
      }
    }
    return best ? toImage(best) : null;
  });
}

function numberOf(dict: PDFDict, key: string): number {
  const value = dict.get(PDFName.of(key));
  return value instanceof PDFNumber ? value.asNumber() : 0;
}

function filtersOf(dict: PDFDict): string[] {
  const filter = dict.get(PDFName.of('Filter'));
  if (filter instanceof PDFName) return [filter.decodeText()];
  if (filter instanceof PDFArray)
    return filter
      .asArray()
      .filter((item): item is PDFName => item instanceof PDFName)
      .map((item) => item.decodeText());
  return [];
}

function toImage(stream: PDFRawStream): PdfPageImage | null {
  const filters = filtersOf(stream.dict);
  if (filters.length === 1 && filters[0] === 'DCTDecode')
    return { kind: 'jpeg', bytes: stream.contents };

  const width = numberOf(stream.dict, 'Width');
  const height = numberOf(stream.dict, 'Height');
  const bits = numberOf(stream.dict, 'BitsPerComponent');
  const space = stream.dict.get(PDFName.of('ColorSpace'));
  const channels =
    space === PDFName.of('DeviceRGB')
      ? 3
      : space === PDFName.of('DeviceGray')
        ? 1
        : 0;
  if (
    !width ||
    !height ||
    !channels ||
    filters.some((name) => name !== 'FlateDecode')
  )
    return null;

  let decoded: Uint8Array;
  try {
    decoded = filters.length
      ? decodePDFRawStream(stream).decode()
      : stream.contents;
  } catch {
    try {
      decoded = inflateSync(stream.contents);
    } catch {
      return null;
    }
  }

  if (bits === 8 && decoded.length >= width * height * channels) {
    return {
      kind: 'raw',
      width,
      height,
      channels: channels,
      bytes: decoded.subarray(0, width * height * channels),
    };
  }
  if (bits === 1 && channels === 1) {
    const rowBytes = Math.ceil(width / 8);
    if (decoded.length < rowBytes * height) return null;
    const gray = new Uint8Array(width * height);
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        gray[y * width + x] =
          (decoded[y * rowBytes + (x >> 3)] >> (7 - (x & 7))) & 1 ? 255 : 0;
      }
    }
    return { kind: 'raw', width, height, channels: 1, bytes: gray };
  }
  return null;
}
