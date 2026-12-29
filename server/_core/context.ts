import type { CreateExpressContextOptions } from "@trpc/server/adapters/express";
import type { AskQuota } from "./askQuota";

export type TrpcContext = {
  req: CreateExpressContextOptions["req"];
  res: CreateExpressContextOptions["res"];
  askQuota: AskQuota;
  askVisitorIp: string;
};
