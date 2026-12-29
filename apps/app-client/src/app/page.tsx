import { redirect } from "next/navigation";

import { auth } from "@/auth";
import { HOME_ROUTE, LOGIN_ROUTE } from "@/lib/constants/auth.constant";

export default async function RootPage() {
  const session = await auth();
  redirect(session?.accessToken && !session.error ? HOME_ROUTE : LOGIN_ROUTE);
}
