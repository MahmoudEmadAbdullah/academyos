import { NextResponse, type NextRequest } from "next/server";

import { routing } from "@/i18n/routing";
import { submitContactMessage } from "@/lib/site-api";
import type { ContactResult } from "@/lib/support-channels";
import { visitorIp } from "@/lib/visitor-ip";

const digitsOf = (value: string) =>
  value
    .replace(/[٠-٩]/g, (digit) => String("٠١٢٣٤٥٦٧٨٩".indexOf(digit)))
    .replace(/[۰-۹]/g, (digit) => String("۰۱۲۳۴۵۶۷۸۹".indexOf(digit)))
    .replace(/[\s\-()]/g, "");

const EGYPT_MOBILE = /^0?1[0125]\d{8}$/;

export async function POST(request: NextRequest): Promise<NextResponse<ContactResult>> {
  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  const text = (key: string) => (typeof body?.[key] === "string" ? (body[key] as string).trim() : "");
  const locale = routing.locales.find((option) => option === text("locale")) ?? routing.defaultLocale;

  if (text("company")) return NextResponse.json({ status: "success" });

  const phone = digitsOf(text("phone")).replace(/^\+?20/, "");
  if (!EGYPT_MOBILE.test(phone)) return NextResponse.json({ status: "error", message: null, field: "phone" }, { status: 400 });

  const email = text("email");
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return NextResponse.json({ status: "error", message: null, field: "email" }, { status: 400 });

  const ip = visitorIp(request.headers);
  const result = await submitContactMessage(
    { name: text("name"), email, phone: `+20${phone.replace(/^0/, "")}`, message: text("message") },
    { locale, ip },
  );

  return result.ok
    ? NextResponse.json({ status: "success" })
    : NextResponse.json({ status: "error", message: result.message }, { status: 400 });
}

