import {
  Field,
  Float,
  ID,
  Int,
  ObjectType,
  registerEnumType,
} from '@nestjs/graphql';
import { BaseResponse } from 'src/gateways/shared/models/base-response.model';
import { ApiPaginationInfo } from '../../shared/models/pagination.model';
import { ApiExam, ApiGradedAnswer, ApiQuestion } from './exam.models';
import { PaperScanProblem, PaperScanStatus, PaperStudentCodeIssue } from '@academyos/enums';

registerEnumType(PaperScanStatus, { name: 'ApiPaperScanStatus' });
registerEnumType(PaperScanProblem, { name: 'ApiPaperScanProblem' });
registerEnumType(PaperStudentCodeIssue, { name: 'ApiPaperStudentCodeIssue' });

@ObjectType()
export class ApiPaperPoint {
  @Field(() => Float) x: number;
  @Field(() => Float) y: number;
}

@ObjectType()
export class ApiPaperRect {
  @Field(() => Float) x: number;
  @Field(() => Float) y: number;
  @Field(() => Float) w: number;
  @Field(() => Float) h: number;
}

@ObjectType()
export class ApiPaperChoice {
  @Field(() => String, { description: 'معرّف الاختيار، أو true/false' })
  value: string;
  @Field(() => String) label: string;
  @Field(() => Float) cx: number;
  @Field(() => Float) cy: number;
}

@ObjectType()
export class ApiPaperBubbleRow {
  @Field(() => ID) question: string;
  @Field(() => Int) number: number;
  @Field(() => Float, { description: 'حرف الرقم اليمين' }) x: number;
  @Field(() => Float) y: number;
  @Field(() => [ApiPaperChoice]) choices: ApiPaperChoice[];
}

@ObjectType()
export class ApiPaperStudentCodeGrid {
  @Field(() => ApiPaperRect, {
    description: 'المنطقة كلها — فوق الأسئلة في الصفحة الأولى',
  })
  area: ApiPaperRect;
  @Field(() => [ApiPaperBubbleRow], {
    description: 'صفّ لكل رقم من فوق لتحت، ودواير ٠–٩',
  })
  rows: ApiPaperBubbleRow[];
  @Field(() => [ApiPaperRect], {
    description: 'خانات كتابة الرقم بالإيد — من الشمال لليمين',
  })
  writeBoxes: ApiPaperRect[];
}

@ObjectType({
  description:
    'ثوابت الورقة: المقاس والعلامات ومربّعات الكود — نفس اللي السيرفر بيقرا بيه',
})
export class ApiPaperGeometry {
  @Field(() => Float) pageWidth: number;
  @Field(() => Float) pageHeight: number;
  @Field(() => Float) markerSize: number;
  @Field(() => [ApiPaperPoint], {
    description: 'مراكز العلامات: فوق-شمال، فوق-يمين، تحت-يمين، تحت-شمال',
  })
  markers: ApiPaperPoint[];
  @Field(() => [ApiPaperRect], { description: 'مربّعات الكود بترتيب البتّات' })
  codeCells: ApiPaperRect[];
  @Field(() => Float) bubbleRadius: number;
  @Field(() => Float) bubbleRowHeight: number;
  @Field(() => ApiPaperRect, {
    description: 'خانة «الاسم» في الورقة الاحتياطية',
  })
  nameBox: ApiPaperRect;
  @Field(() => ApiPaperStudentCodeGrid, {
    description: 'رقم الطالب بالدواير في الورقة العامّة',
  })
  studentCode: ApiPaperStudentCodeGrid;
}

@ObjectType()
export class ApiPaperBox {
  @Field(() => ID) question: string;
  @Field(() => Int) number: number;
  @Field(() => Int) lines: number;
  @Field(() => Float) x: number;
  @Field(() => Float) y: number;
  @Field(() => Float) w: number;
  @Field(() => Float) h: number;
}

@ObjectType()
export class ApiPaperLayoutPage {
  @Field(() => [ApiPaperBubbleRow]) bubbles: ApiPaperBubbleRow[];
  @Field(() => [ApiPaperBox]) boxes: ApiPaperBox[];
}

@ObjectType()
export class ApiPaperFormLayout {
  @Field(() => ID) form: string;
  @Field(() => Int) index: number;
  @Field(() => Int) version: number;
  @Field(() => [ApiPaperLayoutPage]) pages: ApiPaperLayoutPage[];
}

