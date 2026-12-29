import * as ExcelJS from 'exceljs';
import { QUESTION_IMPORT_MAX_ROWS, QUESTION_OPTIONS_MAX, QUESTION_OPTIONS_MIN, QUESTION_SCORE_MAX, QUESTION_TEXT_MAX } from 'src/shared/constants';
import {
  REQUIRED_MARK,
  SHEET_COLUMNS,
  SHEET_DIFFICULTY_LABELS,
  SHEET_TYPE_LABEL,
  SheetColumn,
} from './question-sheet.columns';
import { QuestionType } from '@academyos/enums';

export const QUESTION_TEMPLATE_FILENAME = 'questions-template.xlsx';

const COLOR = {
  required: 'FF1A56DB',
  conditional: 'FF3F83F8',
  optional: 'FF6B7280',
  white: 'FFFFFFFF',
  missing: 'FFFDE8E8',
  muted: 'FFF3F4F6',
  ink: 'FF111827',
  soft: 'FF4B5563',
  band: 'FFEFF6FF',
  warn: 'FFFFF8E1',
};

const MCQ = SHEET_TYPE_LABEL[QuestionType.MCQ];
const TRUE_FALSE = SHEET_TYPE_LABEL[QuestionType.TRUE_FALSE];
const ESSAY = SHEET_TYPE_LABEL[QuestionType.ESSAY];

const letter = (index: number): string => String.fromCharCode(65 + index);
const solid = (argb: string): ExcelJS.Fill => ({
  type: 'pattern',
  pattern: 'solid',
  fgColor: { argb },
});
const tint = (argb: string): Partial<ExcelJS.Style> => ({
  fill: { type: 'pattern', pattern: 'solid', bgColor: { argb } },
});

const requirementLabel = (column: SheetColumn): string =>
  column.required === 'always'
    ? 'مطلوب'
    : column.required === 'optional'
      ? 'اختياري'
      : `مطلوب في «${SHEET_TYPE_LABEL[column.required]}»`;

const EXAMPLES: Array<Partial<Record<SheetColumn['key'], string | number>>> = [
  {
    type: MCQ,
    difficulty: 'سهل',
    score: 2,
    text: 'ما وحدة قياس القوة؟',
    'option:0': 'الجول',
    'option:1': 'النيوتن',
    'option:2': 'الواط',
    answer: '2',
    tags: 'الباب الأول',
    explanation: 'النيوتن هو وحدة القوة في النظام الدولي.',
  },
  {
    type: MCQ,
    difficulty: 'متوسّط',
    score: 2,
    text: 'العجلة هي معدّل تغيّر…',
    'option:0': 'المسافة',
    'option:1': 'السرعة',
    answer: 'السرعة',
    tags: 'الباب الأول',
  },
  {
    type: TRUE_FALSE,
    difficulty: 'سهل',
    score: 1,
    text: 'العجلة كمية متجهة.',
    answer: 'صح',
  },
  {
    type: ESSAY,
    difficulty: 'صعب',
    score: 3,
    text: 'اشرح قانون نيوتن الثاني.',
    answer: 'القوة المحصّلة تساوي الكتلة في العجلة.',
    rubric: 'ذكر العلاقة بين القوة والكتلة والعجلة = 2\nكتب الصيغة F=ma = 1',
    tags: 'الباب الأول، مراجعة',
  },
];

export async function buildQuestionTemplate(): Promise<Buffer> {
  const workbook = new ExcelJS.Workbook();
  workbook.creator = 'AcademyOS';

  questionsSheet(workbook);
  examplesSheet(workbook);
  instructionsSheet(workbook);

  return Buffer.from(await workbook.xlsx.writeBuffer());
}

