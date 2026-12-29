import { ImportRow, fold } from './parse-import-row.util';
import { QuestionType } from '@academyos/enums';

export const SHEET_OPTIONS = 6;

export const SHEET_TYPE_LABEL: Record<QuestionType, string> = {
  [QuestionType.MCQ]: 'اختيار من متعدّد',
  [QuestionType.TRUE_FALSE]: 'صح وخطأ',
  [QuestionType.ESSAY]: 'مقالي',
};
export const SHEET_DIFFICULTY_LABELS = ['سهل', 'متوسّط', 'صعب'] as const;

export type SheetRequirement = 'always' | QuestionType | 'optional';

export interface SheetColumn {
  key: Exclude<keyof ImportRow, 'options' | 'row'> | `option:${number}`;
  headerAr: string;
  headerEn: string;
  required: SheetRequirement;
  width: number;
  hint: string;
}

export const SHEET_COLUMNS: SheetColumn[] = [
  {
    key: 'type',
    headerAr: 'النوع',
    headerEn: 'type',
    required: 'always',
    width: 18,
    hint: 'اختر من القائمة: اختيار من متعدّد · صح وخطأ · مقالي',
  },
  {
    key: 'difficulty',
    headerAr: 'المستوى',
    headerEn: 'difficulty',
    required: 'always',
    width: 12,
    hint: 'اختر من القائمة: سهل · متوسّط · صعب',
  },
  {
    key: 'score',
    headerAr: 'الدرجة',
    headerEn: 'score',
    required: 'always',
    width: 10,
    hint: 'رقم أكبر من صفر. السؤال المقالي الذي له نقاط تصحيح تكون درجته مجموع نقاطه',
  },
  {
    key: 'text',
    headerAr: 'نص السؤال',
    headerEn: 'question',
    required: 'always',
    width: 52,
    hint: 'حتى ٢٠٠٠ حرف',
  },
  ...Array.from({ length: SHEET_OPTIONS }, (_, index): SheetColumn => ({
    key: `option:${index}`,
    headerAr: `اختيار ${index + 1}`,
    headerEn: `option ${index + 1}`,
    required: index < 2 ? QuestionType.MCQ : 'optional',
    width: 22,
    hint:
      index < 2
        ? 'يحتاج السؤال إلى اختيارين على الأقل'
        : 'اختيار إضافي — اتركه فارغًا إن لم تحتج إليه',
  })),
  {
    key: 'answer',
    headerAr: 'الإجابة الصح',
    headerEn: 'answer',
    required: 'always',
    width: 40,
    hint: 'اختيار من متعدّد: رقم الاختيار أو نصّه · صح وخطأ: صح أو خطأ · مقالي: الإجابة النموذجية',
  },
  {
    key: 'rubric',
    headerAr: 'نقاط التصحيح',
    headerEn: 'rubric',
    required: 'optional',
    width: 44,
    hint: 'للسؤال المقالي: كل نقطة في سطر (Alt+Enter) بالصيغة: النص = الدرجة',
  },
  {
    key: 'tags',
    headerAr: 'الوسوم',
    headerEn: 'tags',
    required: 'optional',
    width: 22,
    hint: 'افصل بينها بفاصلة — مثال: الباب الأول، مراجعة',
  },
  {
    key: 'explanation',
    headerAr: 'شرح الإجابة',
    headerEn: 'explanation',
    required: 'optional',
    width: 40,
    hint: 'يظهر للطالب بعد إعلان النتيجة',
  },
];

export const REQUIRED_MARK = ' *';

export const headerKey = (value: unknown): string =>
  fold(String(value ?? '').replace(/\*/g, '')).replace(/[٠-٩]/g, (digit) =>
    String('٠١٢٣٤٥٦٧٨٩'.indexOf(digit)),
  );

export const HEADER_LOOKUP: ReadonlyMap<string, SheetColumn> = new Map(
  SHEET_COLUMNS.flatMap((column) => [
    [headerKey(column.headerAr), column],
    [headerKey(column.headerEn), column],
  ]),
);

export const REQUIRED_HEADERS = SHEET_COLUMNS.filter(
  (column) => column.required === 'always',
);
