import type { ComponentType } from "react";
import { subdomainRootPath } from "@shared/site-origin";
import ErrorBoundary from "./components/ErrorBoundary";

type PageRoute = { source: string; load: () => Promise<{ default: ComponentType }> };

const pages = {
  "/": { source: "src/pages/Home.tsx", load: () => import("./pages/Home") },
  "/blog": { source: "src/pages/Blog.tsx", load: () => import("./pages/Blog") },
  "/ideologies": { source: "src/pages/Ideologies.tsx", load: () => import("./pages/Ideologies") },
  "/bucket-list": { source: "src/pages/Experiences.tsx", load: () => import("./pages/Experiences") },
  "/google-refer": { source: "src/pages/GoogleRefer.tsx", load: () => import("./pages/GoogleRefer") },
  "/ask": { source: "src/pages/Ask.tsx", load: () => import("./pages/Ask") },
  "/knowme": { source: "src/pages/KnowMe.tsx", load: () => import("./pages/KnowMe") },
  "/ide": { source: "src/pages/IDEApp.tsx", load: () => import("./pages/IDEApp") },
  "/__not_found__": { source: "src/pages/NotFound.tsx", load: () => import("./pages/NotFound") },
} satisfies Record<string, PageRoute>;

export function resolvePage(pathname: string, hostname = "", search = ""): PageRoute {
  const routePath = subdomainRootPath(hostname, pathname, search) ?? pathname;
  const path = routePath.replace(/\/$/, "") || "/";
  if (path === "/experiences") return pages["/bucket-list"];
  if (Object.hasOwn(pages, path)) return pages[path as keyof typeof pages];

  const journal = path.match(/^\/bucket-list\/([a-z0-9-]+)(?:\/([a-z0-9-]+))?$/);
  if (journal) {
    const [, country, city] = journal;
    return {
      source: "src/pages/TravelStory.tsx",
      async load() {
        const { TravelCity, TravelCountry } = await import("./pages/TravelStory");
        return { default: city ? () => <TravelCity country={country} slug={city} /> : () => <TravelCountry slug={country} /> };
      },
    };
  }
  return pages["/__not_found__"];
}

export default function App({ Page }: { Page: ComponentType }) {
  return <ErrorBoundary><Page /></ErrorBoundary>;
}