function headerRow(sheet: ExcelJS.Worksheet): void {
  sheet.columns = SHEET_COLUMNS.map((column) => ({
    header:
      column.headerAr + (column.required === 'always' ? REQUIRED_MARK : ''),
    width: column.width,
  }));

  const row = sheet.getRow(1);
  row.height = 26;
  SHEET_COLUMNS.forEach((column, index) => {
    const cell = row.getCell(index + 1);
    cell.font = {
      bold: true,
      color: { argb: COLOR.white },
      name: 'Calibri',
      size: 11,
    };
    cell.alignment = { vertical: 'middle', horizontal: 'center' };
    cell.fill = solid(
      column.required === 'always'
        ? COLOR.required
        : column.required === 'optional'
          ? COLOR.optional
          : COLOR.conditional,
    );
    cell.note = `${requirementLabel(column)} — ${column.hint}`;
  });
}

function questionsSheet(workbook: ExcelJS.Workbook): void {
  const sheet = workbook.addWorksheet('الأسئلة', {
    views: [{ rightToLeft: true, state: 'frozen', ySplit: 1 }],
  });
  headerRow(sheet);

  const last = QUESTION_IMPORT_MAX_ROWS + 1;
  const at = (key: SheetColumn['key']): string =>
    letter(SHEET_COLUMNS.findIndex((column) => column.key === key));
  const span = `$A2:$${letter(SHEET_COLUMNS.length - 1)}2`;
  const type = at('type');

  const reject = (title: string, error: string) => ({
    showErrorMessage: true,
    errorStyle: 'stop',
    errorTitle: title,
    error,
  });

  for (let row = 2; row <= last; row++) {
    sheet.getCell(`${type}${row}`).dataValidation = {
      type: 'list',
      allowBlank: true,
      formulae: [`"${Object.values(SHEET_TYPE_LABEL).join(',')}"`],
      ...reject('نوع غير معروف', 'يُرجى اختيار النوع من القائمة.'),
    };
    sheet.getCell(`${at('difficulty')}${row}`).dataValidation = {
      type: 'list',
      allowBlank: true,
      formulae: [`"${SHEET_DIFFICULTY_LABELS.join(',')}"`],
      ...reject('مستوى غير معروف', 'يُرجى اختيار المستوى من القائمة.'),
    };
    sheet.getCell(`${at('score')}${row}`).dataValidation = {
      type: 'decimal',
      operator: 'between',
      allowBlank: true,
      formulae: [0.01, QUESTION_SCORE_MAX],
      ...reject(
        'درجة غير صالحة',
        `الدرجة رقم أكبر من صفر وحتى ${QUESTION_SCORE_MAX}.`,
      ),
    };
    sheet.getCell(`${at('text')}${row}`).dataValidation = {
      type: 'textLength',
      operator: 'lessThanOrEqual',
      allowBlank: true,
      formulae: [QUESTION_TEXT_MAX],
      ...reject('نص طويل', `الحدّ الأقصى لنص السؤال ${QUESTION_TEXT_MAX} حرف.`),
    };
  }

  for (const key of ['text', 'answer', 'rubric', 'explanation'] as const) {
    sheet.getColumn(at(key)).alignment = { wrapText: true, vertical: 'top' };
  }

  const started = `COUNTA(${span})>0`;

  SHEET_COLUMNS.forEach((column, index) => {
    const col = letter(index);
    const ref = `${col}2:${col}${last}`;

    if (column.required === 'always') {
      sheet.addConditionalFormatting({
        ref,
        rules: [
          {
            type: 'expression',
            priority: 1,
            formulae: [`AND(${started},ISBLANK($${col}2))`],
            style: tint(COLOR.missing),
          },
        ],
      });
    } else if (column.required === QuestionType.MCQ) {
      sheet.addConditionalFormatting({
        ref,
        rules: [
          {
            type: 'expression',
            priority: 1,
            formulae: [`AND($${type}2="${MCQ}",ISBLANK($${col}2))`],
            style: tint(COLOR.missing),
          },
        ],
      });
    }

    const only = column.key.startsWith('option:')
      ? MCQ
      : column.key === 'rubric'
        ? ESSAY
        : null;
    if (only) {
      sheet.addConditionalFormatting({
        ref,
        rules: [
          {
            type: 'expression',
            priority: 2,
            formulae: [`AND(NOT(ISBLANK($${type}2)),$${type}2<>"${only}")`],
            style: tint(COLOR.muted),
          },
        ],
      });
    }
  });
}

