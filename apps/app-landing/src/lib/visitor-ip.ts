export const RELAY_IP_HEADER = "x-academyos-client-ip";
export const RELAY_KEY_HEADER = "x-academyos-relay-key";

export function visitorIp(headers: Headers): string | null {
  const real = headers.get("x-real-ip")?.trim();
  if (real) return real;
  const chain = headers.get("x-forwarded-for")?.split(",").map((part) => part.trim()).filter(Boolean);
  return chain?.length ? chain[chain.length - 1] : null;
}

export function relayHeaders(ip: string | null): Record<string, string> {
  if (!ip) return {};
  const key = process.env.ACADEMYOS_RELAY_KEY;
  return key ? { [RELAY_IP_HEADER]: ip, [RELAY_KEY_HEADER]: key } : { "x-forwarded-for": ip };
}
