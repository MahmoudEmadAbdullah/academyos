import { PDFDocument, PDFName } from 'pdf-lib';
import { applyHomography, computeHomography, Point } from './homography.util';
import {
  BUBBLE_RADIUS,
  CODE_CELLS,
  layoutPaperSheet,
  LayoutPage,
  MARKER_CENTERS,
  MARKER_SIZE,
  PAGE,
  PaperLayoutError,
  STUDENT_CODE_AREA,
  STUDENT_CODE_ROWS,
} from './paper-layout.util';
import { extractPdfPageImages } from './pdf-images.util';
import {
  decideChoices,
  GrayImage,
  matchSheet,
  readBubbleRows,
  warpRect,
} from './scan-image.util';
import {
  isStudentCode,
  makeStudentCode,
  readStudentCode,
  STUDENT_CODE_SEQ_MAX,
  studentCodeSeq,
} from './student-code.util';
import {
  decodeSheetCode,
  encodeSheetCode,
  formatSheetCode,
  SHEET_CODE_MAX,
} from './sheet-code.util';
import { PaperMarkStatus, QuestionType } from '@academyos/enums';

const id = (n: number) => n.toString(16).padStart(24, '0');
const mcq = (n: number, options = 4) => ({
  _id: id(n),
  type: QuestionType.MCQ,
  options: Array.from({ length: options }, (_, i) => ({
    _id: id(1000 + n * 10 + i),
  })),
});
const tf = (n: number) => ({ _id: id(n), type: QuestionType.TRUE_FALSE });
const essay = (n: number) => ({ _id: id(n), type: QuestionType.ESSAY });

describe('computeHomography', () => {
  it('maps the four points and interpolates between them', () => {
    const from = [
      { x: 0, y: 0 },
      { x: 10, y: 0 },
      { x: 10, y: 10 },
      { x: 0, y: 10 },
    ];
    const to = [
      { x: 100, y: 50 },
      { x: 300, y: 70 },
      { x: 320, y: 330 },
      { x: 90, y: 300 },
    ];
    const h = computeHomography(from, to)!;
    from.forEach((point, i) => {
      const mapped = applyHomography(h, point);
      expect(mapped.x).toBeCloseTo(to[i].x, 6);
      expect(mapped.y).toBeCloseTo(to[i].y, 6);
    });
  });

  it('refuses collinear points', () => {
    const line = [0, 1, 2, 3].map((i) => ({ x: i, y: i }));
    expect(computeHomography(line, line)).toBeNull();
  });
});

describe('sheet code', () => {
  it('round-trips and pads the printed form', () => {
    for (const code of [1, 42, 123_456_789, SHEET_CODE_MAX])
      expect(decodeSheetCode(encodeSheetCode(code))).toBe(code);
    expect(formatSheetCode(42)).toBe('0000-0000-0004-2');
  });

  it('rejects a flipped bit and the reversed (upside-down) order', () => {
    const bits = encodeSheetCode(987_654_321);
    for (let i = 0; i < bits.length; i++) {
      const broken = [...bits];
      broken[i] = !broken[i];
      expect(decodeSheetCode(broken)).toBeNull();
    }
    expect(decodeSheetCode([...bits].reverse())).toBeNull();
  });

  it('refuses codes outside the range', () => {
    expect(() => encodeSheetCode(0)).toThrow();
    expect(() => encodeSheetCode(SHEET_CODE_MAX + 1)).toThrow();
  });
});

