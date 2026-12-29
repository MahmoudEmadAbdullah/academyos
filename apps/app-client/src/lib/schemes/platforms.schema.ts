import { z } from "zod";
import { SUBDOMAIN_PATTERN } from "@academyos/constants";

const ROUTE_RESERVED = new Set(["new"]);

const subdomainField = z
  .string()
  .trim()
  .min(3, "٣ حروف على الأقل")
  .max(30, "٣٠ حرف كحد أقصى")
  .regex(SUBDOMAIN_PATTERN, "حروف إنجليزية صغيرة وأرقام وشرطات بس، ومايبدأش أو ينتهي بشرطة")
  .refine((value) => !ROUTE_RESERVED.has(value.toLowerCase()), "هذا الاسم محجوز");

export const createPlatformSchema = z.object({
  name: z.string().trim().min(2, "الاسم قصير أوي").max(80, "الاسم طويل أوي"),
  subdomain: subdomainField,
  description: z.string().trim().max(200, "الوصف طويل أوي").optional(),
  country: z.string().trim().optional(),
  currency: z.string().trim().optional(),
  locale: z.string().trim().optional(),
});

export type CreatePlatformFormInput = z.infer<typeof createPlatformSchema>;

export const platformGeneralSchema = z.object({
  name: z.string().trim().min(2, "الاسم قصير أوي").max(80, "الاسم طويل أوي"),
  description: z.string().trim().max(200, "الوصف طويل أوي").optional(),
  country: z.string().trim().optional(),
  currency: z.string().trim().optional(),
});

export type PlatformGeneralInput = z.infer<typeof platformGeneralSchema>;

export const subdomainSchema = z.object({
  subdomain: subdomainField,
});

export type SubdomainInput = z.infer<typeof subdomainSchema>;

export const domainSchema = z.object({
  domain: z
    .string()
    .trim()
    .toLowerCase()
    .min(4, "النطاق قصير أوي")
    .max(253, "النطاق طويل أوي")
    .regex(
      /^(?!-)[a-z0-9-]{1,63}(?<!-)(\.(?!-)[a-z0-9-]{1,63}(?<!-))+$/,
      "اكتب النطاق من غير https:// ومن غير مسار — مثال: academy.com",
    ),
});

export type DomainInput = z.infer<typeof domainSchema>;
