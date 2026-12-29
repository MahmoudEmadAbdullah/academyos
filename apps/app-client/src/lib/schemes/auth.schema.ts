import { CUSTOMER_SEGMENTS, HEARD_FROM_OPTIONS, STUDENT_BANDS } from "@/lib/constants/marketing.constant";
import { z } from "zod";

const PHONE_RE = /^[0-9+\s-]{6,20}$/;

export const identifierTypeSchema = z.enum(["PHONE", "EMAIL"]);

export const identifierSchema = z
  .object({
    type: identifierTypeSchema,
    identifier: z.string().trim().min(1, "الحقل مطلوب"),
    country: z.string().trim().optional(),
  })
  .superRefine((value, ctx) => {
    if (value.type === "EMAIL") {
      if (!z.string().email().safeParse(value.identifier).success) {
        ctx.addIssue({
          code: "custom",
          path: ["identifier"],
          message: "بريد إلكتروني غير صالح",
        });
      }
      return;
    }

    if (!PHONE_RE.test(value.identifier)) {
      ctx.addIssue({
        code: "custom",
        path: ["identifier"],
        message: "رقم هاتف غير صالح",
      });
    }
    if (!value.country) {
      ctx.addIssue({
        code: "custom",
        path: ["country"],
        message: "اختر الدولة",
      });
    }
  });

export type IdentifierInput = z.infer<typeof identifierSchema>;

export const otpSchema = z.object({
  otp: z
    .string()
    .trim()
    .regex(/^[0-9]{5}$/, "الرمز خمسة أرقام"),
});

export type OtpInput = z.infer<typeof otpSchema>;

const passwordSchema = z
  .string()
  .min(8, "كلمة المرور ٨ حروف على الأقل")
  .max(64, "كلمة المرور طويلة أوي");

export const profileSchema = z
  .object({
    fullname: z.string().trim().min(3, "الاسم قصير أوي").max(80, "الاسم طويل أوي"),
    gender: z.enum(["MALE", "FEMALE"], { message: "اختر النوع" }),
    dateOfBirth: z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/, "التاريخ بصيغة YYYY-MM-DD")
      .refine((value) => {
        const date = new Date(value);
        return !Number.isNaN(date.getTime()) && date < new Date();
      }, "تاريخ غير صالح"),
    password: passwordSchema,
    confirmPassword: z.string(),
    heardFrom: z.enum(HEARD_FROM_OPTIONS, { message: "يُرجى اختيار كيف عرفت أكاديمي أو إس" }),
    segment: z.enum(CUSTOMER_SEGMENTS).or(z.literal("")),
    students: z.enum(STUDENT_BANDS).or(z.literal("")),
  })
  .refine((value) => value.password === value.confirmPassword, {
    path: ["confirmPassword"],
    message: "كلمتا المرور غير متطابقتين",
  });

export type ProfileInput = z.infer<typeof profileSchema>;

export const newPasswordSchema = z
  .object({
    password: passwordSchema,
    confirmPassword: z.string(),
  })
  .refine((value) => value.password === value.confirmPassword, {
    path: ["confirmPassword"],
    message: "كلمتا المرور غير متطابقتين",
  });

export type NewPasswordInput = z.infer<typeof newPasswordSchema>;

export const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1, "كلمة المرور الحالية مطلوبة"),
    newPassword: passwordSchema,
    confirmPassword: z.string(),
  })
  .refine((value) => value.newPassword === value.confirmPassword, {
    path: ["confirmPassword"],
    message: "كلمتا المرور غير متطابقتين",
  })
  .refine((value) => value.currentPassword !== value.newPassword, {
    path: ["newPassword"],
    message: "يجب أن تختلف عن كلمة المرور الحالية",
  });

export type ChangePasswordInput = z.infer<typeof changePasswordSchema>;

export const accountSchema = z.object({
  fullname: z.string().trim().min(3, "الاسم قصير أوي").max(80, "الاسم طويل أوي"),
  gender: z.enum(["MALE", "FEMALE"], { message: "اختر النوع" }),
  dateOfBirth: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "التاريخ بصيغة YYYY-MM-DD")
    .refine((value) => {
      const date = new Date(value);
      return !Number.isNaN(date.getTime()) && date < new Date();
    }, "تاريخ غير صالح"),
  language: z.enum(["AR", "EN"], { message: "اختر اللغة" }),
});

export type AccountInput = z.infer<typeof accountSchema>;

export const loginSchema = z
  .object({
    type: identifierTypeSchema,
    identifier: z.string().trim().min(1, "الحقل مطلوب"),
    country: z.string().trim().optional(),
    password: z.string().min(1, "كلمة المرور مطلوبة"),
  })
  .superRefine((value, ctx) => {
    if (value.type === "EMAIL") {
      if (!z.string().email().safeParse(value.identifier).success) {
        ctx.addIssue({
          code: "custom",
          path: ["identifier"],
          message: "بريد إلكتروني غير صالح",
        });
      }
      return;
    }
    if (!PHONE_RE.test(value.identifier)) {
      ctx.addIssue({
        code: "custom",
        path: ["identifier"],
        message: "رقم هاتف غير صالح",
      });
    }
    if (!value.country) {
      ctx.addIssue({ code: "custom", path: ["country"], message: "اختر الدولة" });
    }
  });

export type LoginFormInput = z.infer<typeof loginSchema>;

export const loginCredentialsSchema = z.object({
  action: z.enum(["login", "register", "switch", "impersonate", "activate"]).default("login"),
  code: z.string().trim().max(200).optional(),
  accountId: z.string().trim().optional(),
  type: identifierTypeSchema.optional(),
  identifier: z.string().trim().optional(),
  country: z.string().trim().optional(),
  password: z.string().optional(),
  token: z.string().trim().optional(),
  fullname: z.string().trim().optional(),
  gender: z.enum(["MALE", "FEMALE"]).optional(),
  dateOfBirth: z.string().trim().optional(),
  referralCode: z.string().trim().max(40).optional(),
  referralVia: z.enum(["link", "code"]).optional(),
  heardFrom: z.string().trim().max(40).optional(),
  segment: z.string().trim().max(40).optional(),
  students: z.string().trim().max(20).optional(),
  attribution: z.string().max(4000).optional(),
  deviceId: z.string().trim().min(1),
  deviceName: z.string().trim().optional(),
});

export type LoginCredentials = z.infer<typeof loginCredentialsSchema>;