describe('student code', () => {
  it('round-trips the sequence and pads to six digits', () => {
    expect(makeStudentCode(1)).toHaveLength(6);
    for (const seq of [1, 42, 4127, STUDENT_CODE_SEQ_MAX]) {
      const code = makeStudentCode(seq);
      expect(isStudentCode(code)).toBe(true);
      expect(studentCodeSeq(code)).toBe(seq);
    }
    expect(() => makeStudentCode(0)).toThrow();
    expect(isStudentCode('000000')).toBe(false);
  });

  it('catches every single wrong digit and every swap of neighbours', () => {
    for (const seq of [7, 4127, 90210]) {
      const code = makeStudentCode(seq);
      for (let i = 0; i < code.length; i++) {
        for (let digit = 0; digit < 10; digit++) {
          if (String(digit) === code[i]) continue;
          expect(
            isStudentCode(code.slice(0, i) + digit + code.slice(i + 1)),
          ).toBe(false);
        }
        if (i < code.length - 1 && code[i] !== code[i + 1]) {
          expect(
            isStudentCode(
              code.slice(0, i) + code[i + 1] + code[i] + code.slice(i + 2),
            ),
          ).toBe(false);
        }
      }
    }
  });

  it('turns shaded rows into a code, and leaves any doubt to a person', () => {
    const code = makeStudentCode(4127);
    const ok = [...code].map((value) => ({
      status: PaperMarkStatus.OK,
      value,
    }));
    expect(readStudentCode(ok)).toEqual({ code, raw: code, invalid: false });

    const unclear = ok.map((row, i) =>
      i === 2 ? { status: PaperMarkStatus.UNCLEAR, value: null } : row,
    );
    expect(readStudentCode(unclear)).toMatchObject({
      code: null,
      invalid: false,
      raw: `${code.slice(0, 2)}?${code.slice(3)}`,
    });

    const wrong = ok.map((row, i) =>
      i === 0
        ? {
            status: PaperMarkStatus.OK,
            value: String((Number(code[0]) + 1) % 10),
          }
        : row,
    );
    expect(readStudentCode(wrong)).toMatchObject({ code: null, invalid: true });
  });
});

describe('layoutPaperSheet', () => {
  it('pushes the questions under the student-code band on the generic sheet only', () => {
    const questions = Array.from({ length: 30 }, (_, i) => mcq(i + 1));
    const named = layoutPaperSheet(questions);
    const generic = layoutPaperSheet(questions, undefined, {
      studentCode: true,
    });
    expect(named.version).toBe(generic.version);
    const top = (layout: typeof named) =>
      Math.min(...layout.pages[0].bubbles.map((row) => row.y));
    expect(top(generic)).toBeGreaterThanOrEqual(
      STUDENT_CODE_AREA.y + STUDENT_CODE_AREA.h,
    );
    expect(top(named)).toBeLessThan(top(generic));
    for (const row of STUDENT_CODE_ROWS) {
      for (const choice of row.choices) {
        expect(choice.cx - BUBBLE_RADIUS).toBeGreaterThan(STUDENT_CODE_AREA.x);
        expect(choice.cy + BUBBLE_RADIUS).toBeLessThan(
          STUDENT_CODE_AREA.y + STUDENT_CODE_AREA.h,
        );
      }
    }
  });

  it('numbers by form order and puts bubbles before boxes', () => {
    const layout = layoutPaperSheet([essay(1), mcq(2), tf(3)]);
    expect(layout.pages).toHaveLength(1);
    const [page] = layout.pages;
    expect(page.bubbles.map((row) => row.number)).toEqual([2, 3]);
    expect(page.boxes.map((box) => box.number)).toEqual([1]);
    expect(page.boxes[0].y).toBeGreaterThan(page.bubbles[1].y);
    expect(page.bubbles[1].choices.map((choice) => choice.value)).toEqual([
      'true',
      'false',
    ]);
  });

  it('keeps every bubble and box inside the content area, between the markers', () => {
    const layout = layoutPaperSheet([
      ...Array.from({ length: 120 }, (_, i) => mcq(i + 1, 6)),
      ...Array.from({ length: 6 }, (_, i) => essay(200 + i)),
    ]);
    expect(layout.pages.length).toBeGreaterThan(1);
    for (const page of layout.pages) {
      for (const row of page.bubbles) {
        for (const choice of row.choices) {
          expect(choice.cx - BUBBLE_RADIUS).toBeGreaterThan(
            MARKER_CENTERS[0].x + MARKER_SIZE / 2,
          );
          expect(choice.cy + BUBBLE_RADIUS).toBeLessThan(
            MARKER_CENTERS[2].y - MARKER_SIZE / 2,
          );
        }
      }
      for (const box of page.boxes)
        expect(box.y + box.h).toBeLessThan(
          MARKER_CENTERS[2].y - MARKER_SIZE / 2,
        );
    }
    const numbers = layout.pages
      .flatMap((page) =>
        [...page.bubbles, ...page.boxes].map((item) => item.number),
      )
      .sort((a, b) => a - b);
    expect(numbers).toEqual(Array.from({ length: 126 }, (_, i) => i + 1));
  });

  it('refuses a sheet longer than the page cap', () => {
    expect(() =>
      layoutPaperSheet(
        Array.from({ length: 30 }, (_, i) => essay(i + 1)),
        20,
      ),
    ).toThrow(PaperLayoutError);
  });
});

