import { Skeleton } from "@academyos/frontend-shared/components/ui/skeleton";

export default function PlatformLoading() {
  return (
    <div className="mx-auto max-w-4xl space-y-4">
      <Skeleton className="h-32 rounded-xl" />
      <Skeleton className="h-40 rounded-xl" />
    </div>
  );
}
