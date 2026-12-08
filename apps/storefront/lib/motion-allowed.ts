/** Whether this visitor gets movement: their own choice (<html data-motion>, from the cookie mz-motion), else the device setting. Browser only. */
export function motionAllowed(): boolean {
  const choice = document.documentElement.getAttribute("data-motion");
  if (choice === "full") return true;
  if (choice === "reduced") return false;
  return !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}
