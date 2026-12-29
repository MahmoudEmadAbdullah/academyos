import { ImageResponse } from "next/og";

import { routing } from "@/i18n/routing";

export const alt = "AcademyOS — أكاديمي أو إس";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

export default function OpengraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          padding: 96,
          color: "#fff",
          background: "linear-gradient(135deg, #0568E9 0%, #06122B 55%, #06122B 100%)",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 28 }}>
          <svg width="120" height="120" viewBox="0 0 64 64" fill="none">
            <path d="M12 50 29.5 17Q32 12.5 34.5 17L52 50" stroke="#fff" strokeWidth="7.5" strokeLinecap="round" />
            <circle cx="32" cy="42" r="4.6" fill="#F87A60" />
          </svg>
          <div style={{ display: "flex", fontSize: 92, letterSpacing: -2 }}>
            <span style={{ opacity: 0.85 }}>academy</span>
            <span style={{ fontWeight: 700 }}>OS</span>
          </div>
        </div>
        <div style={{ marginTop: 44, fontSize: 46, lineHeight: 1.3, maxWidth: 900 }}>
          Your teaching platform, under your name.
        </div>
        <div style={{ marginTop: 18, fontSize: 28, opacity: 0.72 }}>Your domain · your courses · your students</div>
      </div>
    ),
    size,
  );
}
