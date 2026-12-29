export const RELAY_IP_HEADER = 'x-academyos-client-ip';
export const RELAY_KEY_HEADER = 'x-academyos-relay-key';

export function visitorIp(headers: Headers): string | null {
  const real = headers.get('x-real-ip')?.trim();
  if (real) return real;
  const chain = headers
    .get('x-forwarded-for')
    ?.split(',')
    .map((part) => part.trim())
    .filter(Boolean);
  return chain?.length ? chain[chain.length - 1] : null;
}

export function relayHeaders(ip: string | null): Record<string, string> {
  if (!ip) return {};
  const key = process.env.ACADEMYOS_RELAY_KEY;
  return key ? { [RELAY_IP_HEADER]: ip, [RELAY_KEY_HEADER]: key } : { 'x-forwarded-for': ip };
}

export const DEVICE_COOKIE = 'academyos_device';

export function studentContextHeaders(headers: Headers, device: string | null): Record<string, string> {
  const result: Record<string, string> = {};
  if (device) result['x-academyos-device'] = device.slice(0, 64);
  const key = process.env.ACADEMYOS_RELAY_KEY;
  if (!key) return result;
  const city = headers.get('cf-ipcity') ?? headers.get('x-vercel-ip-city');
  const country = headers.get('cf-ipcountry') ?? headers.get('x-vercel-ip-country');
  if (city) result['x-academyos-geo-city'] = city.slice(0, 96);
  if (country) result['x-academyos-geo-country'] = country.slice(0, 2);
  if (city || country)
    Object.assign(result, relayHeaders(visitorIp(headers)), {
      [RELAY_KEY_HEADER]: key,
    });
  return result;
}
