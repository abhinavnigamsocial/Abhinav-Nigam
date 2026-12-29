import { describe, expect, it } from "vitest";
import { createAskQuota, normalizeVisitorIp } from "./askQuota";

describe("the Ask daily quota", () => {
  it("admits exactly five concurrent questions across instances and resets at midnight UTC", async () => {
    const claimed = new Set<string>();
    const claim = async (key: string) => {
      if (claimed.has(key)) return false;
      claimed.add(key);
      return true;
    };
    const instances = [createAskQuota(claim, () => "test"), createAskQuota(claim, () => "test")];
    const beforeMidnight = Date.UTC(2026, 11, 28, 23, 59, 53);
    const results = await Promise.all(Array.from({ length: 12 }, (_, index) => instances[index % 2]("192.0.2.1", beforeMidnight)));

    expect(results.filter(result => result.allowed)).toHaveLength(5);
    expect(await instances[1]("192.0.2.1", beforeMidnight)).toEqual({ allowed: false, retryAfter: 7 });
    expect((await instances[0]("192.0.2.2", beforeMidnight)).allowed).toBe(true);
    expect((await instances[1]("192.0.2.1", beforeMidnight + 7000)).allowed).toBe(true);
    expect((await instances[0]("192.0.2.1", beforeMidnight)).allowed).toBe(false);
  });

  it("normalizes equivalent addresses and rejects lists and non-IP values", () => {
    expect(normalizeVisitorIp("::ffff:192.0.2.1")).toBe("192.0.2.1");
    expect(normalizeVisitorIp("2001:0DB8:0000:0:0:0:0:0001")).toBe("2001:db8::1");
    expect(normalizeVisitorIp("192.0.2.1, 192.0.2.2")).toBeUndefined();
  });
});