describe('decideChoices', () => {
  it('reads one clear mark, a blank row, and leaves doubt to a person', () => {
    expect(decideChoices([0.02, 0.9, 0.05, 0])).toEqual({
      status: PaperMarkStatus.OK,
      picked: 1,
    });
    expect(decideChoices([0.02, 0.05, 0.01])).toEqual({
      status: PaperMarkStatus.BLANK,
      picked: null,
    });
    expect(decideChoices([0.8, 0.85, 0])).toEqual({
      status: PaperMarkStatus.MULTIPLE,
      picked: null,
    });
    expect(decideChoices([0.3, 0.02, 0])).toEqual({
      status: PaperMarkStatus.UNCLEAR,
      picked: null,
    });
    expect(decideChoices([0.9, 0.3, 0])).toEqual({
      status: PaperMarkStatus.UNCLEAR,
      picked: null,
    });
  });
});

function renderSheet(
  page: LayoutPage,
  code: number,
  marks: Map<string, number>,
  corners: Point[],
  width: number,
  height: number,
): GrayImage {
  const pageCorners = [
    { x: 0, y: 0 },
    { x: PAGE.width, y: 0 },
    { x: PAGE.width, y: PAGE.height },
    { x: 0, y: PAGE.height },
  ];
  const toPage = computeHomography(corners, pageCorners)!;
  const bits = encodeSheetCode(code);
  const half = MARKER_SIZE / 2;

  const ink = (p: Point): boolean => {
    if (
      MARKER_CENTERS.some(
        (c) => Math.abs(p.x - c.x) <= half && Math.abs(p.y - c.y) <= half,
      )
    )
      return true;
    if (
      CODE_CELLS.some(
        (cell, i) =>
          bits[i] &&
          p.x >= cell.x &&
          p.x <= cell.x + cell.w &&
          p.y >= cell.y &&
          p.y <= cell.y + cell.h,
      )
    )
      return true;
    for (const row of page.bubbles) {
      for (let i = 0; i < row.choices.length; i++) {
        const d = Math.hypot(p.x - row.choices[i].cx, p.y - row.choices[i].cy);
        if (marks.get(row.question) === i && d <= BUBBLE_RADIUS * 0.9)
          return true;
        if (Math.abs(d - BUBBLE_RADIUS) < 0.15) return true;
      }
    }
    for (const box of page.boxes) {
      const onEdge =
        (Math.abs(p.x - box.x) < 0.2 || Math.abs(p.x - box.x - box.w) < 0.2) &&
        p.y >= box.y &&
        p.y <= box.y + box.h;
      const onTop =
        (Math.abs(p.y - box.y) < 0.2 || Math.abs(p.y - box.y - box.h) < 0.2) &&
        p.x >= box.x &&
        p.x <= box.x + box.w;
      if (onEdge || onTop) return true;
    }
    return false;
  };

  const data = new Uint8Array(width * height);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const p = applyHomography(toPage, { x: x + 0.5, y: y + 0.5 });
      const onPaper =
        p.x >= 0 && p.y >= 0 && p.x <= PAGE.width && p.y <= PAGE.height;
      const paper = 235 - Math.round((y / height) * 40);
      data[y * width + x] = !onPaper ? 120 : ink(p) ? 35 : paper;
    }
  }
  return { width, height, data };
}

