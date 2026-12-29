import { Types } from 'mongoose';
import { notIn } from './internal-scope.util';

describe('notIn', () => {
  const ids = [new Types.ObjectId(), new Types.ObjectId()];

  it('بيستثني المعرّفات من الحقل', () => {
    expect(notIn('platform', ids)).toEqual({ platform: { $nin: ids } });
  });

  it('قايمة فاضية = من غير شرط — مفيش فريق معلّم', () => {
    expect(notIn('platform', [])).toEqual({});
  });

  it('قياس مالوش الحقل = من غير شرط', () => {
    expect(notIn(undefined, ids)).toEqual({});
  });
});
