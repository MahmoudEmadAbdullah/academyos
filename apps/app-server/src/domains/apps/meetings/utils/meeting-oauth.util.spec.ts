import { createHmac } from 'node:crypto';
import { MEETING_OAUTH_STATE_TTL_MS } from 'src/shared/constants';
import { signMeetingState, verifyMeetingState, verifyZoomSignature, zoomStartTime, zoomUrlValidation } from './meeting-oauth.util';
import { MeetingProvider } from '@academyos/enums';

const SECRET = 'test-secret';
const STATE = { provider: MeetingProvider.ZOOM, platform: 'p1', subdomain: 'demo', user: 'u1' };

describe('meeting OAuth state', () => {
  it('بيرجع نفس البيانات', () => {
    const now = 1_700_000_000_000;
    const token = signMeetingState(STATE, SECRET, now);
    expect(verifyMeetingState(token, MeetingProvider.ZOOM, SECRET, now + 1000)).toEqual({ ...STATE, popup: false, at: now });
    const popup = signMeetingState({ ...STATE, popup: true }, SECRET, now);
    expect(verifyMeetingState(popup, MeetingProvider.ZOOM, SECRET, now)?.popup).toBe(true);
  });

  it('بيرفض توقيع غلط أو سرّ مختلف أو سرّ فاضي', () => {
    const token = signMeetingState(STATE, SECRET);
    const [body] = token.split('.');
    expect(verifyMeetingState(`${body}.xxxx`, MeetingProvider.ZOOM, SECRET)).toBeNull();
    expect(verifyMeetingState(token, MeetingProvider.ZOOM, 'other')).toBeNull();
    expect(verifyMeetingState(token, MeetingProvider.ZOOM, '')).toBeNull();
  });

  it('بيرفض جسم اتعدّل (منصّة تانية) حتى لو التوقيع القديم معاه', () => {
    const token = signMeetingState(STATE, SECRET);
    const [, signature] = token.split('.');
    const forged = Buffer.from(JSON.stringify({ ...STATE, platform: 'p2', at: Date.now() })).toString('base64url');
    expect(verifyMeetingState(`${forged}.${signature}`, MeetingProvider.ZOOM, SECRET)).toBeNull();
  });

  it('بيرفض مزوّد غير مسار الرجوع', () => {
    const token = signMeetingState(STATE, SECRET);
    expect(verifyMeetingState(token, MeetingProvider.GOOGLE_MEET, SECRET)).toBeNull();
  });

  it('بيرفض المنتهي', () => {
    const now = 1_700_000_000_000;
    const token = signMeetingState(STATE, SECRET, now);
    expect(verifyMeetingState(token, MeetingProvider.ZOOM, SECRET, now + MEETING_OAUTH_STATE_TTL_MS + 1)).toBeNull();
  });

  it('بيرفض الكلام الفاضي', () => {
    expect(verifyMeetingState('', MeetingProvider.ZOOM, SECRET)).toBeNull();
    expect(verifyMeetingState('abc', MeetingProvider.ZOOM, SECRET)).toBeNull();
  });
});

describe('Zoom webhook signature', () => {
  const now = 1_700_000_000_000;
  const ts = String(now / 1000);
  const body = '{"event":"app_deauthorized"}';
  const good = `v0=${createHmac('sha256', SECRET).update(`v0:${ts}:${body}`).digest('hex')}`;

  it('بيقبل التوقيع الصح', () => {
    expect(verifyZoomSignature(body, ts, good, SECRET, now)).toBe(true);
  });

  it('بيرفض جسم مختلف أو طابع قديم أو سرّ فاضي', () => {
    expect(verifyZoomSignature(`${body} `, ts, good, SECRET, now)).toBe(false);
    expect(verifyZoomSignature(body, ts, good, SECRET, now + 301_000)).toBe(false);
    expect(verifyZoomSignature(body, ts, good, '', now)).toBe(false);
    expect(verifyZoomSignature(null, ts, good, SECRET, now)).toBe(false);
  });

  it('ردّ التحدّي', () => {
    expect(zoomUrlValidation('abc', SECRET).encryptedToken).toBe(createHmac('sha256', SECRET).update('abc').digest('hex'));
  });
});

describe('zoomStartTime', () => {
  it('UTC من غير مللي ثانية', () => {
    expect(zoomStartTime(new Date('2026-11-05T16:30:00.000Z'))).toBe('2026-11-05T16:30:00Z');
  });
});
