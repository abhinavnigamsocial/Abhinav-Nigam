import { publicProcedure, router } from "./_core/trpc";
import { TRPCError } from "@trpc/server";
import { z } from "zod";
import { answerAbhinavQuestion } from "./_core/abhinavRag";
import { ENV } from "./_core/env";

export const appRouter = router({
  assistant: router({
    ask: publicProcedure
      .input(z.object({
        question: z.string().trim().min(2).max(700),
        history: z.array(z.object({ role: z.enum(["user", "assistant"]), content: z.string().max(4000) })).max(20).default([]),
      }))
      .mutation(async ({ input, ctx }) => {
        const temporarilyUnavailable = "Ask Abhinav is temporarily unavailable. Please try again shortly.";
        if (!ENV.llmApiKey) throw new TRPCError({ code: "SERVICE_UNAVAILABLE", message: temporarilyUnavailable });
        const quota = await ctx.askQuota(ctx.askVisitorIp).catch(() => {
          console.error("Ask Abhinav quota storage is unavailable");
          throw new TRPCError({ code: "SERVICE_UNAVAILABLE", message: temporarilyUnavailable });
        });
        if (!quota.allowed) {
          ctx.res.setHeader("Retry-After", String(quota.retryAfter));
          throw new TRPCError({ code: "TOO_MANY_REQUESTS", message: "You’ve reached today’s five-question limit. Ask again after midnight UTC." });
        }
        try {
          return await answerAbhinavQuestion(input.question, input.history);
        } catch (error) {
          const detail = error instanceof Error ? error.message : "";
          const upstreamStatus = detail.match(/LLM invoke failed:\s*(\d{3})/)?.[1] ?? null;
          const modelError = detail.match(/^LLM response error: ([a-z_]+)(?: \(([a-zA-Z0-9_.-]+)\))?(?: — (.*))?$/);
          const emptyCompletion = detail.startsWith("Assistant returned no completion text;") ? detail.slice("Assistant returned no completion text;".length).trim() : null;
          const category = upstreamStatus ? "upstream_http_error" : modelError ? "model_api_error" : detail.startsWith("Assistant returned no completion text") ? "empty_completion" : detail.startsWith("GROQ_API_KEY") ? "missing_service_key" : "runtime_error";
          console.error("Ask Abhinav completion failed", JSON.stringify({ category, upstreamStatus, modelErrorCategory: modelError?.[1] ?? null, modelErrorCode: modelError?.[2] ?? null, emptyCompletion }));
          throw new TRPCError({ code: "SERVICE_UNAVAILABLE", message: temporarilyUnavailable });
        }
      }),
  }),
});

export type AppRouter = typeof appRouter;
