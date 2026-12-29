import { z } from "zod";

const PHONE_RE = /^[0-9+\s-]{6,20}$/;

export const identifierTypeSchema = z.enum(["PHONE", "EMAIL"]);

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
  type: identifierTypeSchema,
  identifier: z.string().trim().min(1),
  country: z.string().trim().optional(),
  password: z.string().min(1),
  deviceId: z.string().trim().min(1),
  deviceName: z.string().trim().optional(),
});

export type LoginCredentials = z.infer<typeof loginCredentialsSchema>;
