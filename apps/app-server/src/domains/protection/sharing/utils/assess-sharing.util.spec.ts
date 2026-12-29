import { assessSharing, cairoDay, cleanHeaderValue } from './assess-sharing.util';
import { SharingReason } from '@academyos/enums';

describe('assessSharing', () => {
  it('مدينة واحدة وجهازين = مفيش تنبيه', () => {
    expect(assessSharing([{ device: 'a', city: 'Cairo' }, { device: 'b', city: 'Cairo' }]).reasons).toEqual([]);
  });

  it('مدينتين في يوم = تنبيه مدن', () => {
    const result = assessSharing([{ device: 'a', city: 'Cairo' }, { device: 'a', city: 'Alexandria' }]);
    expect(result.reasons).toEqual([SharingReason.CITIES]);
    expect(result.cities).toEqual(['Alexandria', 'Cairo']);
  });

  it('تلات أجهزة = تنبيه أجهزة، والمدينة الفاضية مابتتعدّش', () => {
    const result = assessSharing([
      { device: 'a', city: '' },
      { device: 'b', city: '' },
      { device: 'c', city: '' },
    ]);
    expect(result.reasons).toEqual([SharingReason.DEVICES]);
    expect(result.cities).toEqual([]);
    expect(result.devices).toBe(3);
  });
});

describe('cairoDay', () => {
  it('بتوقيت القاهرة مش UTC', () => {
    expect(cairoDay(new Date('2026-10-17T23:00:00Z'))).toBe('2026-10-18');
  });
});

describe('cleanHeaderValue', () => {
  it('بيفكّ التشفير وبيشيل الرموز الخطرة وبيقصّ', () => {
    expect(cleanHeaderValue('New%20Cairo', 64)).toBe('New Cairo');
    expect(cleanHeaderValue('<b>x</b>', 64)).toBe('bx/b');
    expect(cleanHeaderValue('abcdef', 3)).toBe('abc');
    expect(cleanHeaderValue(undefined, 10)).toBe('');
  });
});
