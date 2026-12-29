import * as ExcelJS from 'exceljs';
import { buildQuestionTemplate } from './build-question-template.util';
import { normalizeQuestion } from './normalize-question.util';
import { parseImportRow } from './parse-import-row.util';
import { parseQuestionSheet } from './parse-question-sheet.util';
import { QuestionType } from '@academyos/enums';

const book = (rows: unknown[][]): ExcelJS.Workbook => {
  const workbook = new ExcelJS.Workbook();
  const sheet = workbook.addWorksheet('x');
  for (const row of rows) sheet.addRow(row);
  return workbook;
};

const HEAD = [
  'النوع *',
  'المستوى *',
  'الدرجة *',
  'نص السؤال *',
  'اختيار 1',
  'اختيار 2',
  'الإجابة الصح *',
];

describe('parseQuestionSheet', () => {
  it('بيقرا بالعنوان مهما كان ترتيب الأعمدة، وبيتجاهل عمودًا مش معروف', () => {
    const parsed = parseQuestionSheet(
      book([
        [
          'ملاحظاتي',
          'الإجابة الصح',
          'اختيار 2',
          'اختيار 1',
          'نص السؤال',
          'الدرجة',
          'المستوى',
          'النوع',
        ],
        ['خاص بيا', '2', 'ب', 'أ', 'سؤال؟', 2, 'سهل', 'اختيار من متعدّد'],
      ]),
    );

    expect(parsed).toEqual({
      rows: [
        expect.objectContaining({
          row: 2,
          type: 'اختيار من متعدّد',
          score: '2',
          text: 'سؤال؟',
          answer: '2',
        }),
      ],
    });
    expect(
      (parsed as { rows: Array<{ options: string[] }> }).rows[0].options.slice(
        0,
        2,
      ),
    ).toEqual(['أ', 'ب']);
  });

  it('عناوين إنجليزية وأرقام هندية في العنوان', () => {
    const parsed = parseQuestionSheet(
      book([
        [
          'Type',
          'Difficulty',
          'Score',
          'Question',
          'اختيار ١',
          'Option 2',
          'Answer',
        ],
        ['mcq', 'easy', 1, 'Q?', 'a', 'b', 'a'],
      ]),
    );
    expect('rows' in parsed && parsed.rows[0].options?.slice(0, 2)).toEqual([
      'a',
      'b',
    ]);
  });

  it('عمود مطلوب غايب بيتقال باسمه', () => {
    expect(
      parseQuestionSheet(
        book([
          ['النوع', 'نص السؤال'],
          ['مقالي', 'س'],
        ]),
      ),
    ).toEqual({
      problem: {
        code: 'MISSING_COLUMNS',
        columns: ['المستوى', 'الدرجة', 'الإجابة الصح'],
      },
    });
  });

  it('الصفوف الفاضية بتتخطّى ورقم الصف الحقيقي بيفضل', () => {
    const parsed = parseQuestionSheet(
      book([
        HEAD,
        ['صح وغلط', 'سهل', 1, 'أ', '', '', 'صح'],
        [],
        ['', '', '', '', '', '', ''],
        ['صح وغلط', 'سهل', 1, 'ب', '', '', 'غلط'],
      ]),
    );
    expect('rows' in parsed && parsed.rows.map((row) => row.row)).toEqual([
      2, 5,
    ]);
  });

  it('الصيغة بتتقري بنتيجتها، والنص المنسّق بيتجمع', () => {
    const workbook = book([HEAD, ['مقالي', 'صعب', 0, '', '', '', 'إجابة']]);
    const sheet = workbook.worksheets[0];
    sheet.getCell('C2').value = { formula: '1+2', result: 3 };
    sheet.getCell('D2').value = {
      richText: [{ text: 'اشرح ' }, { font: { bold: true }, text: 'القانون' }],
    };

    const parsed = parseQuestionSheet(workbook);
    expect('rows' in parsed && parsed.rows[0]).toMatchObject({
      score: '3',
      text: 'اشرح القانون',
    });
  });

  it('عناوين من غير أسئلة = فاضي', () => {
    expect(parseQuestionSheet(book([HEAD]))).toEqual({
      problem: { code: 'EMPTY' },
    });
    expect(parseQuestionSheet(new ExcelJS.Workbook())).toEqual({
      problem: { code: 'EMPTY' },
    });
  });
});

describe('buildQuestionTemplate', () => {
  const load = async (): Promise<ExcelJS.Workbook> => {
    const workbook = new ExcelJS.Workbook();
    await workbook.xlsx.load((await buildQuestionTemplate()) as never);
    return workbook;
  };

  it('تلات ورقات، والأسئلة أولها وفاضية', async () => {
    const workbook = await load();
    expect(workbook.worksheets.map((sheet) => sheet.name)).toEqual([
      'الأسئلة',
      'أمثلة',
      'تعليمات',
    ]);
    expect(parseQuestionSheet(workbook)).toEqual({
      problem: { code: 'EMPTY' },
    });
  });

  it('العناوين اللي القالب بيكتبها هي اللي القراءة بتفهمها — وكل مثال سؤال سليم', async () => {
    const workbook = await load();
    workbook.removeWorksheet(workbook.worksheets[0].id);

    const parsed = parseQuestionSheet(workbook);
    if (!('rows' in parsed)) throw new Error(JSON.stringify(parsed));

    const questions = parsed.rows.map((row) =>
      normalizeQuestion(parseImportRow(row)),
    );
    expect(questions.map((item) => item.errors)).toEqual([[], [], [], []]);
    expect(questions.map((item) => item.question?.type)).toEqual([
      QuestionType.MCQ,
      QuestionType.MCQ,
      QuestionType.TRUE_FALSE,
      QuestionType.ESSAY,
    ]);
    expect(questions[3].question?.rubric.map((point) => point.score)).toEqual([
      2, 1,
    ]);
  });

  it('فيه قوايم منسدلة وفحص درجة وتلوين للمطلوب الفاضي', async () => {
    const sheet = (await load()).worksheets[0];
    expect(sheet.getCell('A2').dataValidation).toMatchObject({
      type: 'list',
      showErrorMessage: true,
    });
    expect(sheet.getCell('C2').dataValidation).toMatchObject({
      type: 'decimal',
    });
    expect(sheet.getCell('A1').value).toBe('النوع *');
    expect(sheet.getCell('E1').value).toBe('اختيار 1');

    const rules = (
      sheet as unknown as {
        conditionalFormattings: Array<{
          ref: string;
          rules: Array<{ formulae: string[] }>;
        }>;
      }
    ).conditionalFormattings;
    expect(
      rules.some(
        (item) =>
          item.ref.startsWith('A2') &&
          item.rules[0].formulae[0].includes('ISBLANK($A2)'),
      ),
    ).toBe(true);
    expect(
      rules.some(
        (item) =>
          item.ref.startsWith('E2') &&
          item.rules[0].formulae[0].includes('اختيار من متعدّد'),
      ),
    ).toBe(true);
  });
});
