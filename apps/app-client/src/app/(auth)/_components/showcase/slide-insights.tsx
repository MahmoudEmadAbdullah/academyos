import { useLocale, useTranslations } from "next-intl";

const AREA =
  "M0 92 C30 86 48 70 78 72 S128 52 158 54 S208 30 238 34 S286 14 320 10 L320 120 L0 120 Z";
const LINE =
  "M0 92 C30 86 48 70 78 72 S128 52 158 54 S208 30 238 34 S286 14 320 10";

const PAYMENTS = [
  { src: "/payment-logos/instapay.png", name: "InstaPay" },
  { src: "/payment-logos/wallet.svg", name: "Wallet" },
  { src: "/payment-logos/paymob.png", name: "Paymob" },
  { src: "/payment-logos/bank-transfer.svg", name: "Bank transfer" },
];

export function SlideInsights() {
  const t = useTranslations("auth.art.insights");
  const dir = useLocale() === "ar" ? "rtl" : "ltr";

  return (
    <div className="relative h-[420px] w-[520px] select-none" dir={dir}>
      <div className="absolute inset-x-[36px] top-[34px] h-[300px] overflow-hidden rounded-[22px] bg-white p-5 shadow-[0_40px_80px_-30px_rgba(1,20,60,0.65)] ring-1 ring-white/40">
        <div className="flex items-start justify-between">
          <div className="space-y-1">
            <p className="text-[10.5px] font-medium text-[var(--blue-950)]/50">
              {t("revenueLabel")}
            </p>
            <p className="flex items-baseline gap-1.5 text-[26px] leading-none font-bold text-[var(--blue-950)]">
              {t("revenue")}
              <span className="text-[11px] font-semibold text-[var(--blue-950)]/45">
                {t("currency")}
              </span>
            </p>
          </div>
          <span className="flex items-center gap-1 rounded-full bg-[#22c55e]/12 px-2 py-1 text-[10px] font-bold text-[#15803d]">
            <svg viewBox="0 0 12 12" className="size-2.5" aria-hidden>
              <path
                d="M2.5 8.5l3-3 2 2 3-4M8 3.5h2.5V6"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.6"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
            {t("growth")}
          </span>
        </div>

        <svg
          viewBox="0 0 320 120"
          className="mt-3 h-[124px] w-full"
          preserveAspectRatio="none"
          aria-hidden
        >
          <defs>
            <linearGradient id="showcase-area" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="var(--blue-500)" stopOpacity=".32" />
              <stop offset="1" stopColor="var(--blue-500)" stopOpacity="0" />
            </linearGradient>
          </defs>
          {[30, 60, 90].map((y) => (
            <line
              key={y}
              x1="0"
              x2="320"
              y1={y}
              y2={y}
              stroke="var(--blue-100)"
              strokeDasharray="3 4"
            />
          ))}
          <path d={AREA} fill="url(#showcase-area)" />
          <path
            d={LINE}
            fill="none"
            stroke="var(--blue-600)"
            strokeWidth="2.6"
            strokeLinecap="round"
            className="showcase-draw"
            pathLength={1}
          />
          <circle
            cx="238"
            cy="34"
            r="5"
            fill="white"
            stroke="var(--coral-500)"
            strokeWidth="2.5"
          />
        </svg>
        <span className="absolute top-[86px] right-[96px] rounded-lg bg-[var(--blue-950)] px-2 py-1 text-[9px] font-semibold text-white shadow-lg">
          {t("weekTag")}
        </span>

        <div className="mt-3 grid grid-cols-2 gap-2.5">
          <div className="flex items-center gap-2.5 rounded-2xl bg-[var(--blue-50)] p-2.5">
            <span className="grid size-8 place-items-center rounded-xl bg-[var(--blue-600)] text-white">
              <svg viewBox="0 0 24 24" className="size-4" aria-hidden>
                <circle cx="9" cy="8" r="3.2" fill="currentColor" />
                <path
                  d="M3.5 19.5c.4-3.1 2.7-5.2 5.5-5.2s5.1 2.1 5.5 5.2z"
                  fill="currentColor"
                />
                <circle cx="16.8" cy="9" r="2.5" fill="var(--coral-300)" />
              </svg>
            </span>
            <span>
              <span className="block text-[14px] leading-tight font-bold text-[var(--blue-950)]">
                {t("students")}
              </span>
              <span className="block text-[9px] text-[var(--blue-950)]/50">
                {t("studentsLabel")}
              </span>
            </span>
          </div>
          <div className="flex items-center gap-2.5 rounded-2xl bg-[var(--coral-100)]/60 p-2.5">
            <span className="relative grid size-8 place-items-center">
              <svg
                viewBox="0 0 36 36"
                className="absolute inset-0 -rotate-90"
                aria-hidden
              >
                <circle
                  cx="18"
                  cy="18"
                  r="14"
                  fill="none"
                  stroke="var(--coral-100)"
                  strokeWidth="4.5"
                />
                <circle
                  cx="18"
                  cy="18"
                  r="14"
                  fill="none"
                  stroke="var(--coral-500)"
                  strokeWidth="4.5"
                  strokeLinecap="round"
                  pathLength={100}
                  strokeDasharray="87 100"
                />
              </svg>
            </span>
            <span>
              <span className="block text-[14px] leading-tight font-bold text-[var(--blue-950)]">
                {t("completion")}
              </span>
              <span className="block text-[9px] text-[var(--blue-950)]/50">
                {t("completionLabel")}
              </span>
            </span>
          </div>
        </div>
      </div>

      <div className="showcase-float absolute end-[-6px] top-[0px] w-[236px] rounded-2xl bg-white/95 p-2.5 shadow-[0_18px_40px_-16px_rgba(1,20,60,0.55)] backdrop-blur">
        <div className="flex items-center gap-2.5">
          <span className="grid size-8 shrink-0 place-items-center overflow-hidden rounded-xl bg-white ring-1 ring-[var(--blue-100)]">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/payment-logos/instapay.png"
              alt=""
              className="size-6 object-contain"
            />
          </span>
          <span className="min-w-0 flex-1 space-y-0.5">
            <span className="block truncate text-[10.5px] font-bold text-[var(--blue-950)]">
              {t("transferTitle")}
            </span>
            <span className="block text-[9px] text-[var(--blue-950)]/50">
              {t("transferSub")}
            </span>
          </span>
        </div>
        <div className="mt-2 flex gap-1.5">
          <span className="flex-1 rounded-lg bg-[var(--blue-600)] py-1 text-center text-[9.5px] font-semibold text-white">
            {t("accept")}
          </span>
          <span className="flex-1 rounded-lg bg-[var(--blue-50)] py-1 text-center text-[9.5px] font-semibold text-[var(--blue-900)]">
            {t("review")}
          </span>
        </div>
      </div>

      <div className="showcase-float-slow absolute start-[-14px] top-[300px] rounded-2xl bg-white p-2.5 shadow-[0_24px_50px_-18px_rgba(1,20,60,0.6)]">
        <p className="mb-1.5 px-0.5 text-[9.5px] font-bold text-[var(--blue-950)]">
          {t("payTitle")}
        </p>
        <div className="flex gap-1.5">
          {PAYMENTS.map((method) => (
            <span
              key={method.name}
              title={method.name}
              className="grid size-9 place-items-center rounded-xl bg-[var(--blue-50)]/70 ring-1 ring-[var(--blue-100)]"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={method.src} alt="" className="size-6 object-contain" />
            </span>
          ))}
        </div>
      </div>

      <div className="showcase-float absolute end-[14px] top-[312px] flex items-center gap-2 rounded-2xl bg-[var(--blue-950)] py-2 ps-2 pe-3.5 shadow-[0_18px_40px_-16px_rgba(1,10,40,0.8)] [animation-delay:-2.5s]">
        <span className="grid size-7 place-items-center rounded-full bg-[#22c55e]">
          <svg viewBox="0 0 12 12" className="size-3 text-white" aria-hidden>
            <path
              d="M2.5 6.2l2.3 2.3 4.7-5"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.9"
              strokeLinecap="round"
            />
          </svg>
        </span>
        <span className="space-y-0.5">
          <span className="block text-[10.5px] font-bold text-white">
            {t("unlockedTitle")}
          </span>
          <span className="block text-[9px] text-white/55">
            {t("unlockedSub")}
          </span>
        </span>
      </div>
    </div>
  );
}
