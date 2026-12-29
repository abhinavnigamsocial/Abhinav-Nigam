(() => {
  const entry = document.currentScript.dataset.entry;
  const start = () => {
    window.removeEventListener("scroll", start);
    document.removeEventListener("focusin", start);
    import(entry).catch(error => console.error("Could not start the enhanced Know Me page", error));
  };

  // All links are native. Touch visitors need the interactive shell only once they scroll or move focus.
  if (window.matchMedia("(hover: hover) and (pointer: fine)").matches || window.scrollY > 0) {
    start();
  } else {
    window.addEventListener("scroll", start, { once: true, passive: true });
    document.addEventListener("focusin", start, { once: true });
  }
})();
