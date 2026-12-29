import type { Metadata } from "next";

import { RecoverFlow } from "./_components/recover-flow";

export const metadata: Metadata = {
  title: "استعادة كلمة المرور",
};

export default function ForgotPasswordPage() {
  return <RecoverFlow />;
}
