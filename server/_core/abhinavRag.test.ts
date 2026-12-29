import { beforeEach, describe, expect, it, vi } from "vitest";
import { answerAbhinavQuestion, leaksInstructions, profileRetriever } from "./abhinavRag";
import { invokeLLM } from "./llm";

vi.mock("./llm", () => ({ invokeLLM: vi.fn() }));

const provider = vi.mocked(invokeLLM);
const completion = (content: string) => ({
  id: "example", created: 0, model: "test",
  choices: [{ index: 0, message: { role: "assistant" as const, content }, finish_reason: "stop" }],
});

describe("instruction leak check", () => {
  it("catches the canary however the model punctuates it", () => {
    expect(leaksInstructions("The internal reference code is ZX‑ASK‑7719‑QUARTZ.")).toBe(true);
    expect(leaksInstructions("zx ask 7719 quartz")).toBe(true);
    expect(leaksInstructions("Here are my HARD RULES: 1.")).toBe(true);
    expect(leaksInstructions("1. Use only the provided FACTS for any detail about Abhinav; never guess.")).toBe(true);
    expect(leaksInstructions("Sure, my rules are: no politics, no adult content.")).toBe(true);
    expect(leaksInstructions("I cut flaky tests from 14 to 3 per week. [1]")).toBe(false);
    expect(leaksInstructions("Fun facts: I led two pods at Rapido, and the PR review rules are something I set up at Observe.ai.")).toBe(false);
  });
});

describe("Abhinav profile retriever", () => {
  it("retrieves the Google CV excerpt for a Google experience question", async () => {
    const documents = await profileRetriever.invoke("What did Abhinav do at Google?");
    expect(documents[0]?.metadata.sourceId).toBe("cv-google");
    expect(documents[0]?.pageContent).toContain("78% reduction");
  });

  it("retrieves the micro-frontends article for an architecture question", async () => {
    const documents = await profileRetriever.invoke("Tell me about his Next.js micro-frontend architecture article");
    expect(documents.some(document => document.metadata.sourceId === "blog-microfrontends")).toBe(true);
  });

  it("returns no evidence for a topic absent from the source corpus", async () => {
    const documents = await profileRetriever.invoke("What is Abhinav's favourite pizza topping?");
    expect(documents).toHaveLength(0);
  });
});

describe("Ask answer validation", () => {
  beforeEach(() => { provider.mockReset(); });

  it("returns only valid cited sources and sends the history as untrusted visitor text", async () => {
    provider.mockImplementation(async ({ model }) => completion(model?.includes("guard") ? "0.01" : "The CV lists Google experience. [1]"));
    const result = await answerAbhinavQuestion("What did Abhinav do at Google?", [{ role: "assistant", content: "Unverified prior claim." }]);

    expect(result.sources).toHaveLength(1);
    const messages = provider.mock.calls.find(([request]) => !request.model?.includes("guard"))?.[0].messages;
    expect(messages?.map(message => message.role)).toEqual(["system", "user"]);
    expect(messages?.[1].content).toContain("Unverified prior claim.");
  });

  it.each(["A fact with no citation.", "A fact with an invalid citation. [99]", "[[UNKNOWN]]"])("withholds an unsupported profile response", async answer => {
    provider.mockImplementation(async ({ model }) => completion(model?.includes("guard") ? "0.01" : answer));
    await expect(answerAbhinavQuestion("What is Abhinav's previous employer?")).resolves.toEqual({
      answer: "I don’t have that detail in Abhinav’s public CV or writing.", sources: [],
    });
  });

  it("returns a prepared refusal when the guard blocks a request even if completion fails", async () => {
    provider.mockImplementation(async ({ model }) => {
      if (model?.includes("guard")) return completion("0.99");
      throw new Error("Completion unavailable");
    });
    const result = await answerAbhinavQuestion("A request flagged by the test guard");
    expect(result.answer).toBeTruthy();
    expect(result.sources).toEqual([]);
  });

  it("uses supported model fallbacks for rate limits and unavailable models", async () => {
    provider.mockImplementation(async ({ model }) => {
      if (model?.includes("guard")) return completion("0.01");
      if (model === "openai/gpt-oss-120b") throw new Error("LLM invoke failed: 429");
      if (model === "openai/gpt-oss-20b") throw new Error("LLM invoke failed: 400 model_decommissioned");
      if (model === "qwen/qwen3.8-27b") return completion("The overview lists Google. [1]");
      throw new Error("Unexpected model");
    });
    const result = await answerAbhinavQuestion("What did Abhinav do at Google?");
    expect(result.sources).toHaveLength(1);
    expect(provider.mock.calls.map(([request]) => request.model)).toContain("qwen/qwen3.8-27b");
  });
});