@ObjectType()
export class ApiPaperSheetPage {
  @Field(() => String, {
    description: 'الكود مكتوب للعين — بيتطبع تحت المربّعات',
  })
  label: string;
  @Field(() => [Boolean], { description: 'بتّات الكود بترتيب `codeCells`' })
  bits: boolean[];
}

@ObjectType()
export class ApiPaperSheet {
  @Field(() => ID, {
    nullable: true,
    description: 'فاضي = ورقة احتياطية من غير اسم',
  })
  platformAccount: string | null;
  @Field(() => Int, { nullable: true, description: 'رقم النسخة الاحتياطية' })
  copy: number | null;
  @Field(() => Boolean, {
    description: 'ورقة عامّة: رقم الطالب بالدواير في الصفحة الأولى',
  })
  generic: boolean;
  @Field(() => String, { nullable: true }) name: string | null;
  @Field(() => Int) formIndex: number;
  @Field(() => [ApiPaperSheetPage]) pages: ApiPaperSheetPage[];
}

@ObjectType()
export class ApiPaperSheets {
  @Field(() => ApiPaperGeometry) geometry: ApiPaperGeometry;
  @Field(() => [ApiPaperFormLayout]) forms: ApiPaperFormLayout[];
  @Field(() => [ApiPaperSheet], { description: 'مرتّبة بالاسم' })
  sheets: ApiPaperSheet[];
}

@ObjectType()
export class ApiPaperSheetsResponse extends BaseResponse {
  @Field(() => ApiPaperSheets, { nullable: true }) data?: ApiPaperSheets;
}

@ObjectType()
export class ApiPaperUploadUrl {
  @Field(() => String) uploadUrl: string;
  @Field(() => String) key: string;
  @Field(() => Int) expiresInSec: number;
}

@ObjectType()
export class ApiPaperUploadUrlResponse extends BaseResponse {
  @Field(() => ApiPaperUploadUrl, { nullable: true }) data?: ApiPaperUploadUrl;
}

@ObjectType()
export class ApiPaperScanPage {
  @Field(() => Int) index: number;
  @Field(() => PaperScanStatus) status: PaperScanStatus;
  @Field(() => PaperScanProblem, { nullable: true })
  problem: PaperScanProblem | null;
  @Field(() => String, { nullable: true }) name: string | null;
  @Field(() => Int, {
    nullable: true,
    description: '٠ = الصفحة الأولى من ورقة الطالب',
  })
  sheetPage: number | null;
  @Field(() => Int) review: number;
  @Field(() => Int, { nullable: true }) copy: number | null;
}

@ObjectType()
export class ApiPaperScan {
  @Field(() => ID) _id: string;
  @Field(() => String) mimetype: string;
  @Field(() => Int) sizeInBytes: number;
  @Field(() => PaperScanStatus) status: PaperScanStatus;
  @Field(() => PaperScanProblem, { nullable: true })
  problem: PaperScanProblem | null;
  @Field(() => [ApiPaperScanPage]) pages: ApiPaperScanPage[];
  @Field(() => Date, { nullable: true }) createdAt?: Date;
  @Field(() => Date, { nullable: true }) processedAt: Date | null;
}

@ObjectType()
export class ApiPaperScansResponse extends BaseResponse {
  @Field(() => [ApiPaperScan]) data: ApiPaperScan[];
}

@ObjectType()
export class ApiPaperMissingStudent {
  @Field(() => ID) platformAccount: string;
  @Field(() => String, { nullable: true }) name: string | null;
}

@ObjectType()
export class ApiPaperAiStats {
  @Field(() => Boolean, { description: 'مزوّد الصور مُعدّ على البيئة دي' })
  configured: boolean;
  @Field(() => Int, { description: 'إجابات خدت اقتراحًا من النموذج' })
  suggested: number;
  @Field(() => Int, { description: 'اقتراحات راجعها مصحّح' }) checked: number;
  @Field(() => Int, { description: 'منها الفرق نصّ درجة أو أقل' })
  agreed: number;
}

@ObjectType()
export class ApiPaperProgress {
  @Field(() => Int) students: number;
  @Field(() => Int) printed: number;
  @Field(() => Int) received: number;
  @Field(() => Int) complete: number;
  @Field(() => [ApiPaperMissingStudent]) missing: ApiPaperMissingStudent[];
  @Field(() => Int) marksToReview: number;
  @Field(() => Int) essaysToGrade: number;
  @Field(() => Int, {
    description: 'أوراق احتياطية اتقرت ومستنّية تتسند لطالب',
  })
  unassigned: number;
  @Field(() => ApiPaperAiStats) ai: ApiPaperAiStats;
  @Field(() => [ApiPaperScan]) scans: ApiPaperScan[];
}

