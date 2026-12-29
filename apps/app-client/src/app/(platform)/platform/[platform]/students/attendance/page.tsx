import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";

import { AttendanceDesk } from "../../courses/_components/schedule/attendance-desk";
import { AttendanceOverview } from "../../courses/_components/schedule/attendance-overview";

export const metadata: Metadata = { title: "تسجيل الحضور" };

export default async function AttendancePage() {
  const t = await getTranslations("nav");
  return (
    <div className="space-y-5">
      <header className="space-y-1">
        <h1 className="text-2xl font-semibold tracking-tight">{t("scheduleNav.attendance")}</h1>
        <p className="text-sm text-muted-foreground">{t("scheduleNav.attendanceHint")}</p>
      </header>
      <AttendanceDesk />
      <section className="space-y-3 border-t pt-5" aria-labelledby="attendance-log">
        <h2 id="attendance-log" className="text-lg font-semibold">
          {t("scheduleNav.attendanceLog")}
        </h2>
        <AttendanceOverview />
      </section>
    </div>
  );
}
