import { connectLambda, getStore } from "@netlify/blobs";
import serverless from "serverless-http";
import { createApiApp } from "../../server/_core/apiApp";
import { createAskQuota } from "../../server/_core/askQuota";
import { ENV } from "../../server/_core/env";

const askQuota = createAskQuota(async key => {
  const store = getStore("ask-daily-quota", {
    fetch: (input, init) => fetch(input, { ...init, signal: AbortSignal.timeout(3000) }),
  });
  const { modified } = await store.set(key, "1", { onlyIfNew: true });
  return modified;
}, () => process.env.ASK_QUOTA_SECRET || ENV.llmApiKey);

const proxy = serverless(createApiApp({ askQuota, netlify: true }));

export function handler(event: Parameters<typeof proxy>[0] & { blobs?: string; headers?: Record<string, string> }, context: Parameters<typeof proxy>[1]) {
  if (event.blobs && event.headers) connectLambda({ blobs: event.blobs, headers: event.headers });
  return proxy(event, context);
}