@ObjectType()
export class ApiPaperProgressResponse extends BaseResponse {
  @Field(() => ApiPaperProgress, { nullable: true }) data?: ApiPaperProgress;
}

@ObjectType()
export class ApiPaperMarkRow {
  @Field(() => ID) attempt: string;
  @Field(() => String, { nullable: true }) name: string | null;
  @Field(() => Int) number: number;
  @Field(() => ApiQuestion) question: ApiQuestion;
  @Field(() => ApiGradedAnswer) answer: ApiGradedAnswer;
}

@ObjectType()
export class ApiPaperMarksResponse extends BaseResponse {
  @Field(() => [ApiPaperMarkRow]) data: ApiPaperMarkRow[];
  @Field(() => ApiPaginationInfo) pagination: ApiPaginationInfo;
}

@ObjectType()
export class ApiPaperLooseCopy {
  @Field(() => Int) copy: number;
  @Field(() => Int) formIndex: number;
  @Field(() => Int) read: number;
  @Field(() => Int) pages: number;
  @Field(() => String, {
    nullable: true,
    description: 'قصاصة خانة الاسم — رابط موقّع قصير',
  })
  nameCropUrl: string | null;
  @Field(() => Boolean) generic: boolean;
  @Field(() => String, {
    nullable: true,
    description: 'قصاصة رقم الطالب (العامّة)',
  })
  codeCropUrl: string | null;
  @Field(() => String, {
    nullable: true,
    description: 'الرقم اللي اتقرا — `?` للصفّ مش الواضح',
  })
  codeRead: string | null;
  @Field(() => PaperStudentCodeIssue, {
    nullable: true,
    description: 'ليه ماتسندتش لوحدها',
  })
  codeIssue: PaperStudentCodeIssue | null;
}

@ObjectType({ description: 'كشف أرقام الطلاب للورقة العامّة' })
export class ApiPaperStudentCode {
  @Field(() => ID) platformAccount: string;
  @Field(() => String, { nullable: true }) name: string | null;
  @Field(() => String) studentCode: string;
}

@ObjectType()
export class ApiPaperStudentCodesResponse extends BaseResponse {
  @Field(() => [ApiPaperStudentCode]) data: ApiPaperStudentCode[];
}

@ObjectType()
export class ApiPaperLooseCopiesResponse extends BaseResponse {
  @Field(() => [ApiPaperLooseCopy]) data: ApiPaperLooseCopy[];
}

@ObjectType()
export class ApiPaperScanLink {
  @Field(() => String, {
    description: 'بيتحطّ بعد # في رابط `/scan` — مابيترجعش تاني',
  })
  token: string;
  @Field(() => Date) expiresAt: Date;
}

@ObjectType()
export class ApiPaperScanLinkResponse extends BaseResponse {
  @Field(() => ApiPaperScanLink, { nullable: true }) data?: ApiPaperScanLink;
}

@ObjectType()
export class ApiPaperScanLinkInfo {
  @Field(() => String) examTitle: string;
  @Field(() => Date) expiresAt: Date;
}

@ObjectType()
export class ApiPaperScanLinkInfoResponse extends BaseResponse {
  @Field(() => ApiPaperScanLinkInfo, { nullable: true })
  data?: ApiPaperScanLinkInfo;
}

@ObjectType()
export class ApiPaperExamOverview {
  @Field(() => ApiExam) exam: ApiExam;
  @Field(() => Int) printed: number;
  @Field(() => Int) received: number;
  @Field(() => Int) graded: number;
  @Field(() => Float, { nullable: true }) average: number | null;
  @Field(() => Int, { description: 'تحت حدّ المتابعة (٦٠٪) من المصحّح' })
  below: number;
  @Field(() => Int) marksToReview: number;
  @Field(() => Int) essaysToGrade: number;
  @Field(() => Int) unassigned: number;
}

@ObjectType()
export class ApiPaperOverviewResponse extends BaseResponse {
  @Field(() => [ApiPaperExamOverview]) data: ApiPaperExamOverview[];
}

@ObjectType()
export class ApiPaperReviewCountResponse extends BaseResponse {
  @Field(() => Int) count: number;
}
