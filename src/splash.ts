/** When the logo in index.html has come together; the app loads behind it meanwhile. */
const SHOWN_MS = 1400;

/** Flies through the logo into the app, once the app has been drawn under it. */
export function endSplash(): void {
  const el = document.getElementById('splash');
  const root = document.getElementById('root');
  if (!el || !root) return;
  const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  window.setTimeout(() => {
    el.classList.add('out');
    root.classList.add('enter'); // src/index.css: the screen comes forward, its parts one after another.
    window.setTimeout(() => el.remove(), 620);
    window.setTimeout(() => root.classList.remove('enter'), 1900);
  }, still ? 0 : Math.max(0, SHOWN_MS - performance.now()));
}
