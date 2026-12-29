import { EntitlementDocument } from 'src/domains/courses/access/schemas/entitlement.schema';
import { JoinCodeDocument } from 'src/domains/courses/access/schemas/join-code.schema';
import { StudentGroupDocument } from 'src/domains/courses/access/schemas/student-group.schema';
import { GroupStats } from 'src/domains/courses/access/services';
import { ApiEntitlement, ApiJoinCode, ApiStudentGroup } from './access.model';

const idOrNull = (value: unknown): string | null => (value ? String(value) : null);

export function toApiGroup(group: StudentGroupDocument & { stats?: GroupStats }): ApiStudentGroup {
  return {
    _id: String(group._id),
    scid: group.scid,
    name: group.name,
    color: group.color ?? null,
    stats: group.stats ?? null,
    createdAt: group.createdAt,
  };
}

export function toApiEntitlement(row: EntitlementDocument): ApiEntitlement {
  const course = row.course as unknown as { _id: unknown; title?: string; slug?: string } | null;

  return {
    _id: String(row._id),
    scid: row.scid,
    scope: row.scope,
    course: course?.title ? { _id: String(course._id), title: course.title, slug: course.slug ?? '' } : null,
    courses: ((row.courses ?? []) as unknown as { _id: unknown; title?: string; slug?: string }[])
      .filter((item) => item?.title)
      .map((item) => ({ _id: String(item._id), title: item.title!, slug: item.slug ?? '' })),
    source: row.source,
    student: idOrNull(row.platformAccount),
    group: idOrNull(row.group),
    startsAt: row.startsAt,
    endsAt: row.endsAt ?? null,
  };
}

export function toApiJoinCode(code: JoinCodeDocument): ApiJoinCode {
  return {
    _id: String(code._id),
    scid: code.scid,
    code: code.code,
    maxUses: code.maxUses,
    uses: code.uses,
    expiresAt: code.expiresAt,
    disabled: code.disabled,
    active: !code.disabled && code.uses < code.maxUses && code.expiresAt.getTime() > Date.now(),
  };
}
