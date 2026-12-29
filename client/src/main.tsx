import { createRoot, hydrateRoot } from "react-dom/client";
import App, { resolvePage } from "./App";
import "@fontsource/inter/latin-400.css";
import "@fontsource/inter/latin-500.css";
import "@fontsource/poppins/latin-500.css";
import "@fontsource/poppins/latin-600.css";
import "./index.css";
import "./minimal.css";

const root = document.getElementById("root")!;
const { pathname, hostname, search } = window.location;
const page = resolvePage(pathname, hostname, search);

page.load().then(({ default: Page }) => {
  const app = <App Page={Page} />;
  // The map and historical IDE have browser-specific initial state. Everything else takes over the HTML already on screen.
  if (!root.hasChildNodes() || page.source === "src/pages/Experiences.tsx" || page.source === "src/pages/IDEApp.tsx") {
    createRoot(root).render(app);
  } else {
    hydrateRoot(root, app);
  }
}).catch(error => {
  // Keep the pre-rendered page readable if the visitor loses their connection before its script loads.
  console.error("Could not start the interactive page", error);
});
