/**
 * Lightweight 3D Card Tilt & Specular Interaction Helper
 * Only activates on fine-pointer hover devices and resets when motion is reduced.
 * Excludes interactive forms so dropdowns and inputs stay rock-steady.
 */

export function attach3DTilt(element: HTMLElement, maxTilt = 5, scale = 1.012): () => void {
  const motionPreference = window.matchMedia("(prefers-reduced-motion: reduce)");
  const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)");

  const clearStyles = () => {
    element.style.removeProperty("transition");
    element.style.removeProperty("transform");
    element.style.removeProperty("--pointer-x");
    element.style.removeProperty("--pointer-y");
  };

  const onMouseMove = (e: MouseEvent) => {
    if (motionPreference.matches || !finePointer.matches) return;
    const rect = element.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;

    const x = (e.clientX - rect.left) / rect.width;
    const y = (e.clientY - rect.top) / rect.height;

    const rotX = (0.5 - y) * maxTilt * 2;
    const rotY = (x - 0.5) * maxTilt * 2;

    element.style.transform = `perspective(1000px) rotateX(${rotX.toFixed(2)}deg) rotateY(${rotY.toFixed(2)}deg) scale3d(${scale}, ${scale}, ${scale})`;
    element.style.setProperty("--pointer-x", `${(x * 100).toFixed(1)}%`);
    element.style.setProperty("--pointer-y", `${(y * 100).toFixed(1)}%`);
  };

  const onMouseEnter = () => {
    if (motionPreference.matches || !finePointer.matches) return;
    element.style.transition = "transform 0.12s cubic-bezier(0.2, 0, 0, 1)";
  };

  const onMouseLeave = () => {
    if (motionPreference.matches || !finePointer.matches) return;
    element.style.transition = "transform 0.45s cubic-bezier(0.2, 0.8, 0.2, 1)";
    element.style.transform = "perspective(1000px) rotateX(0deg) rotateY(0deg) scale3d(1, 1, 1)";
  };

  const onMotionChange = () => {
    if (motionPreference.matches) clearStyles();
  };

  motionPreference.addEventListener("change", onMotionChange);
  element.addEventListener("mouseenter", onMouseEnter);
  element.addEventListener("mousemove", onMouseMove);
  element.addEventListener("mouseleave", onMouseLeave);

  return () => {
    motionPreference.removeEventListener("change", onMotionChange);
    element.removeEventListener("mouseenter", onMouseEnter);
    element.removeEventListener("mousemove", onMouseMove);
    element.removeEventListener("mouseleave", onMouseLeave);
  };
}

export function initAll3DTilts(root: HTMLElement): () => void {
  const cards = root.querySelectorAll<HTMLElement>(
    ".stat-card, .source-card, .model-card, .method-grid article",
  );
  const cleanups: Array<() => void> = [];

  cards.forEach((card) => {
    cleanups.push(attach3DTilt(card, 4, 1.01));
  });

  return () => {
    cleanups.forEach((cleanup) => cleanup());
  };
}
