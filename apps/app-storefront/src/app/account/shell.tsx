import { PlatformShell } from '@/components/PlatformShell';
import type { StudentSummary } from '@/types/platform';

export async function AccountShell({
  student,
  children,
}: {
  student?: StudentSummary | null;
  children: React.ReactNode;
}) {
  return (
    <PlatformShell student={student} className="sc-container sc-account">
      {children}
    </PlatformShell>
  );
}
