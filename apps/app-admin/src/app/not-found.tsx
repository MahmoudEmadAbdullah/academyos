import Link from "next/link";
import { IconCompass } from "@easy-edu/icons";

import { Button } from "@academyos/frontend-shared/components/ui/button";
import { IconBadge } from "@/components/custom/icon-badge";
import { HOME_ROUTE } from "@/lib/constants/auth.constant";

export default function NotFound() {
  return (
    <main
      data-moment
      className="flex min-h-svh flex-col items-center justify-center gap-4 px-6 text-center"
    >
      <IconBadge icon={IconCompass} size="lg" />
      <p data-num className="text-6xl font-bold text-primary">
        404
      </p>
      <h1 className="text-xl font-semibold">هذه الصفحة غير موجودة</h1>
      <p className="max-w-sm text-sm text-muted-foreground">
        ربما تغيّر الرابط أو حُذفت الصفحة. عُد إلى لوحة التحكم وتابع من هناك.
      </p>
      <Button nativeButton={false} render={<Link href={HOME_ROUTE} />}>
        العودة إلى لوحة التحكم
      </Button>
    </main>
  );
}
