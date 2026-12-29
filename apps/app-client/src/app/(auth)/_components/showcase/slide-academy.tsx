import { useLocale, useTranslations } from "next-intl";

const COURSES = [
  {
    key: "course1",
    bg: "var(--blue-100)",
    art: (
      <>
        <path
          d="M46 15 34 24l12 9M74 15l12 9-12 9"
          fill="none"
          stroke="var(--blue-600)"
          strokeWidth="3"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M64 12 56 36"
          stroke="var(--coral-500)"
          strokeWidth="3"
          strokeLinecap="round"
        />
      </>
    ),
  },
  {
    key: "course2",
    bg: "var(--blue-900)",
    art: (
      <>
        <rect
          x="30"
          y="10"
          width="60"
          height="28"
          rx="6"
          fill="none"
          stroke="var(--blue-300)"
          strokeWidth="2.5"
        />
        <path d="M30 19h60" stroke="var(--blue-300)" strokeWidth="2.5" />
        <rect x="37" y="24" width="22" height="8" rx="3" fill="var(--blue-300)" />
        <circle cx="78" cy="28" r="4.5" fill="var(--coral-500)" />
      </>
    ),
  },
  {
    key: "course3",
    bg: "var(--coral-100)",
    art: (
      <>
        <path
          d="M40 11h30a6 6 0 0 1 6 6v9a6 6 0 0 1-6 6H54l-9 7v-7h-5a6 6 0 0 1-6-6v-9a6 6 0 0 1 6-6Z"
          fill="none"
          stroke="var(--coral-700)"
          strokeWidth="2.5"
          strokeLinejoin="round"
        />
        <path
          d="M43 19h24M43 25h14"
          stroke="var(--coral-700)"
          strokeWidth="2.5"
          strokeLinecap="round"
        />
      </>
    ),
  },
] as const;

