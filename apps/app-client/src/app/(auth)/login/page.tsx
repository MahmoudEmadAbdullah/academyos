import type { Metadata } from "next";
import { cookies } from "next/headers";

import { readVault, toPublicAccount } from "@/lib/server/account-vault";

import { LoginScreen } from "./_components/login-screen";

export const metadata: Metadata = {
  title: "تسجيل الدخول",
};

export default async function LoginPage() {
  const accounts = (await readVault((await cookies()).getAll())).map(toPublicAccount);

  return <LoginScreen accounts={accounts} />;
}