describe('reading a sheet image', () => {
  const questions = [mcq(1), mcq(2), tf(3), mcq(4, 5), mcq(5), essay(6)];
  const layout = layoutPaperSheet(questions, 4);
  const [page] = layout.pages;
  const marks = new Map<string, number>([
    [id(1), 2],
    [id(3), 1],
    [id(4), 4],
  ]);
  const code = 734_211_908_117;

  const expectRead = (img: GrayImage) => {
    const match = matchSheet(img);
    if (typeof match === 'string') throw new Error(`no match: ${match}`);
    expect(match.code).toBe(code);

    const rows = readBubbleRows(img, match.homography, page.bubbles);
    const byQuestion = new Map(rows.map((row) => [row.question, row]));
    expect(byQuestion.get(id(1))).toMatchObject({
      status: PaperMarkStatus.OK,
      value: id(1012),
    });
    expect(byQuestion.get(id(3))).toMatchObject({
      status: PaperMarkStatus.OK,
      value: 'false',
    });
    expect(byQuestion.get(id(4))).toMatchObject({
      status: PaperMarkStatus.OK,
      value: id(1044),
    });
    expect(byQuestion.get(id(2))).toMatchObject({
      status: PaperMarkStatus.BLANK,
      value: null,
    });

    const crop = warpRect(img, match.homography, page.boxes[0], 4);
    expect(crop.width).toBe(Math.round(page.boxes[0].w * 4));
    expect(crop.data.some((value) => value < 100)).toBe(true);
  };

  it('reads a tilted photo with uneven light', () => {
    expectRead(
      renderSheet(
        page,
        code,
        marks,
        [
          { x: 70, y: 40 },
          { x: 820, y: 80 },
          { x: 860, y: 1150 },
          { x: 40, y: 1110 },
        ],
        900,
        1200,
      ),
    );
  });

  it('reads the same sheet photographed upside down', () => {
    expectRead(
      renderSheet(
        page,
        code,
        marks,
        [
          { x: 840, y: 1150 },
          { x: 60, y: 1130 },
          { x: 80, y: 60 },
          { x: 830, y: 40 },
        ],
        900,
        1200,
      ),
    );
  });

  it('reads the shaded student code on a generic sheet', () => {
    const generic = layoutPaperSheet(questions, 4, { studentCode: true })
      .pages[0];
    const student = makeStudentCode(4127);
    const shaded = new Map(marks);
    STUDENT_CODE_ROWS.forEach((row, i) =>
      shaded.set(row.question, Number(student[i])),
    );
    const img = renderSheet(
      { ...generic, bubbles: [...STUDENT_CODE_ROWS, ...generic.bubbles] },
      code,
      shaded,
      [
        { x: 60, y: 50 },
        { x: 830, y: 70 },
        { x: 850, y: 1150 },
        { x: 50, y: 1120 },
      ],
      900,
      1200,
    );
    const match = matchSheet(img);
    if (typeof match === 'string') throw new Error(`no match: ${match}`);
    expect(
      readStudentCode(readBubbleRows(img, match.homography, STUDENT_CODE_ROWS)),
    ).toEqual({ code: student, raw: student, invalid: false });
    const answers = new Map(
      readBubbleRows(img, match.homography, generic.bubbles).map((row) => [
        row.question,
        row,
      ]),
    );
    expect(answers.get(id(1))).toMatchObject({
      status: PaperMarkStatus.OK,
      value: id(1012),
    });
  });

  it('says which step failed on a blank photo', () => {
    const blank: GrayImage = {
      width: 300,
      height: 400,
      data: new Uint8Array(300 * 400).fill(230),
    };
    expect(matchSheet(blank)).toBe('markers');
  });
});

describe('extractPdfPageImages', () => {
  it('takes the scanned image of each page and skips pages without one', async () => {
    const pdf = await PDFDocument.create();
    const width = 40;
    const height = 30;
    const gray = new Uint8Array(width * height).map((_, i) => (i % 7) * 30);

    const scanned = pdf.addPage();
    const stream = pdf.context.flateStream(gray, {
      Type: 'XObject',
      Subtype: 'Image',
      Width: width,
      Height: height,
      ColorSpace: 'DeviceGray',
      BitsPerComponent: 8,
    });
    scanned.node.setXObject(PDFName.of('Im0'), pdf.context.register(stream));
    pdf.addPage();

    const images = await extractPdfPageImages(await pdf.save(), 10);
    expect(images).toHaveLength(2);
    expect(images[0]).toMatchObject({
      kind: 'raw',
      width,
      height,
      channels: 1,
    });
    expect(
      images[0] && images[0].kind === 'raw'
        ? Array.from(images[0].bytes.slice(0, 8))
        : null,
    ).toEqual(Array.from(gray.slice(0, 8)));
    expect(images[1]).toBeNull();
  });

  it('refuses a file over the page cap', async () => {
    const pdf = await PDFDocument.create();
    pdf.addPage();
    pdf.addPage();
    await expect(extractPdfPageImages(await pdf.save(), 1)).rejects.toThrow(
      'pages',
    );
  });
});