function examplesSheet(workbook: ExcelJS.Workbook): void {
  const sheet = workbook.addWorksheet('أمثلة', {
    views: [{ rightToLeft: true, state: 'frozen', ySplit: 1 }],
  });
  headerRow(sheet);

  for (const example of EXAMPLES) {
    const row = sheet.addRow(
      SHEET_COLUMNS.map((column) => example[column.key] ?? ''),
    );
    row.eachCell({ includeEmpty: true }, (cell) => {
      cell.fill = solid(COLOR.band);
      cell.alignment = { wrapText: true, vertical: 'top' };
    });
  }
}

function instructionsSheet(workbook: ExcelJS.Workbook): void {
  const sheet = workbook.addWorksheet('تعليمات', {
    views: [{ rightToLeft: true, showGridLines: false }],
  });
  sheet.getColumn(1).width = 2;
  sheet.getColumn(2).width = 24;
  sheet.getColumn(3).width = 26;
  sheet.getColumn(4).width = 78;

  let at = 1;
  const line = (
    text: string,
    options: {
      size?: number;
      bold?: boolean;
      color?: string;
      fill?: string;
      height?: number;
    } = {},
  ) => {
    sheet.mergeCells(at, 2, at, 4);
    const cell = sheet.getCell(at, 2);
    cell.value = text;
    cell.font = {
      name: 'Calibri',
      size: options.size ?? 11,
      bold: options.bold ?? false,
      color: { argb: options.color ?? COLOR.ink },
    };
    cell.alignment = {
      horizontal: 'right',
      vertical: 'middle',
      wrapText: true,
      readingOrder: 'rtl',
    };
    if (options.fill) cell.fill = solid(options.fill);
    sheet.getRow(at).height = options.height ?? 22;
    at += 1;
  };
  const gap = (height = 8) => {
    sheet.getRow(at).height = height;
    at += 1;
  };
  const section = (text: string) =>
    line(`  ${text}`, {
      size: 13,
      bold: true,
      color: COLOR.white,
      fill: COLOR.required,
      height: 28,
    });

  const cells = (
    values: [string, string, string],
    options: { header?: boolean; fill?: string; height?: number } = {},
  ) => {
    values.forEach((value, index) => {
      const cell = sheet.getCell(at, index + 2);
      cell.value = value;
      cell.font = {
        name: 'Calibri',
        size: 11,
        bold: options.header || index === 0,
        color: { argb: options.header ? COLOR.white : COLOR.ink },
      };
      cell.alignment = {
        horizontal: 'right',
        vertical: 'middle',
        wrapText: true,
        readingOrder: 'rtl',
      };
      cell.fill = solid(
        options.header ? COLOR.soft : (options.fill ?? COLOR.white),
      );
      cell.border = { bottom: { style: 'thin', color: { argb: 'FFE5E7EB' } } };
    });
    sheet.getRow(at).height = options.height ?? 24;
    at += 1;
  };

  gap(10);
  line('دليل استيراد الأسئلة', {
    size: 20,
    bold: true,
    color: COLOR.required,
    height: 40,
  });
  line(
    'اكتب أسئلتك في ورقة «الأسئلة»، ثم ارفع الملف من بنك الأسئلة ← «استيراد من إكسيل». ستظهر لك معاينة قبل إضافة أي سؤال.',
    { color: COLOR.soft, height: 26 },
  );
  gap();

  section('الخطوات');
  [
    '١ · اكتب كل سؤال في صف مستقل في ورقة «الأسئلة». الصف الأول للعناوين — لا تغيّر أسماءها.',
    '٢ · ورقة «أمثلة» تتضمّن سؤالًا من كل نوع — استرشد بها، ومحتواها لا يُستورد.',
    '٣ · احفظ الملف بصيغة xlsx ثم ارفعه.',
    '٤ · تعرض المعاينة عدد الأسئلة السليمة، وكل صف به خطأ مع رقمه وسببه.',
    '٥ · إن وُجد خطأ في أي صف فلن يُضاف أي سؤال: صحّح الصفوف في الملف ثم ارفعه مرّة أخرى. عندما يصبح الملف كله سليمًا اضغط «إضافة».',
    '٦ · الأسئلة المكرّرة (الموجود نصّها في البنك) ليست خطأ — تُتخطّى ويُضاف الباقي.',
  ].forEach((step) => line(`  ${step}`, { height: 24 }));
  gap();

  section('الألوان في ورقة «الأسئلة»');
  cells(['عنوان أزرق داكن وعليه *', 'مطلوب', 'يجب ملؤه في كل سؤال.'], {
    fill: COLOR.band,
  });
  cells([
    'عنوان أزرق فاتح',
    'مطلوب لنوع واحد',
    `الاختياران الأولان مطلوبان في «${MCQ}» فقط.`,
  ]);
  cells(['عنوان رمادي', 'اختياري', 'اتركه فارغًا إن لم تحتج إليه.'], {
    fill: COLOR.band,
  });
  cells(
    [
      'خانة حمراء',
      'ناقصة',
      'خانة مطلوبة فارغة في صف بدأت الكتابة فيه — املأها قبل الرفع.',
    ],
    { fill: COLOR.missing },
  );
  cells(
    [
      'خانة رمادية',
      'لا تخصّ هذا النوع',
      'الخانة لا تنطبق على نوع السؤال (مثل اختيارات سؤال مقالي) — اتركها فارغة.',
    ],
    { fill: COLOR.muted },
  );
  gap();

  section('الأعمدة');
  cells(['العمود', 'مطلوب؟', 'ما يُكتب فيه'], { header: true });
  SHEET_COLUMNS.forEach((column, index) => {
    cells([column.headerAr, requirementLabel(column), column.hint], {
      fill:
        column.required === 'always'
          ? COLOR.warn
          : index % 2
            ? COLOR.white
            : 'FFF9FAFB',
      height: column.hint.length > 60 ? 36 : 24,
    });
  });
  gap();

  section('الإجابة الصحيحة حسب نوع السؤال');
  cells(['النوع', 'الخانات المطلوبة', 'الإجابة الصحيحة'], { header: true });
  cells(
    [
      MCQ,
      `من ${QUESTION_OPTIONS_MIN} إلى ${QUESTION_OPTIONS_MAX} اختيارات`,
      'رقم الاختيار الصحيح (1، 2، 3…) أو نصّه تمامًا كما هو في خانته.',
    ],
    { height: 30 },
  );
  cells([TRUE_FALSE, 'بدون اختيارات', 'اكتب «صح» أو «خطأ».'], {
    fill: 'FFF9FAFB',
  });
  cells(
    [
      ESSAY,
      'إجابة نموذجية أو نقاط تصحيح',
      'الإجابة النموذجية. والأدقّ أن تضيف «نقاط التصحيح»: كل نقطة في سطر داخل الخانة نفسها (Alt+Enter) بالصيغة: النص = الدرجة. وعندها تكون درجة السؤال مجموع النقاط.',
    ],
    { height: 54 },
  );
  gap();

  section('أخطاء شائعة');
  [
    '· رقم الإجابة الصحيحة أكبر من عدد الاختيارات المكتوبة.',
    '· اختياران بالنص نفسه في السؤال الواحد.',
    '· كتابة الدرجة نصًّا («درجتان») بدلًا من رقم.',
    '· نقطة تصحيح دون «= الدرجة» في نهايتها.',
    '· تغيير اسم عمود مطلوب — تُعرَّف الأعمدة بعناوينها، وترتيبها غير مهم.',
  ].forEach((item) => line(`  ${item}`));
  gap();

  section('الحدود');
  line(
    `  · ${QUESTION_IMPORT_MAX_ROWS} سؤال في الملف الواحد، وحجم الملف حتى ٥ ميجابايت.`,
  );
  line('  · تُقرأ الورقة الأولى في الملف فقط — اجعل «الأسئلة» الورقة الأولى.');
  line('  · الأسئلة نصّية فقط: لا تُستورد الصور ولا المعادلات المرسومة.');
}
