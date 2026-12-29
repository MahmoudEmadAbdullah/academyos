import { Types } from 'mongoose';
import { courseFilter, inScope, mergeScopeCourses, orderInScope, ordersFilter } from './staff-scope.util';

const physics = new Types.ObjectId().toHexString();
const math = new Types.ObjectId().toHexString();
const teacher = { courseIds: [physics] };

describe('staff scope', () => {
  it('الإدارة (من غير نطاق) بتشوف كل حاجة', () => {
    expect(inScope(null, math)).toBe(true);
    expect(inScope(null, null)).toBe(true);
    expect(courseFilter(null)).toEqual({});
    expect(ordersFilter(null)).toEqual({});
    expect(orderInScope(null, { course: null, courses: [] })).toBe(true);
  });

  it('المدرّس بيشوف كورسه بس', () => {
    expect(inScope(teacher, physics)).toBe(true);
    expect(inScope(teacher, new Types.ObjectId(physics))).toBe(true);
    expect(inScope(teacher, math)).toBe(false);
  });

  it('حاجة على مستوى المنصّة (من غير كورس) للإدارة بس', () => {
    expect(inScope(teacher, null)).toBe(false);
    expect(inScope(teacher, undefined)).toBe(false);
  });

  it('مدرّس من غير كورسات = مابيشوفش حاجة (مش كل حاجة)', () => {
    const empty = { courseIds: [] };
    expect(inScope(empty, physics)).toBe(false);
    expect(courseFilter(empty)).toEqual({ course: { $in: [] } });
  });

  it('شرط الكورس على أي حقل', () => {
    const filter = courseFilter(teacher, '_id') as { _id: { $in: Types.ObjectId[] } };
    expect(filter._id.$in.map(String)).toEqual([physics]);
  });

  describe('الطلبات', () => {
    it('طلب كورسه', () => expect(orderInScope(teacher, { course: physics })).toBe(true));
    it('طلب كورس زميل', () => expect(orderInScope(teacher, { course: math })).toBe(false));
    it('باقة كل كورساتها عنده', () => expect(orderInScope(teacher, { course: null, courses: [physics] })).toBe(true));
    it('باقة فيها كورس زميل = للإدارة', () => expect(orderInScope(teacher, { courses: [physics, math] })).toBe(false));
    it('«كل الكورسات» = للإدارة', () => expect(orderInScope(teacher, { course: null, courses: [] })).toBe(false));

    it('شرط Mongo بيرفض «كل الكورسات» والمختلطة', () => {
      const filter = ordersFilter(teacher) as { $and: unknown[] };
      expect(filter.$and).toHaveLength(3);
      expect(JSON.stringify(filter)).toContain('snapshot.courses');
      expect(JSON.stringify(filter)).toContain('$nin');
    });
  });

  it('كورسات المدرّس: الملف ∪ الصريحة من غير تكرار', () => {
    expect(mergeScopeCourses([physics, math], [physics, null])).toEqual([physics, math].sort());
    expect(mergeScopeCourses([], [])).toEqual([]);
  });
});
