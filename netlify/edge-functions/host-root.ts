import { subdomainRootPath } from "../../shared/site-origin.ts";

export default function hostRoot(request: Request): URL | undefined {
  const url = new URL(request.url);
  const targetPath = subdomainRootPath(url.hostname, url.pathname, url.search);
  if (!targetPath) return undefined;

  const target = new URL(targetPath, request.url);
  target.search = url.search;
  return target;
}

export const config = { path: "/" };
