import { SHARE_CITY_LIMIT, SHARE_DEVICE_LIMIT } from 'src/shared/constants';
import { SharingReason } from '@academyos/enums';

export interface SharingAssessment {
  reasons: SharingReason[];
  cities: string[];
  devices: number;
}

export function assessSharing(rows: { device: string; city: string }[]): SharingAssessment {
  const cities = [...new Set(rows.map((row) => row.city.trim()).filter(Boolean))].sort();
  const devices = new Set(rows.map((row) => row.device)).size;
  const reasons: SharingReason[] = [];
  if (cities.length >= SHARE_CITY_LIMIT) reasons.push(SharingReason.CITIES);
  if (devices >= SHARE_DEVICE_LIMIT) reasons.push(SharingReason.DEVICES);
  return { reasons, cities, devices };
}

export function cairoDay(at: Date): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Africa/Cairo', year: 'numeric', month: '2-digit', day: '2-digit' }).format(at);
}

export function cleanHeaderValue(value: unknown, max: number): string {
  const raw = Array.isArray(value) ? value[0] : value;
  if (typeof raw !== 'string') return '';
  let text = raw;
  try {
    text = decodeURIComponent(raw);
  } catch {
  }
  return text.replace(/[\u0000-\u001f<>"'`]/g, '').trim().slice(0, max);
}
