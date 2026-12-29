import { createHmac } from "node:crypto";
import { isIP } from "node:net";

const DAILY_LIMIT = 5;
const DAY_MS = 24 * 60 * 60 * 1000;

export type AskQuota = (ip: string, now?: number) => Promise<{ allowed: boolean; retryAfter: number }>;

export function createAskQuota(claim: (key: string, day: number) => Promise<boolean>, secret: () => string): AskQuota {
  return async (ip, now = Date.now()) => {
    const day = Math.floor(now / DAY_MS);
    const retryAfter = Math.ceil(((day + 1) * DAY_MS - now) / 1000);
    const visitor = createHmac("sha256", secret()).update(`ask-quota:${day}:${ip}`).digest("hex");

    // Each slot can be created once. Concurrent functions compete on writes, so this needs no cached reads.
    for (let slot = 1; slot <= DAILY_LIMIT; slot++) {
      if (await claim(`${day}/${visitor}/${slot}`, day)) {
        return { allowed: true, retryAfter };
      }
    }
    return { allowed: false, retryAfter };
  };
}

export function createLocalAskQuota(): AskQuota {
  const claimed = new Set<string>();
  let activeDay = -1;
  return createAskQuota(async (key, day) => {
    if (day < activeDay || claimed.has(key)) return false;
    if (day > activeDay) {
      activeDay = day;
      claimed.clear();
    }
    claimed.add(key);
    return true;
  }, () => "local-preview");
}

export function normalizeVisitorIp(value: string | undefined): string | undefined {
  const ip = value?.trim();
  if (!ip) return undefined;
  if (isIP(ip) === 4) return ip;
  const mapped = ip.match(/^::ffff:(.+)$/i)?.[1];
  if (mapped && isIP(mapped) === 4) return mapped;
  if (isIP(ip) === 6 && !ip.includes("%")) return new URL(`http://[${ip}]`).hostname.slice(1, -1);
  return undefined;
}