export function SlideAcademy() {
  const t = useTranslations("auth.art.academy");
  const dir = useLocale() === "ar" ? "rtl" : "ltr";

  return (
    <div className="relative h-[420px] w-[520px] select-none" dir={dir}>
      <div className="absolute inset-x-[36px] top-[34px] h-[300px] overflow-hidden rounded-[22px] bg-white shadow-[0_40px_80px_-30px_rgba(1,20,60,0.65)] ring-1 ring-white/40">
        <div className="flex h-9 items-center gap-2 border-b border-[var(--blue-100)] bg-[var(--blue-50)] px-3">
          <span className="flex gap-1.5" aria-hidden>
            <i className="size-2.5 rounded-full bg-[var(--blue-200)]" />
            <i className="size-2.5 rounded-full bg-[var(--blue-200)]" />
            <i className="size-2.5 rounded-full bg-[var(--blue-200)]" />
          </span>
          <span
            className="mx-auto flex items-center gap-1.5 rounded-full bg-white px-3 py-0.5 text-[10px] text-[var(--blue-900)]/60 ring-1 ring-[var(--blue-100)]"
            dir="ltr"
          >
            <svg viewBox="0 0 16 16" className="size-2.5" aria-hidden>
              <path
                d="M5 7V5a3 3 0 016 0v2M4 7h8v6H4z"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.6"
              />
            </svg>
            alnour-academy.academyos.example
          </span>
        </div>

        <div className="flex items-center justify-between px-4 py-2.5">
          <span className="flex items-center gap-2">
            <span className="grid size-6 place-items-center rounded-lg bg-[var(--blue-950)] text-[11px] font-bold text-white">
              {t("logoLetter")}
            </span>
            <span className="text-[11px] font-bold text-[var(--blue-950)]">
              {t("academy")}
            </span>
          </span>
          <span className="flex gap-3 text-[9.5px] text-[var(--blue-950)]/55">
            <span>{t("navCourses")}</span>
            <span>{t("navAbout")}</span>
          </span>
          <span className="rounded-full bg-[var(--blue-950)] px-2.5 py-1 text-[9px] font-semibold text-white">
            {t("cta")}
          </span>
        </div>

        <div className="mx-4 flex items-center justify-between overflow-hidden rounded-2xl bg-[var(--blue-50)] px-4 py-3.5 ring-1 ring-[var(--blue-100)]">
          <div className="space-y-1.5">
            <p className="text-[15px] leading-tight font-bold text-[var(--blue-950)]">
              {t.rich("hero", {
                mark: (chunks) => <span className="text-[var(--blue-600)]">{chunks}</span>,
              })}
              <i className="ms-0.5 inline-block size-1.5 rounded-full bg-[var(--coral-500)]" />
            </p>
            <p className="text-[9px] text-[var(--blue-950)]/55">
              {t("heroSub")}
            </p>
          </div>
          <span className="grid size-12 place-items-center rounded-2xl bg-white shadow-[0_8px_20px_-10px_rgba(1,20,60,0.35)] ring-1 ring-[var(--blue-100)]">
            <svg
              viewBox="0 0 24 24"
              className="size-6 text-[var(--blue-600)]"
              aria-hidden
            >
              <path
                d="M12 4.5L2.5 9.3 12 14l9.5-4.7z"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.7"
                strokeLinejoin="round"
              />
              <path
                d="M6.5 11.6v4.2c0 1.5 2.5 3 5.5 3s5.5-1.5 5.5-3v-4.2"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.7"
              />
            </svg>
          </span>
        </div>

        <div className="grid grid-cols-3 gap-2.5 px-4 pt-3">
          {COURSES.map((course) => (
            <div
              key={course.key}
              className="overflow-hidden rounded-xl ring-1 ring-[var(--blue-100)]"
            >
              <div className="h-12" style={{ background: course.bg }}>
                <svg
                  viewBox="0 0 120 48"
                  className="size-full"
                  preserveAspectRatio="xMidYMid slice"
                  aria-hidden
                >
                  {course.art}
                </svg>
              </div>
              <div className="space-y-1 p-1.5">
                <p className="truncate text-[9px] font-bold text-[var(--blue-950)]">
                  {t(`${course.key}.title`)}
                </p>
                <div className="flex items-center justify-between">
                  <span className="text-[8.5px] font-semibold text-[var(--blue-950)]">
                    {t(`${course.key}.price`)}
                  </span>
                  <span className="text-[8px] text-[var(--blue-950)]/45">
                    {t(`${course.key}.meta`)}
                  </span>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="showcase-float absolute end-[-6px] top-[0px] flex items-center gap-2.5 rounded-2xl bg-white/95 py-2 ps-2 pe-3.5 shadow-[0_18px_40px_-16px_rgba(1,20,60,0.55)] backdrop-blur">
        <span className="relative grid size-8 place-items-center rounded-full bg-[var(--coral-100)] text-[11px] font-bold text-[var(--coral-700)]">
          {t("joinedLetter")}
          <i className="absolute -bottom-0.5 -end-0.5 size-3 rounded-full border-2 border-white bg-[#34a06a]" />
        </span>
        <span className="space-y-0.5">
          <span className="block text-[10.5px] font-bold text-[var(--blue-950)]">
            {t("joined")}
          </span>
          <span className="block text-[9px] text-[var(--blue-950)]/50">
            {t("joinedSub")}
          </span>
        </span>
      </div>

      <div className="showcase-float-slow absolute start-[-18px] top-[282px] w-[214px] overflow-hidden rounded-2xl bg-[var(--blue-950)] shadow-[0_28px_60px_-20px_rgba(1,10,40,0.8)] ring-1 ring-white/10">
        <div className="relative h-[112px] bg-[radial-gradient(120%_90%_at_30%_20%,var(--blue-800),#06122b)]">
          <span
            className="showcase-watermark absolute top-6 start-4 rotate-[-12deg] text-[10px] font-semibold tracking-wider text-white/25"
            dir="ltr"
          >
            010•••5678
          </span>
          <span className="absolute inset-0 grid place-items-center">
            <span className="grid size-10 place-items-center rounded-full bg-white/12 ring-1 ring-white/35 backdrop-blur">
              <svg
                viewBox="0 0 12 12"
                className="ms-0.5 size-3.5 text-white"
                aria-hidden
              >
                <path d="M3.5 2.5v7l6-3.5z" fill="currentColor" />
              </svg>
            </span>
          </span>
          <span className="absolute top-2 end-2 flex items-center gap-1 rounded-full bg-black/35 px-2 py-0.5 text-[8.5px] font-semibold text-white">
            <svg viewBox="0 0 16 16" className="size-2.5" aria-hidden>
              <path
                d="M8 1.5l5 2v4c0 3.2-2.1 5.7-5 7-2.9-1.3-5-3.8-5-7v-4z"
                fill="currentColor"
              />
            </svg>
            {t("protected")}
          </span>
        </div>
        <div className="space-y-1.5 px-3 py-2">
          <p className="text-[10px] font-bold text-white">
            {t("lesson")}
          </p>
          <div className="h-1 overflow-hidden rounded-full bg-white/15">
            <div className="showcase-progress h-full w-[68%] rounded-full bg-[var(--coral-500)]" />
          </div>
        </div>
      </div>

      <div className="showcase-float absolute end-[6px] top-[316px] flex items-center gap-2 rounded-2xl bg-white py-2 ps-2 pe-3 shadow-[0_18px_40px_-16px_rgba(1,20,60,0.55)] [animation-delay:-2s]">
        <span className="relative grid size-9 place-items-center">
          <svg viewBox="0 0 36 36" className="absolute inset-0" aria-hidden>
            <circle cx="18" cy="15" r="11" fill="var(--blue-600)" />
            <circle
              cx="18"
              cy="15"
              r="8"
              fill="none"
              stroke="white"
              strokeOpacity=".5"
              strokeDasharray="2 2"
            />
            <path
              d="M11 24l-2 9 5-2.5 3 3.5 1-8M25 24l2 9-5-2.5-3 3.5-1-8"
              fill="var(--blue-300)"
            />
          </svg>
          <svg
            viewBox="0 0 12 12"
            className="relative -mt-1.5 size-3 text-white"
            aria-hidden
          >
            <path
              d="M2.5 6.2l2.3 2.3 4.7-5"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
            />
          </svg>
        </span>
        <span className="space-y-0.5">
          <span className="block text-[10.5px] font-bold text-[var(--blue-950)]">
            {t("certificate")}
          </span>
          <span className="block text-[9px] text-[var(--blue-950)]/50">
            {t("certificateSub")}
          </span>
        </span>
      </div>
    </div>
  );
}
