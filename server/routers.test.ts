import { afterEach, expect, it, vi } from "vitest";
import { appRouter } from "./routers";
import { answerAbhinavQuestion } from "./_core/abhinavRag";
import { createLocalAskQuota } from "./_core/askQuota";
import type { TrpcContext } from "./_core/context";

vi.mock("./_core/abhinavRag", () => ({ answerAbhinavQuestion: vi.fn(async () => ({ answer: "Example", sources: [] })) }));

afterEach(() => {
  vi.unstubAllEnvs();
  vi.clearAllMocks();
});

function caller(askQuota = createLocalAskQuota()) {
  const setHeader = vi.fn();
  const client = appRouter.createCaller({
    req: {} as TrpcContext["req"],
    res: { setHeader } as unknown as TrpcContext["res"],
    askQuota,
    askVisitorIp: "192.0.2.1",
  });
  return { ask: client.assistant.ask, setHeader };
}

it("returns a 429 with a retry time on the sixth question and skips Groq", async () => {
  vi.stubEnv("GROQ_API_KEY", "test-only");
  const { ask, setHeader } = caller();
  for (let index = 0; index < 5; index++) await ask({ question: "What has Abhinav worked on?" });
  await expect(ask({ question: "What has Abhinav worked on?" })).rejects.toMatchObject({ code: "TOO_MANY_REQUESTS" });
  expect(setHeader).toHaveBeenCalledWith("Retry-After", expect.stringMatching(/^\d+$/));
  expect(answerAbhinavQuestion).toHaveBeenCalledTimes(5);
});

it("returns a 503 without reaching Groq when quota storage is down", async () => {
  vi.stubEnv("GROQ_API_KEY", "test-only");
  const { ask } = caller(async () => { throw new Error("Storage unavailable"); });
  await expect(ask({ question: "What has Abhinav worked on?" })).rejects.toMatchObject({ code: "SERVICE_UNAVAILABLE" });
  expect(answerAbhinavQuestion).not.toHaveBeenCalled();
});
