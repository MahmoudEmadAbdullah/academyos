import { Field, ID, InputType, Int } from '@nestjs/graphql';
import { IsInt, IsNotEmpty, IsOptional, IsString, Max, MaxLength, Min } from 'class-validator';
import { PAYMENT_PROOF_MAX_BYTES } from '@academyos/constants';

@InputType('ApiCreateOrderInput')
export class ApiCreateOrderInput {
  @Field(() => String) @IsString() host: string;
  @Field(() => ID) @IsString() offer: string;
  @Field(() => ID, { description: 'طريقة الدفع' }) @IsString() method: string;

  @Field(() => String, { nullable: true, description: 'كود كوبون — فاضي = من غير خصم' })
  @IsOptional() @IsString() @MaxLength(40) coupon?: string | null;

  @Field(() => String, { nullable: true, description: 'رابط مقالة المدوّنة اللي جابت الطالب (كوكي الستورفرونت) — غير منشورة أو غريبة = بيتجاهل' })
  @IsOptional() @IsString() @MaxLength(200) blogSource?: string | null;
}

@InputType('ApiPreviewCouponInput')
export class ApiPreviewCouponInput {
  @Field(() => String) @IsString() host: string;
  @Field(() => ID) @IsString() offer: string;
  @Field(() => String) @IsString() @IsNotEmpty() @MaxLength(40) code: string;
}

@InputType('ApiSubmitPaymentProofInput')
export class ApiSubmitPaymentProofInput {
  @Field(() => String) @IsString() host: string;
  @Field(() => String) @IsString() code: string;

  @Field(() => String, { description: 'الرقم أو الحساب اللي اتحوّل منه' })
  @IsString() @IsNotEmpty() @MaxLength(40) senderNumber: string;

  @Field(() => String, { nullable: true, description: 'رقم العملية من رسالة التأكيد' })
  @IsOptional() @IsString() @MaxLength(60) reference?: string | null;

  @Field(() => Int, { nullable: true, description: 'اختياري — المبلغ المحوَّل بالقروش. النموذج مابقاش بيسأل عنه' })
  @IsOptional() @IsInt() @Min(1) @Max(100_000_000) amountMinor?: number | null;

  @Field(() => String, { nullable: true }) @IsOptional() @IsString() @MaxLength(300) note?: string | null;

  @Field(() => String, { description: 'مفتاح صورة الإيصال — من `createPaymentProofUpload` بعد ما الرفع يخلص. إجباري' })
  @IsString() @IsNotEmpty() @MaxLength(300) receiptKey: string;
}

@InputType('ApiCreatePaymentProofUploadInput')
export class ApiCreatePaymentProofUploadInput {
  @Field(() => String) @IsString() host: string;
  @Field(() => String, { description: 'كود الطلب' }) @IsString() code: string;
  @Field(() => String, { description: 'jpeg أو png أو webp' }) @IsString() @MaxLength(60) mimetype: string;
  @Field(() => Int) @IsInt() @Min(1) @Max(PAYMENT_PROOF_MAX_BYTES) sizeInBytes: number;
}
