import { getTranslations } from "next-intl/server";

export async function TeacherSite() {
  const t = await getTranslations("hero.site");

  const courses = [
    {
      name: t("course1"),
      meta: t("course1Meta"),
      price: "450 EGP",
      bg: "#E3EEFF",
      art: (
        <>
          <path d="M70 24 48 42l22 18M130 24l22 18-22 18" fill="none" stroke="#0568E9" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M108 20 92 64" stroke="#F87A60" strokeWidth="5" strokeLinecap="round" />
        </>
      ),
    },
    {
      name: t("course2"),
      meta: t("course2Meta"),
      price: "600 EGP",
      bg: "#013C8E",
      art: (
        <>
          <rect x="40" y="16" width="120" height="52" rx="10" fill="none" stroke="#6DA5FB" strokeWidth="4" />
          <path d="M40 32h120" stroke="#6DA5FB" strokeWidth="4" />
          <rect x="54" y="42" width="44" height="16" rx="5" fill="#6DA5FB" />
          <circle cx="134" cy="50" r="9" fill="#F87A60" />
        </>
      ),
    },
    {
      name: t("course3"),
      meta: t("course3Meta"),
      price: "300 EGP",
      bg: "#FFE4DF",
      art: (
        <>
          <path d="M36 20h62a10 10 0 0 1 10 10v18a10 10 0 0 1-10 10H62L46 70V58H36a10 10 0 0 1-10-10V30a10 10 0 0 1 10-10Z" fill="none" stroke="#BC442C" strokeWidth="4" strokeLinejoin="round" />
          <path d="M44 34h46M44 44h28" stroke="#BC442C" strokeWidth="4" strokeLinecap="round" />
          <rect x="120" y="30" width="56" height="34" rx="12" fill="#0568E9" />
        </>
      ),
    },
  ];

  return (
    <div className="ts">
      <div className="ts-head">
        <span className="ts-logo">
          <i>{t("logoLetter")}</i>
          {t("academy")}
        </span>
        <span className="ts-nav">
          <span>{t("navCourses")}</span>
          <span>{t("navAbout")}</span>
          <span>{t("navPractice")}</span>
        </span>
        <span className="b">{t("enroll")}</span>
      </div>

      <div className="ts-hero">
        <div>
          <h3>
            {t("titleA")}
            <br />
            {t("titleB")}
          </h3>
          <p>{t("text")}</p>
          <div className="ts-tags">
            <span>{t("tag1")}</span>
            <span>{t("tag2")}</span>
            <span>{t("tag3")}</span>
          </div>
        </div>
        <div className="ts-art">
          <svg viewBox="0 0 320 200" width="100%" height="100%" preserveAspectRatio="xMidYMid slice">
            <circle cx="250" cy="40" r="90" fill="#C4DBFE" />
            <rect x="34" y="118" width="150" height="56" rx="28" fill="#0568E9" />
            <rect x="76" y="46" width="176" height="112" rx="16" fill="#fff" stroke="#013C8E" strokeWidth="3" />
            <circle cx="164" cy="92" r="22" fill="#013C8E" />
            <path d="m158 82 16 10-16 10Z" fill="#fff" />
            <rect x="94" y="132" width="140" height="8" rx="4" fill="#C4DBFE" />
            <rect x="94" y="132" width="86" height="8" rx="4" fill="#F87A60" />
            <rect x="250" y="150" width="46" height="46" rx="12" fill="#fff" />
          </svg>
        </div>
      </div>

      <div className="ts-courses">
        {courses.map((course) => (
          <div className="cc" key={course.name}>
            <div className="cv" style={{ background: course.bg }}>
              <svg viewBox="0 0 200 84" width="100%" height="100%" preserveAspectRatio="xMidYMid slice">
                {course.art}
              </svg>
            </div>
            <div className="bd">
              <b>{course.name}</b>
              <div className="ft">
                <span>{course.meta}</span>
                <span className="num">{course.price}</span>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
