// Change this once the custom domain is attached to Netlify and serves the portfolio over HTTPS.
export const SITE_ORIGIN = "https://abhinav-n.netlify.app";

export function subdomainRootPath(hostname: string, pathname: string, search = ""): string | undefined {
  if (pathname !== "/") return undefined;

  const host = hostname.toLowerCase();
  if (host === "linktree.abhinavnigam.in") return "/knowme/";
  if (new URLSearchParams(search).get("site") === "main") return undefined;
  if (host === "ask.abhinavnigam.in") return "/ask/";
  if (host === "knowme.abhinavnigam.in") return "/knowme/";
  return undefined;
}
