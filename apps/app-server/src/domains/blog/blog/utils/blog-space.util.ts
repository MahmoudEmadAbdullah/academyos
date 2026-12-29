import { BadRequestException, NotFoundException } from '@nestjs/common';
import { Types } from 'mongoose';
import { BLOG_SPACE_PATTERN, isSiteSpace } from 'src/shared/constants';

export function assertSpace(space: string): string {
  if (typeof space !== 'string' || !BLOG_SPACE_PATTERN.test(space)) {
    throw new BadRequestException('مساحة المدوّنة غير صالحة');
  }
  return space;
}

export function objectIdOr404(id: string, message = 'المقالة غير موجودة'): Types.ObjectId {
  if (typeof id !== 'string' || !Types.ObjectId.isValid(id)) throw new NotFoundException(message);
  return new Types.ObjectId(id);
}

export function platformOfSpace(space: string): string | null {
  return isSiteSpace(space) ? null : space.slice('platform:'.length);
}
