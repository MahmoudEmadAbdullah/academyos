import { normalizeChannelValue } from './support-channel.util';

describe('normalizeChannelValue', () => {
  describe('هاتف وواتساب', () => {
    it('رقم مصري محلي ← E.164', () => expect(normalizeChannelValue('phone', '01012345678')).toEqual({ ok: true, value: '+201012345678' }));
    it('أرقام عربية', () => expect(normalizeChannelValue('whatsapp', '٠١٠١٢٣٤٥٦٧٨')).toEqual({ ok: true, value: '+201012345678' }));
    it('رقم دولي بمفتاحه', () => expect(normalizeChannelValue('phone', '+966 50 123 4567')).toEqual({ ok: true, value: '+966501234567' }));
    it('رقم ناقص مرفوض', () => expect(normalizeChannelValue('phone', '0101234')).toMatchObject({ ok: false }));
  });

  describe('بريد', () => {
    it('بيتصغّر', () => expect(normalizeChannelValue('email', ' Info@AcademyOS.Example ')).toEqual({ ok: true, value: 'info@academyos.example' }));
    it('من غير @ مرفوض', () => expect(normalizeChannelValue('email', 'info.academyos.example')).toMatchObject({ ok: false }));
  });

  describe('روابط', () => {
    it('من غير بروتوكول ياخد https', () => expect(normalizeChannelValue('facebook', 'facebook.com/academyos')).toEqual({ ok: true, value: 'https://facebook.com/academyos' }));
    it('http مسموح', () => expect(normalizeChannelValue('website', 'http://academyos.example')).toEqual({ ok: true, value: 'http://academyos.example/' }));
    it('javascript: مرفوض', () => expect(normalizeChannelValue('x', 'javascript:alert(1)')).toMatchObject({ ok: false }));
    it('من غير نطاق مرفوض', () => expect(normalizeChannelValue('instagram', 'academyos')).toMatchObject({ ok: false }));
  });

  it('العنوان نصّ زي ما هو', () => expect(normalizeChannelValue('address', '  مدينة نصر، القاهرة ')).toEqual({ ok: true, value: 'مدينة نصر، القاهرة' }));
  it('الفاضي مرفوض', () => expect(normalizeChannelValue('address', '   ')).toMatchObject({ ok: false }));
});
